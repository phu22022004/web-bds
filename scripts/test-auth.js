// Kiểm thử tự động GĐ3 (tài khoản): chạy một server thử riêng ở cổng 3100 với MAIL_DISABLED=1 (không gửi thư thật).
// Dùng: node scripts/test-auth.js        (cần MongoDB trong .env; dữ liệu thử có đuôi @nhaviet-test.local và được dọn khi xong)
require('dotenv').config({ quiet: true });
const { spawn } = require('child_process');
const path = require('path');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/user.model');
const ForgotPassword = require('../models/forgot-password.model');
const Listing = require('../models/listing.model');

const PORT = 3100;
const B = `http://localhost:${PORT}`;
const PORT2 = 3101; // server thứ hai với giới hạn tần suất mặc định, dùng cho phép thử 429
const B2 = `http://localhost:${PORT2}`;
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'ĐẠT ' : 'LỖI ', m); };

// Client có cookie jar, tự xử lý Set-Cookie
function client(base = B) {
  const jar = {};
  const update = (res) => {
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(';');
      const i = kv.indexOf('=');
      const name = kv.slice(0, i), val = kv.slice(i + 1);
      if (/expires=Thu, 01 Jan 1970/i.test(c) || /max-age=0/i.test(c)) delete jar[name]; else jar[name] = val;
    }
  };
  const req = async (method, url, { form, json, headers = {}, csrf = true } = {}) => {
    const h = { cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '), ...headers };
    let body;
    if (form) {
      const f = { ...form };
      if (csrf && jar['nhaviet.csrf'] && f._csrf === undefined) f._csrf = jar['nhaviet.csrf'];
      body = new URLSearchParams(f).toString();
      h['content-type'] = 'application/x-www-form-urlencoded';
    } else if (json) { body = JSON.stringify(json); h['content-type'] = 'application/json'; }
    const res = await fetch(base + url, { method, headers: h, body, redirect: 'manual' });
    update(res);
    const text = await res.text();
    return { status: res.status, text, loc: res.headers.get('location'), headers: res.headers, setCookie: res.headers.getSetCookie() };
  };
  return { jar, get: (u, o) => req('GET', u, o), post: (u, f, o) => req('POST', u, { form: f, ...o }), req };
}

const good = (n) => ({ fullName: `Người Thử ${n}`, email: `t${n}@nhaviet-test.local`, phone: `091100000${n}`, password: 'Matkhau123', accountType: 'finder', terms: 'on' });

(async () => {
  // ---- Khởi động server thử, gom log để kiểm tra không lộ thông tin cá nhân
  let serverLog = '';
  const start = async (port, env) => {
    const s = spawn(process.execPath, ['index.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: String(port), MAIL_DISABLED: '1', ...env } });
    s.stdout.on('data', (d) => (serverLog += d));
    s.stderr.on('data', (d) => (serverLog += d));
    for (let i = 0; i < 40; i++) { try { await fetch(`http://localhost:${port}/`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
    return s;
  };
  // Server chính nới giới hạn tần suất x20 để bộ test không tự chặn mình
  const server = await start(PORT, { RATE_LIMIT_MULTIPLIER: '20' });
  let server2;
  await mongoose.connect(process.env.MONGODB_URL);
  await User.deleteMany({ email: /@nhaviet-test\.local$/ });
  await ForgotPassword.deleteMany({ email: /@nhaviet-test\.local$/ });

  try {
    // ================= Header bảo mật =================
    let c = client();
    let r = await c.get('/user/login');
    ok(/default-src 'self'/.test(r.headers.get('content-security-policy') || '') && !/unsafe-inline.*script|script-src[^;]*unsafe-inline/.test(r.headers.get('content-security-policy')), 'CSP có mặt, script-src không cho inline');
    ok(!r.headers.get('x-powered-by') && r.headers.get('x-content-type-options') === 'nosniff', 'Ẩn X-Powered-By, có X-Content-Type-Options');
    const csrfCookie = r.setCookie.find((x) => x.startsWith('nhaviet.csrf'));
    ok(/HttpOnly/i.test(csrfCookie) && /SameSite=Lax/i.test(csrfCookie), 'Cookie CSRF: HttpOnly + SameSite=Lax');
    ok(r.text.includes('name="_csrf"') && !r.setCookie.some((x) => x.startsWith('nhaviet.sid')), 'Form có _csrf; khách chưa đăng nhập không bị tạo session thừa');

    // ================= CSRF =================
    r = await c.post('/user/register', good(1), { csrf: false });
    ok(r.status === 403 && r.text.includes('Phiên làm việc đã hết hạn'), 'POST không có CSRF -> 403 (trang lỗi tiếng Việt)');
    r = await c.post('/user/register', { ...good(1), _csrf: 'a'.repeat(64) });
    ok(r.status === 403, 'POST với CSRF sai -> 403');
    ok(!(await User.exists({ email: good(1).email })), 'Request bị chặn CSRF không tạo tài khoản');

    // ================= Đăng ký: kiểm tra dữ liệu =================
    r = await c.post('/user/register', { fullName: '', email: 'sai', phone: '123', password: 'abc', accountType: 'finder' });
    ok(r.status === 400, 'Đăng ký dữ liệu sai -> 400');
    ['Vui lòng nhập họ và tên', 'Số điện thoại phải có 10 chữ số', 'Email chưa đúng định dạng', 'Mật khẩu phải có ít nhất 8 ký tự', 'Bạn cần đồng ý với Điều khoản'].forEach((m) => ok(r.text.includes(m), `Thông báo lỗi: "${m}"`));
    r = await c.post('/user/register', { ...good(1), fullName: 'Nguyễn Văn Thử', password: 'chuchucuchu' });
    ok(r.status === 400 && r.text.includes('Mật khẩu cần có cả chữ và số'), 'Mật khẩu chỉ có chữ bị từ chối');
    ok(r.text.includes('value="Nguyễn Văn Thử"') && r.text.includes(`value="${good(1).email}"`), 'Giữ lại dữ liệu đã nhập khi lỗi (họ tên, email)');
    ok(!r.text.includes('chuchucuchu'), 'Không điền lại mật khẩu vào form');
    ok(!(await User.exists({ email: good(1).email })), 'Dữ liệu sai không tạo tài khoản');
    r = await c.post('/user/register', { ...good(1), email: 'a@b.vn', phone: '+84 911 000 001', fullName: 'X' });
    ok(r.status === 400 && r.text.includes('ít nhất 2 ký tự'), 'Họ tên 1 ký tự bị từ chối');

    // ================= Đăng ký thành công =================
    r = await c.post('/user/register', good(1));
    ok(r.status === 302 && r.loc === '/', 'Đăng ký đúng -> chuyển về trang chủ');
    const sid = r.setCookie.find((x) => x.startsWith('nhaviet.sid'));
    ok(sid && /HttpOnly/i.test(sid) && /SameSite=Lax/i.test(sid), 'Cookie session: HttpOnly + SameSite=Lax');
    ok(sid && !/Expires=|Max-Age=/i.test(sid), 'Không chọn "ghi nhớ" -> cookie phiên (hết khi đóng trình duyệt)');
    const u1 = await User.findOne({ email: good(1).email }).lean();
    ok(u1 && /^\$2[aby]\$12\$/.test(u1.passwordHash) && u1.passwordHash !== good(1).password, 'Mật khẩu lưu bằng bcrypt (cost 12), không lưu bản gốc');
    ok(u1 && u1.phone === '0911000001' && u1.accountType === 'finder', 'Số điện thoại chuẩn hóa, loại tài khoản đúng');
    r = await c.get('/');
    ok(r.text.includes('Tạo tài khoản thành công') && r.text.includes('user-menu') && r.text.includes('action="/user/logout"'), 'Trang chủ: thông báo thành công + menu người dùng + nút đăng xuất (form POST)');
    r = await c.get('/user/login');
    ok(r.status === 302 && r.loc === '/', 'Đã đăng nhập mà vào /user/login -> về trang chủ');

    // ================= Trùng email / SĐT =================
    let c2 = client(); await c2.get('/user/register');
    r = await c2.post('/user/register', { ...good(1), phone: '0911000099' });
    ok(r.status === 409 && r.text.includes('Email này đã được đăng ký'), 'Trùng email -> 409 + thông báo');
    r = await c2.post('/user/register', { ...good(1), email: 'khac@nhaviet-test.local' });
    ok(r.status === 409 && r.text.includes('Số điện thoại này đã được đăng ký'), 'Trùng số điện thoại -> 409 + thông báo');
    r = await c2.post('/user/register', { ...good(2), fullName: '<script>alert(1)</script>' });
    ok(r.status === 302, 'Đăng ký tên có thẻ HTML thành công (lưu nguyên văn)');
    r = await c2.get('/');
    ok(!r.text.includes('<script>alert(1)</script>') && r.text.includes('&lt;script&gt;'), 'Tên chứa <script> được escape khi hiển thị (chống XSS)');

    // ================= Đăng xuất =================
    r = await c.post('/user/logout', {});
    ok(r.status === 302 && r.loc === '/', 'Đăng xuất -> chuyển về trang chủ');
    r = await c.get('/');
    ok(r.text.includes('Bạn đã đăng xuất') && !r.text.includes('user-menu'), 'Sau đăng xuất: thông báo + không còn menu người dùng');
    r = await c.get('/user/saved');
    ok(r.status === 302 && r.loc.startsWith('/user/login?next='), 'Chưa đăng nhập vào /user/saved -> chuyển tới đăng nhập kèm next');

    // ================= Đăng nhập =================
    c = client(); await c.get('/user/login');
    r = await c.post('/user/login', { account: '', password: '' });
    ok(r.status === 400 && r.text.includes('Vui lòng nhập email hoặc số điện thoại') && r.text.includes('Vui lòng nhập mật khẩu'), 'Đăng nhập thiếu dữ liệu -> báo lỗi từng ô');
    const t0 = Date.now(); r = await c.post('/user/login', { account: good(1).email, password: 'SaiMatKhau1' }); const tWrong = Date.now() - t0;
    const msgWrong = (r.text.match(/class="form-alert"[^>]*>([^<]+)</) || [])[1];
    const t1 = Date.now(); const r2 = await c.post('/user/login', { account: 'khongco@nhaviet-test.local', password: 'SaiMatKhau1' }); const tNone = Date.now() - t1;
    const msgNone = (r2.text.match(/class="form-alert"[^>]*>([^<]+)</) || [])[1];
    ok(r.status === 401 && msgWrong && msgWrong === msgNone, `Sai mật khẩu và tài khoản không tồn tại cho CÙNG thông báo (không lộ tài khoản): "${msgWrong}"`);
    ok(Math.abs(tWrong - tNone) < 250, `Thời gian phản hồi tương đương (${tWrong}ms vs ${tNone}ms) -> khó dò tài khoản bằng thời gian`);
    ok(r.text.includes(`value="${good(1).email}"`), 'Sai mật khẩu vẫn giữ lại email đã nhập');

    r = await c.post('/user/login', { account: good(1).email.toUpperCase(), password: good(1).password, next: '//evil.com/x' });
    ok(r.status === 302 && r.loc === '/', 'Đăng nhập bằng email (không phân biệt hoa thường); next=//evil.com bị bỏ qua (chống open redirect)');
    ok(!r.setCookie.find((x) => x.startsWith('nhaviet.sid')).match(/Expires=|Max-Age=/i), 'Không tick ghi nhớ -> cookie phiên');
    c = client(); await c.get('/user/login');
    r = await c.post('/user/login', { account: '0911 000 001', password: good(1).password, remember: 'on', next: '/nha-dat-ban' });
    ok(r.status === 302 && r.loc === '/nha-dat-ban', 'Đăng nhập bằng số điện thoại (có dấu cách); next nội bộ được giữ');
    const ck = r.setCookie.find((x) => x.startsWith('nhaviet.sid'));
    const maxAge = (ck.match(/Max-Age=(\d+)/i) || [])[1];
    ok(ck && (Number(maxAge) > 29 * 86400 || /Expires=/i.test(ck)), `Tick "ghi nhớ" -> cookie sống ~30 ngày (${maxAge || 'Expires'})`);
    const sidBefore = c.jar['nhaviet.sid'];
    r = await c.post('/user/login', { account: good(1).email, password: good(1).password }, {});
    ok(r.status === 302 && r.loc === '/', 'Đã đăng nhập mà POST /user/login lại -> chuyển về trang chủ (guestOnly)');

    // Injection
    c = client(); await c.get('/user/login');
    r = await c.req('POST', '/user/login', { json: { account: { $ne: null }, password: { $ne: null } }, headers: { 'x-csrf-token': c.jar['nhaviet.csrf'] } });
    ok(r.status === 400 || r.status === 401, 'Đăng nhập bằng JSON {"$ne":null} (NoSQL injection) không vượt qua được: ' + r.status);
    r = await c.post('/user/login', { 'account[$ne]': 'x', 'password[$ne]': 'x' });
    ok(r.status === 400 || r.status === 401, 'Tham số account[$ne] không vượt qua được: ' + r.status);

    // ================= Tin đã lưu =================
    const [sale, pending] = await Promise.all([Listing.findOne({ purpose: 'sale', status: 'active' }).lean(), Listing.findOne({ status: 'pending' }).lean()]);
    const anon = client(); await anon.get('/');
    r = await anon.req('POST', `/user/saved/${sale._id}`, { headers: { accept: 'application/json', 'x-csrf-token': anon.jar['nhaviet.csrf'] } });
    ok(r.status === 401 && JSON.parse(r.text).redirect === '/user/login', 'Chưa đăng nhập bấm lưu tin -> 401 + đường dẫn đăng nhập (JSON)');
    c = client(); await c.get('/user/login');
    await c.post('/user/login', { account: good(1).email, password: good(1).password });
    const J = { accept: 'application/json', 'x-csrf-token': undefined };
    const saveReq = (id) => c.req('POST', `/user/saved/${id}`, { headers: { accept: 'application/json', 'x-csrf-token': c.jar['nhaviet.csrf'] } });
    r = await saveReq(sale._id);
    ok(r.status === 200 && JSON.parse(r.text).saved === true, 'Bấm lưu tin -> saved: true');
    r = await c.get('/user/saved');
    ok(r.status === 200 && r.text.includes(sale.title.slice(0, 25)) && r.text.includes('data-save-id'), 'Trang Tin đã lưu hiện tin vừa lưu');
    r = await c.get('/');
    r = await saveReq(sale._id);
    ok(r.status === 200 && JSON.parse(r.text).saved === false, 'Bấm lần nữa -> bỏ lưu (saved: false)');
    ok((await User.findById(u1._id).lean()).savedListings.length === 0, 'DB: savedListings về rỗng');
    r = await saveReq('khong-phai-objectid');
    ok(r.status === 404, 'ID không hợp lệ -> 404');
    r = await saveReq(pending._id);
    ok(r.status === 404, 'Tin chưa duyệt không lưu được -> 404');
    r = await c.req('POST', `/user/saved/${sale._id}`, { headers: { accept: 'application/json' } });
    ok(r.status === 403, 'Lưu tin không kèm CSRF -> 403');
    await saveReq(sale._id); await saveReq(sale._id); await saveReq(sale._id);
    ok((await User.findById(u1._id).lean()).savedListings.length === 1, 'Bấm lưu liên tục không tạo bản ghi trùng');

    // ================= Quên mật khẩu (OTP) =================
    c = client(); await c.get('/user/forgot-password');
    r = await c.post('/user/forgot-password', { email: 'sai-dinh-dang' });
    ok(r.status === 400 && r.text.includes('Email chưa đúng định dạng'), 'Quên mật khẩu: email sai định dạng báo lỗi');
    r = await c.post('/user/forgot-password', { email: 'khongco@nhaviet-test.local' });
    const locNone = r.loc;
    r = await c.get(locNone);
    ok(r.text.includes('Nếu email này đã đăng ký'), 'Email không tồn tại: vẫn báo "nếu đã đăng ký..." (không lộ tài khoản)');
    ok(!(await ForgotPassword.exists({ email: 'khongco@nhaviet-test.local' })), 'Email không tồn tại: không tạo OTP');
    r = await c.post('/user/forgot-password', { email: good(1).email });
    ok(r.status === 302 && r.loc.startsWith('/user/reset-password?email='), 'Email tồn tại: cùng phản hồi, chuyển sang trang nhập OTP');
    let fp = await ForgotPassword.findOne({ email: good(1).email }).lean();
    ok(fp && !/^\d{6}$/.test(fp.otpHash) && fp.otpHash.startsWith('$2'), 'OTP lưu dạng băm bcrypt (không lưu OTP gốc)');
    const ttl = (fp.expireAt - Date.now()) / 60000;
    ok(ttl > 9 && ttl <= 10, `OTP hết hạn sau ~10 phút (${ttl.toFixed(1)} phút)`);
    const idx = (await ForgotPassword.collection.indexes()).find((i) => i.key.expireAt);
    ok(idx && idx.expireAfterSeconds === 0, 'Có TTL index để Mongo tự xóa OTP hết hạn');
    const before = fp._id;
    await c.post('/user/forgot-password', { email: good(1).email });
    ok(String((await ForgotPassword.findOne({ email: good(1).email }).lean())._id) === String(before), 'Yêu cầu lại trong 60 giây không tạo OTP mới (chống spam)');

    // Đặt OTP biết trước để kiểm tra luồng (OTP thật chỉ có trong email)
    const setOtp = async (otp, extra = {}) => ForgotPassword.updateOne({ email: good(1).email }, { otpHash: await bcrypt.hash(otp, 4), attempts: 0, expireAt: new Date(Date.now() + 600000), ...extra });
    await setOtp('123456');
    await c.get(`/user/reset-password?email=${encodeURIComponent(good(1).email)}`);
    r = await c.post('/user/reset-password', { email: good(1).email, otp: '12ab', password: 'MatKhauMoi99', confirmPassword: 'MatKhauMoi99' });
    ok(r.status === 400 && r.text.includes('Mã OTP gồm đúng 6 chữ số'), 'OTP sai định dạng báo lỗi');
    r = await c.post('/user/reset-password', { email: good(1).email, otp: '123456', password: 'MatKhauMoi99', confirmPassword: 'KhacHan123' });
    ok(r.status === 400 && r.text.includes('Mật khẩu nhập lại chưa khớp'), 'Mật khẩu nhập lại không khớp báo lỗi');
    r = await c.post('/user/reset-password', { email: good(1).email, otp: '123456', password: 'yeuyeuyeu', confirmPassword: 'yeuyeuyeu' });
    ok(r.status === 400 && r.text.includes('cả chữ và số'), 'Mật khẩu mới yếu bị từ chối');
    r = await c.post('/user/reset-password', { email: good(1).email, otp: '000000', password: 'MatKhauMoi99', confirmPassword: 'MatKhauMoi99' });
    ok(r.status === 400 && r.text.includes('Mã OTP không đúng hoặc đã hết hạn'), 'OTP sai -> báo lỗi chung');
    ok((await ForgotPassword.findOne({ email: good(1).email }).lean()).attempts === 1, 'Đếm số lần nhập sai (attempts = 1)');
    for (let i = 0; i < 4; i++) await c.post('/user/reset-password', { email: good(1).email, otp: '000000', password: 'MatKhauMoi99', confirmPassword: 'MatKhauMoi99' });
    r = await c.post('/user/reset-password', { email: good(1).email, otp: '123456', password: 'MatKhauMoi99', confirmPassword: 'MatKhauMoi99' });
    ok(r.status === 400 && r.text.includes('sai quá nhiều lần'), 'Sai 5 lần -> khóa, ngay cả OTP đúng cũng bị từ chối');
    ok(!(await ForgotPassword.exists({ email: good(1).email })), 'OTP bị xóa sau khi khóa');
    // Hết hạn
    await ForgotPassword.create({ email: good(1).email, otpHash: await bcrypt.hash('123456', 4), expireAt: new Date(Date.now() - 1000) });
    r = await c.post('/user/reset-password', { email: good(1).email, otp: '123456', password: 'MatKhauMoi99', confirmPassword: 'MatKhauMoi99' });
    ok(r.status === 400 && r.text.includes('đã hết hạn'), 'OTP đã hết hạn bị từ chối');
    await ForgotPassword.deleteMany({ email: good(1).email });

    // Đặt lại thành công + đăng xuất mọi thiết bị
    const dev = client(); await dev.get('/user/login'); // "thiết bị khác" đang đăng nhập bằng mật khẩu cũ
    await dev.post('/user/login', { account: good(1).email, password: good(1).password });
    ok((await dev.get('/user/saved')).status === 200, 'Thiết bị khác đang đăng nhập (mật khẩu cũ)');
    await ForgotPassword.create({ email: good(1).email, otpHash: await bcrypt.hash('654321', 4), expireAt: new Date(Date.now() + 600000) });
    r = await c.post('/user/reset-password', { email: good(1).email, otp: '654321', password: 'MatKhauMoi99', confirmPassword: 'MatKhauMoi99' });
    ok(r.status === 302 && r.loc === '/user/login', 'Đặt lại mật khẩu đúng OTP -> chuyển tới trang đăng nhập');
    ok((await c.get('/user/login')).text.includes('Đặt lại mật khẩu thành công'), 'Hiện thông báo thành công');
    ok(!(await ForgotPassword.exists({ email: good(1).email })), 'OTP bị xóa sau khi dùng (không dùng lại được)');
    r = await dev.get('/user/saved');
    ok(r.status === 302, 'Đặt lại mật khẩu -> thiết bị khác bị đăng xuất');
    r = await c.post('/user/login', { account: good(1).email, password: good(1).password });
    ok(r.status === 401, 'Mật khẩu cũ không còn đăng nhập được');
    r = await c.post('/user/login', { account: good(1).email, password: 'MatKhauMoi99' });
    ok(r.status === 302, 'Mật khẩu mới đăng nhập được');
    r = await c.post('/user/reset-password', { email: good(1).email, otp: '654321', password: 'LanBa123456', confirmPassword: 'LanBa123456' });
    ok(r.status === 302 && r.loc === '/', 'Đã đăng nhập thì /user/reset-password chuyển về trang chủ');

    // ================= Tài khoản bị khóa =================
    await User.updateOne({ email: good(2).email }, { status: 'blocked' });
    c = client(); await c.get('/user/login');
    r = await c.post('/user/login', { account: good(2).email, password: good(2).password });
    ok(r.status === 401 && r.text.includes('đã bị khóa'), 'Tài khoản bị khóa không đăng nhập được');
    // Khóa khi đang đăng nhập
    await User.updateOne({ email: good(1).email }, { status: 'blocked' });
    c = client(); await c.get('/user/login');
    await User.updateOne({ email: good(1).email }, { status: 'active' });
    await c.post('/user/login', { account: good(1).email, password: 'MatKhauMoi99' });
    await User.updateOne({ email: good(1).email }, { status: 'blocked' });
    r = await c.get('/user/saved');
    ok(r.status === 302, 'Tài khoản bị khóa giữa chừng -> phiên bị hủy ở request kế tiếp');
    await User.updateOne({ email: good(1).email }, { status: 'active' });

    // ================= Giới hạn tần suất (chạy cuối vì dùng hết lượt) =================
    server2 = await start(PORT2, {});
    c = client(B2); await c.get('/user/login');
    let got429 = 0, tries = 0;
    for (; tries < 15 && !got429; tries++) { r = await c.post('/user/login', { account: 'x@nhaviet-test.local', password: 'SaiMatKhau1' }); if (r.status === 429) got429 = tries + 1; }
    ok(got429 > 0 && got429 <= 11, `Giới hạn đăng nhập: bị chặn 429 ở lần thử thứ ${got429}`);
    ok(r.text.includes('quá nhiều lần'), 'Trang 429 có thông báo tiếng Việt');
  } finally {
    // ---- Kiểm tra log server không chứa thông tin cá nhân, rồi dọn dữ liệu
    ok(!/nhaviet-test\.local|0911000|Matkhau123|MatKhauMoi99|654321|123456/.test(serverLog), 'Log server không chứa email, SĐT, mật khẩu hay OTP');
    const ids = (await User.find({ email: /@nhaviet-test\.local$/ }).select('_id').lean()).map((u) => String(u._id));
    await User.deleteMany({ email: /@nhaviet-test\.local$/ });
    await ForgotPassword.deleteMany({ email: /@nhaviet-test\.local$/ });
    if (ids.length) await mongoose.connection.db.collection('sessions').deleteMany({ session: { $regex: ids.join('|') } });
    await mongoose.disconnect();
    server.kill();
    if (server2) server2.kill();
    console.log(`\nKết quả: ${pass} đạt, ${fail} lỗi`);
    process.exit(fail ? 1 : 0);
  }
})().catch((e) => { console.error('Lỗi chạy test:', e); process.exit(1); });
