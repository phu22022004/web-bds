// Kiểm thử tự động GĐ4 (kênh người bán). Chạy server thử ở cổng 3100 (MAIL_DISABLED=1), tạo 2 người dùng thử (đuôi @nhaviet-test.local).
// CÓ tải ảnh thật lên Cloudinary (ảnh PNG 1x1 pixel) để kiểm tra upload; toàn bộ ảnh thử được XÓA khi chạy xong.
// Dùng: npm run test:seller
require('dotenv').config({ quiet: true });
const { spawn } = require('child_process');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/user.model');
const Listing = require('../models/listing.model');
const Lead = require('../models/lead.model');
const cloudinary = require('../config/cloudinary');
const upload = require('../services/upload.service');
const sellerService = require('../services/seller.service');

const PORT = 3100, PORT2 = 3101;
const B = `http://localhost:${PORT}`, B2 = `http://localhost:${PORT2}`;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'ĐẠT ' : 'LỖI ', m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function client(base = B) {
  const jar = {};
  const update = (res) => {
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(';'); const i = kv.indexOf('=');
      const n = kv.slice(0, i), v = kv.slice(i + 1);
      if (/expires=Thu, 01 Jan 1970/i.test(c) || /max-age=0/i.test(c)) delete jar[n]; else jar[n] = v;
    }
  };
  const req = async (method, url, { form, json, formData, headers = {}, csrf = true } = {}) => {
    const h = { cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '), ...headers };
    let body;
    if (form) {
      const f = { ...form };
      if (csrf && jar['nhaviet.csrf'] && f._csrf === undefined) f._csrf = jar['nhaviet.csrf'];
      const qs = new URLSearchParams();
      Object.entries(f).forEach(([k, v]) => (Array.isArray(v) ? v.forEach((x) => qs.append(k, x)) : qs.append(k, v)));
      body = qs.toString(); h['content-type'] = 'application/x-www-form-urlencoded';
    } else if (json) { body = JSON.stringify(json); h['content-type'] = 'application/json'; }
    else if (formData) body = formData;
    if (csrf && jar['nhaviet.csrf'] && (json || formData) && !h['x-csrf-token']) h['x-csrf-token'] = jar['nhaviet.csrf'];
    const res = await fetch(base + url, { method, headers: h, body, redirect: 'manual' });
    update(res);
    const text = await res.text();
    return { status: res.status, text, loc: res.headers.get('location'), setCookie: res.headers.getSetCookie() };
  };
  return { jar, get: (u, o) => req('GET', u, o), post: (u, f, o) => req('POST', u, { form: f, ...o }), req };
}

const J = { accept: 'application/json' };
const userBody = (n) => ({ fullName: `Người Bán ${n}`, email: `s${n}@nhaviet-test.local`, phone: `091200000${n}`, password: 'Matkhau123', accountType: 'agent', terms: 'on' });
const tabCount = (html, label) => { const m = html.match(new RegExp(`${label}\\s*<b>(\\d+)</b>`)); return m ? Number(m[1]) : null; };
const pngForm = (name = 'a.png', type = 'image/png', buf = PNG) => { const fd = new FormData(); fd.append('files', new Blob([buf], { type }), name); return fd; };

(async () => {
  let serverLog = '';
  const start = async (port, env) => {
    const s = spawn(process.execPath, ['index.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: String(port), MAIL_DISABLED: '1', ...env } });
    s.stdout.on('data', (d) => (serverLog += d)); s.stderr.on('data', (d) => (serverLog += d));
    for (let i = 0; i < 40; i++) { try { await fetch(`http://localhost:${port}/`); break; } catch { await sleep(500); } }
    return s;
  };
  const server = await start(PORT, { RATE_LIMIT_MULTIPLIER: '20' });
  let server2;
  await mongoose.connect(process.env.MONGODB_URL);
  const cleanupUsers = async () => {
    const us = await User.find({ email: /@nhaviet-test\.local$/ }).select('_id').lean();
    const ids = us.map((u) => u._id);
    const ls = await Listing.find({ user: { $in: ids } }).select('images').lean();
    await upload.removeImages(ls.flatMap((l) => l.images || []));
    await Listing.deleteMany({ user: { $in: ids } });
    await Lead.deleteMany({ seller: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
    if (ids.length) await mongoose.connection.db.collection('sessions').deleteMany({ session: { $regex: ids.map(String).join('|') } });
  };
  await cleanupUsers();
  const uploaded = []; // mọi URL ảnh thử đã tải lên, để dọn cuối cùng

  try {
    // ============ Người dùng thử ============
    const A = client(); await A.get('/user/register');
    ok((await A.post('/user/register', userBody(1))).status === 302, 'Đăng ký người dùng A');
    const Bc = client(); await Bc.get('/user/register');
    ok((await Bc.post('/user/register', userBody(2))).status === 302, 'Đăng ký người dùng B');
    const uA = await User.findOne({ email: userBody(1).email }).lean();
    const uB = await User.findOne({ email: userBody(2).email }).lean();

    // ============ Cần đăng nhập ============
    const anon = client(); await anon.get('/');
    let r = await anon.get('/nguoi-ban');
    ok(r.status === 302 && r.loc.startsWith('/user/login?next='), 'Chưa đăng nhập vào /nguoi-ban -> chuyển tới đăng nhập');
    r = await anon.get('/nguoi-ban/tin-dang');
    ok(r.status === 302, 'Chưa đăng nhập vào quản lý tin -> chuyển tới đăng nhập');
    r = await anon.req('POST', '/nguoi-ban/anh', { formData: pngForm(), headers: J });
    ok(r.status === 401, 'Chưa đăng nhập upload ảnh -> 401 (JSON)');

    // ============ Các trang cơ bản ============
    r = await A.get('/nguoi-ban');
    ok(r.status === 200 && r.text.includes('Bạn chưa có tin nào') && r.text.includes('bottom-nav') && r.text.includes('seller-sidebar'), 'Tổng quan (chưa có tin): empty state + bottom nav + sidebar');
    ok(r.text.includes('class="fab"') && r.text.includes('Đăng tin'), 'Có nút tròn nổi "+ Đăng tin"');
    r = await A.get('/nguoi-ban/tin-dang');
    ok(r.status === 200 && r.text.includes('Bạn chưa có tin nào. Đăng tin ngay'), 'Quản lý tin trống: empty state có nút "Đăng tin ngay"');
    ok(['Tất cả', 'Hết hạn', 'Sắp hết hạn', 'Đang hiển thị', 'Chờ hiển thị', 'Chờ duyệt', 'Bị từ chối', 'Đã ẩn'].every((t) => r.text.includes(t)), 'Đủ 8 tab trạng thái');
    ok(r.text.includes('Nhập mã tin hoặc tiêu đề tin'), 'Có ô tìm "Nhập mã tin hoặc tiêu đề tin"');
    r = await A.get('/nguoi-ban/dang-tin');
    ok(r.status === 200 && (r.text.match(/data-step="\d"/g) || []).length === 5 && r.text.includes('data-start-step="1"'), 'Trang đăng tin có đủ 5 bước');
    ok((await A.get('/nguoi-ban/khach-hang')).status === 200 && (await A.get('/nguoi-ban/tai-khoan')).status === 200, 'Trang Khách hàng và Tài khoản hiển thị');

    // ============ Upload ảnh ============
    r = await A.req('POST', '/nguoi-ban/anh', { formData: new FormData(), headers: J });
    ok(r.status === 400, 'Upload không có file -> 400');
    r = await A.req('POST', '/nguoi-ban/anh', { formData: pngForm('x.png', 'image/png', Buffer.from('day khong phai anh, chi la chu thuong 123456')), headers: J });
    ok(r.status === 200 && JSON.parse(r.text).urls.length === 0 && JSON.parse(r.text).errors.length === 1, 'File giả mạo đuôi .png (nội dung là chữ) bị từ chối nhờ kiểm tra chữ ký file');
    r = await A.req('POST', '/nguoi-ban/anh', { formData: pngForm('x.txt', 'text/plain', PNG), headers: J });
    ok(r.status === 400, 'Content-Type không phải ảnh bị chặn');
    r = await A.req('POST', '/nguoi-ban/anh', { formData: pngForm('big.png', 'image/png', Buffer.concat([PNG, Buffer.alloc(5.5 * 1024 * 1024)])), headers: J });
    ok(r.status === 400 && JSON.parse(r.text).message.includes('5MB'), 'Ảnh > 5MB bị từ chối: ' + JSON.parse(r.text).message);
    r = await A.req('POST', '/nguoi-ban/anh', { formData: pngForm(), headers: { ...J, 'x-csrf-token': 'sai' } });
    ok(r.status === 403, 'Upload sai CSRF -> 403');
    r = await A.req('POST', '/nguoi-ban/anh', { formData: pngForm(), headers: J });
    const up1 = JSON.parse(r.text);
    ok(r.status === 200 && up1.urls.length === 1 && up1.urls[0].startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`), 'Upload ảnh thật lên Cloudinary thành công');
    uploaded.push(...up1.urls);
    ok(up1.urls[0].includes(`/nhaviet/listings/${uA._id}/`), 'Ảnh nằm trong thư mục riêng của người dùng A');
    const u1 = up1.urls[0];
    r = await A.req('POST', '/nguoi-ban/anh', { formData: pngForm('b.png'), headers: J }); const u2 = JSON.parse(r.text).urls[0]; uploaded.push(u2);
    r = await Bc.req('POST', '/nguoi-ban/anh', { formData: pngForm('c.png'), headers: J }); const uB1 = JSON.parse(r.text).urls[0]; uploaded.push(uB1);
    ok(!!u2 && !!uB1, 'Tải thêm ảnh cho A (ảnh 2) và B');
    const pid = upload.publicIdFromUrl(u1);
    ok(pid && pid.startsWith('nhaviet/listings/'), 'Tách được public_id từ URL: ' + pid);

    // ============ Tạo tin: kiểm tra dữ liệu ============
    const good = (over = {}) => ({
      purpose: 'sale', propertyType: 'apartment', province: 'ha-noi', district: 'Cầu Giấy', ward: 'Phường Dịch Vọng', street: '12 Trần Duy Hưng',
      title: 'Bán căn hộ 2 phòng ngủ view thoáng, full nội thất', description: 'Căn hộ tầng cao, thoáng mát, gần trường học và chợ, sổ đỏ chính chủ.',
      priceValue: '3,5', priceScale: 'billion', area: '85', bedrooms: '2', bathrooms: '2', direction: 'Nam', legal: 'Sổ đỏ/Sổ hồng',
      contactName: 'Người Bán 1', contactPhone: '0912 345 678', images: [u1, u2], ...over,
    });
    r = await A.get('/nguoi-ban/dang-tin');
    r = await A.post('/nguoi-ban/dang-tin', {});
    ok(r.status === 400, 'Đăng tin form rỗng -> 400');
    ['Vui lòng chọn loại tin', 'Vui lòng chọn tỉnh', 'Vui lòng nhập quận', 'Tiêu đề cần ít nhất 10', 'Mô tả cần ít nhất 30', 'Vui lòng nhập giá', 'Diện tích phải từ', 'tải lên ít nhất 1 ảnh', 'Vui lòng nhập tên người liên hệ', 'Số điện thoại phải có 10'].forEach((m) => ok(r.text.includes(m), `Lỗi tiếng Việt: "${m}"`));
    r = await A.post('/nguoi-ban/dang-tin', good({ title: 'Ngắn', priceValue: '0' }));
    ok(r.text.includes('data-start-step="3"'), 'Lỗi ở bước 3 -> mở lại đúng bước 3');
    ok(r.text.includes('value="Ngắn"') && r.text.includes('Căn hộ tầng cao'), 'Giữ lại dữ liệu đã nhập khi có lỗi');
    ok(r.text.includes(u1), 'Giữ lại các ảnh đã tải lên khi có lỗi');
    r = await A.post('/nguoi-ban/dang-tin', good({ images: ['https://evil.com/a.jpg'] }));
    ok(r.status === 400 && r.text.includes('Có ảnh không hợp lệ'), 'URL ảnh ngoài Cloudinary bị từ chối');
    r = await A.post('/nguoi-ban/dang-tin', good({ images: [uB1] }));
    ok(r.status === 400 && r.text.includes('Có ảnh không hợp lệ'), 'Dùng ảnh của người khác (B) bị từ chối');
    r = await A.post('/nguoi-ban/dang-tin', good({ images: [u1, u1] }));
    ok(r.status === 400, 'Ảnh trùng nhau bị từ chối');
    r = await A.post('/nguoi-ban/dang-tin', good({ propertyType: 'room' }));
    ok(r.status === 400 && r.text.includes('Vui lòng chọn loại nhà đất phù hợp'), 'Loại "phòng trọ" không hợp lệ cho tin bán');
    r = await A.post('/nguoi-ban/dang-tin', good({ province: 'tinh-la' }));
    ok(r.status === 400, 'Tỉnh ngoài danh sách bị từ chối');
    r = await A.post('/nguoi-ban/dang-tin', good({ priceValue: '9999999', priceScale: 'billion' }));
    ok(r.status === 400 && r.text.includes('Giá bán chưa hợp lý'), 'Giá bán phi lý (nhập nhầm đơn vị) bị chặn');
    r = await A.post('/nguoi-ban/dang-tin', good({ publishAt: '2001-01-01' }));
    ok(r.status === 400 && r.text.includes('không được ở quá khứ'), 'Hẹn ngày hiển thị ở quá khứ bị từ chối');
    r = await A.post('/nguoi-ban/dang-tin', good({ bedrooms: '99' }));
    ok(r.status === 400, 'Số phòng ngủ 99 bị từ chối');
    ok((await Listing.countDocuments({ user: uA._id })) === 0, 'Dữ liệu sai không tạo tin nào');
    r = await A.post('/nguoi-ban/dang-tin', good(), { csrf: false });
    ok(r.status === 403, 'Đăng tin không có CSRF -> 403');

    // ============ Tạo tin thành công ============
    r = await A.post('/nguoi-ban/dang-tin', good());
    ok(r.status === 302 && r.loc === '/nguoi-ban/tin-dang?tab=pending', 'Đăng tin đúng -> chuyển tới tab Chờ duyệt');
    r = await A.get(r.loc);
    ok(r.text.includes('Đăng tin thành công') && tabCount(r.text, 'Chờ duyệt') === 1, 'Hiện thông báo thành công, tab Chờ duyệt = 1');
    let l1 = await Listing.findOne({ user: uA._id }).lean();
    ok(l1.status === 'pending' && /^NV3\d{5}$/.test(l1.code) && l1.slug && l1.price === 3.5e9 && l1.priceUnit === 'total', `Tin ở trạng thái pending, mã ${l1.code}, giá 3,5 tỷ`);
    ok(l1.address.province === 'Hà Nội' && l1.address.district === 'Cầu Giấy' && l1.images.length === 2 && l1.contact.phone === '0912345678', 'Địa chỉ, ảnh, SĐT chuẩn hóa lưu đúng');
    ok(String(l1.user) === String(uA._id) && l1.createdBy.account_id === String(uA._id), 'Gắn đúng chủ tin (user, createdBy)');
    r = await anon.get(`/nha-dat-ban/${l1.slug}`);
    ok(r.status === 404, 'Tin chờ duyệt KHÔNG hiển thị công khai (404)');

    // Giá cho thuê, thỏa thuận, triệu
    r = await A.post('/nguoi-ban/dang-tin', good({ purpose: 'rent', propertyType: 'room', priceValue: '12', title: 'Cho thuê phòng trọ mới xây gần trường', priceScale: 'billion' }));
    let l2 = await Listing.findOne({ user: uA._id, purpose: 'rent' }).lean();
    ok(r.status === 302 && l2.price === 12e6 && l2.priceUnit === 'per_month', 'Tin cho thuê: 12 triệu/tháng (bỏ qua đơn vị tỷ)');
    r = await A.post('/nguoi-ban/dang-tin', good({ negotiable: 'on', priceValue: '', title: 'Bán nhà giá thỏa thuận, liên hệ trực tiếp' }));
    let l3 = await Listing.findOne({ user: uA._id, title: /thỏa thuận/ }).lean();
    ok(r.status === 302 && l3.priceUnit === 'negotiable' && l3.price === 0, 'Giá thỏa thuận lưu đúng');
    r = await A.post('/nguoi-ban/dang-tin', good({ priceValue: '900', priceScale: 'million', title: 'Bán đất nền giá 900 triệu tại khu mới' }));
    ok((await Listing.findOne({ user: uA._id, title: /900 triệu/ }).lean()).price === 9e8, 'Đơn vị "triệu đồng": 900 -> 900.000.000');

    // Mã tin không trùng khi đăng song song
    const batch = await Promise.all([1, 2, 3, 4, 5].map((i) => A.post('/nguoi-ban/dang-tin', good({ title: `Bán căn hộ thử song song số ${i} tại Cầu Giấy` }))));
    ok(batch.every((x) => x.status === 302), '5 yêu cầu đăng tin song song đều thành công');
    const codes = (await Listing.find({ user: uA._id }).select('code slug').lean());
    ok(new Set(codes.map((c) => c.code)).size === codes.length && new Set(codes.map((c) => c.slug)).size === codes.length, `Mã tin và slug không trùng (${codes.length} tin)`);
    // XSS tiêu đề
    r = await A.post('/nguoi-ban/dang-tin', good({ title: '<img src=x onerror=alert(1)> bán nhà đẹp giá tốt' }));
    r = await A.get('/nguoi-ban/tin-dang?q=' + encodeURIComponent('bán nhà đẹp'));
    ok(!r.text.includes('<img src=x onerror') && r.text.includes('&lt;img src=x onerror=alert(1)&gt;'), 'Tiêu đề chứa HTML được escape trong danh sách (chống XSS)');

    // ============ Trạng thái, tab, tìm kiếm ============
    const all = await Listing.find({ user: uA._id }).sort({ createdAt: 1 }).lean();
    const set = (l, patch) => Listing.updateOne({ _id: l._id }, { $set: patch });
    const day = 86400000;
    await set(all[0], { status: 'active', expiresAt: new Date(Date.now() + 20 * day) });
    await set(all[1], { status: 'active', expiresAt: new Date(Date.now() + 2 * day) }); // sắp hết hạn
    await set(all[2], { status: 'expired', expiresAt: new Date(Date.now() - day) });
    await set(all[3], { status: 'rejected', rejectReason: 'Ảnh quá mờ' });
    await set(all[4], { status: 'hidden', expiresAt: new Date(Date.now() + 10 * day) });
    await set(all[5], { status: 'scheduled', publishAt: new Date(Date.now() + 3 * day) });
    r = await A.get('/nguoi-ban/tin-dang');
    const total = all.length;
    ok(tabCount(r.text, 'Tất cả') === total, `Tab Tất cả = ${total}`);
    ok(tabCount(r.text, 'Đang hiển thị') === 2 && tabCount(r.text, 'Sắp hết hạn') === 1 && tabCount(r.text, 'Hết hạn') === 1, 'Tab Đang hiển thị = 2 (gồm 1 sắp hết hạn), Sắp hết hạn = 1, Hết hạn = 1');
    ok(tabCount(r.text, 'Bị từ chối') === 1 && tabCount(r.text, 'Đã ẩn') === 1 && tabCount(r.text, 'Chờ hiển thị') === 1, 'Tab Bị từ chối / Đã ẩn / Chờ hiển thị = 1');
    ok(tabCount(r.text, 'Chờ duyệt') === total - 6, `Tab Chờ duyệt = ${total - 6}`);
    r = await A.get('/nguoi-ban/tin-dang?tab=rejected');
    ok(r.text.includes('Lý do từ chối: Ảnh quá mờ') && r.text.includes('tone-danger'), 'Tab Bị từ chối hiện lý do + badge đỏ');
    r = await A.get('/nguoi-ban/tin-dang?tab=expiring');
    ok(r.text.includes('Sắp hết hạn') && r.text.includes('còn 2 ngày') && (r.text.match(/class="s-row"/g) || []).length === 1, 'Tab Sắp hết hạn: 1 tin, ghi "còn 2 ngày"');
    r = await A.get('/nguoi-ban/tin-dang?tab=hidden');
    ok((r.text.match(/class="s-row"/g) || []).length === 1, 'Tab Đã ẩn: 1 tin');
    r = await A.get(`/nguoi-ban/tin-dang?q=${all[0].code.toLowerCase()}`);
    ok((r.text.match(/class="s-row"/g) || []).length === 1 && r.text.includes(all[0].code), 'Tìm theo mã tin (không phân biệt hoa thường)');
    r = await A.get('/nguoi-ban/tin-dang?q=' + encodeURIComponent('song song số 3'));
    ok((r.text.match(/class="s-row"/g) || []).length === 1, 'Tìm theo một phần tiêu đề');
    r = await A.get('/nguoi-ban/tin-dang?q=' + encodeURIComponent('.*(('));
    ok(r.status === 200, 'Từ khóa regex độc hại không gây lỗi');
    r = await A.get('/nguoi-ban/tin-dang?q=zzzkhongco');
    ok(r.text.includes('Không có tin nào phù hợp'), 'Không có kết quả -> empty state');
    r = await A.get('/nguoi-ban/tin-dang?tab=tabla');
    ok(r.status === 200 && tabCount(r.text, 'Tất cả') === total, 'Tab không hợp lệ -> về Tất cả');
    r = await A.get('/nguoi-ban');
    ok(r.text.includes('Tổng lượt xem') && r.text.includes('Bị từ chối') && r.text.includes('Tin mới đăng'), 'Tổng quan có số liệu theo trạng thái + lượt xem + tin mới');
    ok(/class="bell-badge"[^>]*>2</.test(r.text), 'Chuông thông báo có badge 2 (1 bị từ chối + 1 sắp hết hạn)');

    // Phân trang
    for (let i = 0; i < 6; i++) await Listing.create({ purpose: 'sale', propertyType: 'house', title: `Tin phân trang thử số ${i}`, price: 1e9, area: 50, address: { province: 'Hà Nội', district: 'X' }, status: 'pending', user: uA._id, code: `NV3PG${i}` });
    r = await A.get('/nguoi-ban/tin-dang');
    ok((r.text.match(/class="s-row"/g) || []).length === 10 && r.text.includes('class="pagination"'), 'Trang 1 có 10 tin + thanh phân trang');
    r = await A.get('/nguoi-ban/tin-dang?page=2');
    ok((r.text.match(/class="s-row"/g) || []).length === total + 6 - 10, 'Trang 2 có phần còn lại');

    // ============ Quyền sở hữu: B không động được vào tin của A ============
    const target = all[0];
    const before = await Listing.findById(target._id).lean();
    await Bc.get('/nguoi-ban');
    const otherUrls = [
      ['GET', `/nguoi-ban/tin-dang/${target._id}/sua`],
      ['POST', `/nguoi-ban/tin-dang/${target._id}?_method=PATCH`, good()],
      ['POST', `/nguoi-ban/tin-dang/${target._id}/an?_method=PATCH`, {}],
      ['POST', `/nguoi-ban/tin-dang/${target._id}/hien?_method=PATCH`, {}],
      ['POST', `/nguoi-ban/tin-dang/${target._id}/gia-han?_method=PATCH`, {}],
      ['POST', `/nguoi-ban/tin-dang/${target._id}?_method=DELETE`, {}],
    ];
    for (const [m, u, f] of otherUrls) {
      const rr = m === 'GET' ? await Bc.get(u) : await Bc.post(u, f);
      ok(rr.status === 404, `B ${m} ${u.replace(String(target._id), ':id').replace('/nguoi-ban/tin-dang', '')} trên tin của A -> 404`);
    }
    const after = await Listing.findById(target._id).lean();
    ok(JSON.stringify(before) === JSON.stringify(after), 'Tin của A không bị thay đổi sau các lần B tấn công');
    r = await Bc.get('/nguoi-ban/tin-dang');
    ok(tabCount(r.text, 'Tất cả') === 0 && !r.text.includes(target.code), 'B không thấy tin của A trong danh sách');
    r = await Bc.get(`/nguoi-ban/tin-dang?q=${target.code}`);
    ok((r.text.match(/class="s-row"/g) || []).length === 0, 'B tìm theo mã tin của A cũng không ra');
    r = await Bc.get('/nguoi-ban/tin-dang/khong-phai-id/sua');
    ok(r.status === 404, 'ID sai định dạng -> 404');

    // ============ Ẩn / hiện / gia hạn / xóa ============
    const act = (c, id, p, m) => c.post(`/nguoi-ban/tin-dang/${id}${p}?_method=${m}`, {});
    r = await act(A, all[0]._id, '/an', 'PATCH');
    ok(r.status === 302 && (await Listing.findById(all[0]._id).lean()).status === 'hidden', 'Ẩn tin đang hiển thị -> hidden');
    r = await anon.get(`/nha-dat-ban/${all[0].slug}`);
    ok(r.status === 404, 'Tin đã ẩn không còn hiển thị công khai');
    r = await act(A, all[0]._id, '/hien', 'PATCH');
    ok((await Listing.findById(all[0]._id).lean()).status === 'active', 'Hiện lại tin đã ẩn -> active');
    r = await act(A, all[6]._id, '/an', 'PATCH'); // tin pending
    ok((await Listing.findById(all[6]._id).lean()).status === 'pending', 'Không ẩn được tin đang chờ duyệt (trạng thái giữ nguyên)');
    r = await A.get('/nguoi-ban/tin-dang');
    ok(r.text.includes('Chỉ ẩn được tin đang hiển thị'), 'Hiện thông báo lỗi tiếng Việt khi ẩn sai trạng thái');
    await set(all[4], { expiresAt: new Date(Date.now() - day) }); // tin ẩn nhưng đã hết hạn
    await act(A, all[4]._id, '/hien', 'PATCH');
    ok((await Listing.findById(all[4]._id).lean()).status === 'expired', 'Hiện tin đã ẩn nhưng hết hạn -> chuyển thành "hết hạn" (cần gia hạn)');
    // Gia hạn
    r = await act(A, all[0]._id, '/gia-han', 'PATCH');
    const remain = ((await Listing.findById(all[0]._id).lean()).expiresAt - Date.now()) / day;
    ok(remain > 49 && remain < 51, `Tin còn 20 ngày: gia hạn được, hạn mới ~50 ngày (${remain.toFixed(1)})`);
    await set(all[0], { expiresAt: new Date(Date.now() + 40 * day) });
    const e0 = (await Listing.findById(all[0]._id).lean()).expiresAt.getTime();
    await act(A, all[0]._id, '/gia-han', 'PATCH');
    ok((await Listing.findById(all[0]._id).lean()).expiresAt.getTime() === e0, 'Tin còn hạn trên 30 ngày: từ chối gia hạn (không đổi)');
    const exp1 = (await Listing.findById(all[1]._id).lean()).expiresAt.getTime();
    await act(A, all[1]._id, '/gia-han', 'PATCH');
    const exp1b = (await Listing.findById(all[1]._id).lean()).expiresAt.getTime();
    ok(Math.abs(exp1b - (exp1 + 30 * day)) < 2000, 'Tin sắp hết hạn: cộng đúng 30 ngày vào hạn cũ');
    await act(A, all[2]._id, '/gia-han', 'PATCH');
    const rn = await Listing.findById(all[2]._id).lean();
    ok(rn.status === 'active' && Math.abs(rn.expiresAt - (Date.now() + 30 * day)) < 60000, 'Tin hết hạn: gia hạn -> active, hạn mới = hôm nay + 30 ngày');
    // Xóa
    r = await A.post(`/nguoi-ban/tin-dang/${all[5]._id}?_method=DELETE`, {}, { csrf: false });
    ok(r.status === 403, 'Xóa tin không có CSRF -> 403');
    r = await A.get(`/nguoi-ban/tin-dang/${all[5]._id}`);
    ok(r.status === 404, 'Không xóa được bằng GET (chỉ DELETE)');
    r = await act(A, all[5]._id, '', 'DELETE');
    const dl = await Listing.findById(all[5]._id).lean();
    ok(r.status === 302 && dl.deleted === true && dl.deletedBy.account_id === String(uA._id) && !!dl.deletedBy.deletedAt, 'Xóa mềm: deleted = true + ghi deletedBy');
    ok(!!dl.title, 'Tin vẫn còn trong DB (xóa mềm, không mất dữ liệu)');
    r = await A.get('/nguoi-ban/tin-dang');
    ok(tabCount(r.text, 'Tất cả') === total + 6 - 1 && !r.text.includes(all[5].code), 'Tin đã xóa không còn trong danh sách và số đếm');
    r = await act(A, all[5]._id, '', 'DELETE');
    ok(r.status === 404, 'Xóa lần hai -> 404');
    ok(r.status === 404 && (await anon.get(`/nha-dat-ban/${all[5].slug}`)).status === 404, 'Tin đã xóa không xem được công khai');

    // ============ Sửa tin ============
    await set(all[3], { status: 'rejected', rejectReason: 'Ảnh quá mờ' });
    r = await A.get(`/nguoi-ban/tin-dang/${all[3]._id}/sua`);
    ok(r.status === 200 && r.text.includes('Tin bị từ chối') && r.text.includes('Ảnh quá mờ') && r.text.includes('value="900"') && r.text.includes('<option value="million" selected'), 'Trang sửa: hiện lý do từ chối + điền sẵn dữ liệu (giá 900, đơn vị triệu)');
    ok(r.text.includes(u1) && r.text.includes(u2), 'Trang sửa điền sẵn các ảnh hiện có');
    r = await A.post(`/nguoi-ban/tin-dang/${all[3]._id}?_method=PATCH`, good({ title: 'a' }));
    ok(r.status === 400 && r.text.includes('Tiêu đề cần ít nhất 10'), 'Sửa với dữ liệu sai -> báo lỗi, giữ nguyên trang sửa');
    ok((await Listing.findById(all[3]._id).lean()).status === 'rejected', 'Sửa lỗi không làm đổi trạng thái');
    r = await A.post(`/nguoi-ban/tin-dang/${all[3]._id}?_method=PATCH`, good({ title: 'Bán căn hộ đã sửa lại tiêu đề và giá', priceValue: '4', images: [u1] }));
    const ed = await Listing.findById(all[3]._id).lean();
    ok(r.status === 302 && ed.status === 'pending' && !ed.rejectReason && ed.price === 4e9, 'Sửa đúng: tin bị từ chối -> quay lại "chờ duyệt", xóa lý do, giá mới 4 tỷ');
    ok(ed.updatedBy.length === 1 && ed.updatedBy[0].account_id === String(uA._id), 'Ghi lịch sử updatedBy');
    ok(ed.images.length === 1 && ed.images[0] === u1, 'Danh sách ảnh cập nhật (còn 1 ảnh)');
    let gone = false;
    for (let i = 0; i < 12 && !gone; i++) { await sleep(500); try { await cloudinary.api.resource(upload.publicIdFromUrl(u2)); } catch (e) { gone = true; } }
    ok(gone, 'Ảnh bị gỡ khỏi tin đã bị XÓA khỏi Cloudinary (không để ảnh rác)');
    await set(all[0], { status: 'active' });
    await A.post(`/nguoi-ban/tin-dang/${all[0]._id}?_method=PATCH`, good({ images: [u1], title: 'Tin đang hiển thị được chỉnh sửa nội dung' }));
    ok((await Listing.findById(all[0]._id).lean()).status === 'pending', 'Sửa tin đang hiển thị -> quay lại "chờ duyệt" để duyệt lại');

    // ============ Bảo trì định kỳ ============
    await set(all[1], { status: 'active', expiresAt: new Date(Date.now() - 1000) });
    await set(all[7], { status: 'scheduled', publishAt: new Date(Date.now() - 1000) });
    await set(all[8], { status: 'scheduled', publishAt: new Date(Date.now() + 5 * day) });
    const mt = await sellerService.runMaintenance();
    ok((await Listing.findById(all[1]._id).lean()).status === 'expired' && mt.expired >= 1, 'Bảo trì: tin quá hạn -> expired');
    ok((await Listing.findById(all[7]._id).lean()).status === 'active' && mt.published >= 1, 'Bảo trì: tin hẹn giờ đã đến giờ -> active');
    ok((await Listing.findById(all[8]._id).lean()).status === 'scheduled', 'Tin hẹn giờ chưa đến giờ vẫn "chờ hiển thị"');

    // ============ Khách hàng (Lead) ============
    const act1 = await Listing.findOne({ _id: all[7]._id }).lean(); // đang active
    const lead = (c, slug, body) => c.req('POST', `/nha-dat-ban/${slug}/lien-he`, { json: body, headers: J });
    r = await lead(anon, act1.slug, { name: '', phone: '123' });
    ok(r.status === 400 && JSON.parse(r.text).errors.name && JSON.parse(r.text).errors.phone, 'Yêu cầu liên hệ sai dữ liệu -> 400 + lỗi từng ô');
    r = await lead(anon, act1.slug, { name: 'Khách Quan Tâm', phone: '0988 111 222', message: 'Tôi muốn xem nhà cuối tuần <b>này</b>' });
    ok(r.status === 200 && JSON.parse(r.text).ok, 'Khách (chưa đăng nhập) gửi yêu cầu liên hệ thành công');
    r = await lead(anon, ed.slug, { name: 'Khách', phone: '0988111222' });
    ok(r.status === 404, 'Gửi yêu cầu tới tin chưa duyệt -> 404');
    const ld = await Lead.findOne({ seller: uA._id }).lean();
    ok(ld && ld.name === 'Khách Quan Tâm' && ld.phone === '0988111222' && ld.status === 'new' && String(ld.listing) === String(act1._id), 'Lead lưu đúng (gắn tin + chủ tin)');
    r = await anon.req('POST', `/nha-dat-ban/${act1.slug}/lien-he`, { json: { name: 'K', phone: '0988111222' }, headers: { ...J, 'x-csrf-token': 'sai' } });
    ok(r.status === 403, 'Gửi yêu cầu liên hệ sai CSRF -> 403');
    r = await A.get('/nguoi-ban/khach-hang');
    ok(r.text.includes('Khách Quan Tâm') && r.text.includes('0988 111 222') && r.text.includes('Mới') && r.text.includes('&lt;b&gt;này&lt;/b&gt;'), 'Người bán thấy khách + SĐT đầy đủ + lời nhắn (đã escape HTML)');
    ok(/class="nav-count"[^>]*>1</.test(r.text), 'Tab Khách hàng có badge số khách mới');
    r = await Bc.get('/nguoi-ban/khach-hang');
    ok(!r.text.includes('Khách Quan Tâm'), 'B không thấy khách của A');
    r = await Bc.post(`/nguoi-ban/khach-hang/${ld._id}?_method=PATCH`, {});
    ok(r.status === 404 && (await Lead.findById(ld._id).lean()).status === 'new', 'B không đánh dấu được khách của A (404)');
    r = await A.post(`/nguoi-ban/khach-hang/${ld._id}?_method=PATCH`, {});
    ok(r.status === 302 && (await Lead.findById(ld._id).lean()).status === 'contacted', 'A đánh dấu "đã liên hệ" thành công');

    // ============ Tài khoản ============
    r = await A.post('/nguoi-ban/tai-khoan?_method=PATCH', { fullName: '', phone: '12' });
    ok(r.status === 400 && r.text.includes('Vui lòng nhập họ và tên') && r.text.includes('Số điện thoại phải có 10'), 'Sửa thông tin sai -> báo lỗi');
    r = await A.post('/nguoi-ban/tai-khoan?_method=PATCH', { fullName: 'Người Bán Một', phone: userBody(2).phone });
    ok(r.status === 409 && r.text.includes('đã được tài khoản khác sử dụng'), 'Trùng số điện thoại với tài khoản khác -> báo lỗi');
    r = await A.post('/nguoi-ban/tai-khoan?_method=PATCH', { fullName: 'Người Bán Một', phone: '0912 000 111' });
    const up = await User.findById(uA._id).lean();
    ok(r.status === 302 && up.fullName === 'Người Bán Một' && up.phone === '0912000111', 'Cập nhật thông tin cá nhân thành công');
    const A2 = client(); await A2.get('/user/login'); await A2.post('/user/login', { account: userBody(1).email, password: userBody(1).password });
    ok((await A2.get('/nguoi-ban')).status === 200, 'Thiết bị thứ hai của A đang đăng nhập');
    r = await A.post('/nguoi-ban/tai-khoan/mat-khau?_method=PATCH', { currentPassword: 'SaiMatKhau1', newPassword: 'MatKhauMoi99', confirmPassword: 'MatKhauMoi99' });
    ok(r.status === 400 && r.text.includes('Mật khẩu hiện tại chưa đúng'), 'Đổi mật khẩu: sai mật khẩu hiện tại -> báo lỗi');
    r = await A.post('/nguoi-ban/tai-khoan/mat-khau?_method=PATCH', { currentPassword: userBody(1).password, newPassword: 'matkhaumoi', confirmPassword: 'matkhaumoi' });
    ok(r.status === 400 && r.text.includes('cả chữ và số'), 'Đổi mật khẩu: mật khẩu mới yếu -> báo lỗi');
    r = await A.post('/nguoi-ban/tai-khoan/mat-khau?_method=PATCH', { currentPassword: userBody(1).password, newPassword: 'MatKhauMoi99', confirmPassword: 'KhacHan123' });
    ok(r.status === 400 && r.text.includes('chưa khớp'), 'Đổi mật khẩu: nhập lại không khớp -> báo lỗi');
    r = await A.post('/nguoi-ban/tai-khoan/mat-khau?_method=PATCH', { currentPassword: userBody(1).password, newPassword: 'MatKhauMoi99', confirmPassword: 'MatKhauMoi99' });
    ok(r.status === 302, 'Đổi mật khẩu thành công');
    ok((await A.get('/nguoi-ban')).status === 200, 'Phiên hiện tại vẫn đăng nhập sau khi đổi mật khẩu');
    ok((await A2.get('/nguoi-ban')).status === 302, 'Thiết bị khác bị đăng xuất sau khi đổi mật khẩu');
    const A3 = client(); await A3.get('/user/login');
    ok((await A3.post('/user/login', { account: userBody(1).email, password: userBody(1).password })).status === 401, 'Mật khẩu cũ không còn đăng nhập được');
    ok((await A3.post('/user/login', { account: userBody(1).email, password: 'MatKhauMoi99' })).status === 302, 'Mật khẩu mới đăng nhập được');

    // ============ Giới hạn tần suất (server riêng, giới hạn mặc định) ============
    const loneActive = await Listing.findById(all[7]._id).lean();
    server2 = await start(PORT2, {});
    const RL = client(B2); await RL.get('/');
    let hit = 0;
    for (let i = 1; i <= 7 && !hit; i++) { const x = await RL.req('POST', `/nha-dat-ban/${loneActive.slug}/lien-he`, { json: { name: 'Spam', phone: '0988111222' }, headers: J }); if (x.status === 429) hit = i; }
    ok(hit === 6, `Form liên hệ: bị chặn 429 ở lần thứ ${hit} (giới hạn 5 lần/giờ)`);
    const RU = client(B2); await RU.get('/user/login'); await RU.post('/user/register', userBody(3));
    let hitUp = 0;
    for (let i = 1; i <= 33 && !hitUp; i++) { const x = await RU.req('POST', '/nguoi-ban/anh', { formData: new FormData(), headers: J }); if (x.status === 429) hitUp = i; }
    ok(hitUp === 31 && true, `Upload ảnh: bị chặn 429 ở lần thứ ${hitUp} (giới hạn 30 yêu cầu/10 phút)`);
  } finally {
    ok(!/nhaviet-test\.local|09120000|0988111222|Matkhau|MatKhauMoi/.test(serverLog), 'Log server không chứa email, SĐT, mật khẩu');
    await upload.removeImages(uploaded);
    await cleanupUsers();
    await mongoose.disconnect();
    server.kill(); if (server2) server2.kill();
    console.log(`\nKết quả: ${pass} đạt, ${fail} lỗi`);
    process.exit(fail ? 1 : 0);
  }
})().catch((e) => { console.error('Lỗi chạy test:', e); process.exit(1); });
