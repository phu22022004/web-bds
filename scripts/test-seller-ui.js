// Kiểm thử giao diện kênh người bán bằng trình duyệt thật (Playwright): đăng tin 5 bước + tải ảnh thật lên Cloudinary, hộp thoại xác nhận,
// bản nháp, vùng bấm >= 44px, không tràn ngang ở 320/390/768px, desktop sidebar. Chụp ảnh vào docs/screenshots/gd4/.
// Cần server đang chạy ở localhost:3000 (npm run dev). Tự tạo và xóa dữ liệu thử (đuôi @nhaviet-test.local) và ảnh Cloudinary thử.
// Lưu ý: dùng form đăng ký thật nên chịu giới hạn 10 lần đăng ký/giờ/IP; nếu bị chặn, đợi hoặc khởi động lại server.
require('dotenv').config({ quiet: true });
const { chromium } = require('playwright');
const mongoose = require('mongoose');
const User = require('../models/user.model');
const Listing = require('../models/listing.model');
const upload = require('../services/upload.service');
const B = process.env.SHOT_BASE || 'http://localhost:3000';
const shots = require('path').join(__dirname, '..', 'docs', 'screenshots', 'gd4');
require('fs').mkdirSync(shots, { recursive: true });
const ok = (c, m) => console.log(c ? 'ĐẠT ' : 'LỖI ', m);
const EMAIL = 'ui-seller@nhaviet-test.local';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

(async () => {
  await mongoose.connect(process.env.MONGODB_URL);
  const wipe = async () => {
    const us = await User.find({ email: /@nhaviet-test\.local$/ }).select('_id').lean();
    const ids = us.map((u) => u._id);
    const ls = await Listing.find({ user: { $in: ids } }).select('images').lean();
    await upload.removeImages(ls.flatMap((l) => l.images || []));
    await Listing.deleteMany({ user: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
  };
  await wipe();
  const b = await chromium.launch();
  const errs = [];
  const watch = (p) => { p.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/status of (401|400|404)/.test(m.text())) errs.push(m.text().slice(0, 160)); }); p.on('dialog', (d) => { errs.push('DIALOG trình duyệt: ' + d.message()); d.dismiss(); }); };

  // ================= MOBILE (390x844) =================
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const p = await ctx.newPage(); watch(p);
  await p.goto(B + '/user/register');
  await p.fill('#reg-name', 'Người Bán Giao Diện'); await p.fill('#reg-phone', '0913 000 111'); await p.fill('#reg-email', EMAIL);
  await p.fill('#reg-password', 'Matkhau123'); await p.check('#terms');
  await Promise.all([p.waitForURL(B + '/', { waitUntil: 'domcontentloaded' }), p.click('#form-register .btn-submit')]);

  await p.goto(B + '/nguoi-ban');
  ok(await p.locator('.bottom-nav').isVisible() && !(await p.locator('.seller-sidebar').isVisible()), 'Mobile: có thanh điều hướng dưới, ẩn sidebar');
  const fab = await p.locator('.bottom-nav .fab').boundingBox();
  ok(fab && fab.width >= 56 && Math.abs(fab.x + fab.width / 2 - 195) < 6, `Nút tròn "+ Đăng tin" ở giữa (${Math.round(fab.width)}px)`);
  ok((await p.locator('.bottom-nav .tab').count()) === 4, 'Bốn mục: Tổng quan, Tin đăng, Khách hàng, Tài khoản');
  await p.screenshot({ path: shots + '/dashboard-empty-mobile.png', fullPage: true });

  // ---- Đăng tin nhiều bước
  await p.click('.bottom-nav .fab');
  await p.waitForURL(/dang-tin/, { waitUntil: 'domcontentloaded' });
  ok((await p.locator('.progress li').count()) === 5 && (await p.locator('.step.active').count()) === 1, 'Form nhiều bước: thanh tiến trình 5 bước, chỉ hiện 1 bước');
  await p.screenshot({ path: shots + '/post-step1-mobile.png' });
  await p.click('#btn-next');
  ok((await p.textContent('#e-propertyType')).includes('Vui lòng chọn loại nhà đất') && (await p.locator('.step.active').getAttribute('data-step')) === '1', 'Bước 1 thiếu loại nhà đất: báo lỗi và không sang bước 2');
  await p.selectOption('#f-propertyType', 'apartment');
  await p.click('#btn-next');
  ok((await p.locator('.step.active').getAttribute('data-step')) === '2', 'Sang bước 2 (Địa chỉ)');
  ok(await p.locator('#btn-back').isVisible(), 'Có nút Quay lại ở bước 2');
  await p.click('#btn-next');
  ok((await p.textContent('#e-province')).length > 0 && (await p.textContent('#e-district')).length > 0, 'Bước 2 thiếu tỉnh/quận: báo lỗi từng ô');
  await p.selectOption('#f-province', 'ha-noi'); await p.fill('#f-district', 'Cầu Giấy'); await p.fill('#f-ward', 'Phường Dịch Vọng'); await p.fill('#f-street', '12 Trần Duy Hưng');
  await p.click('#btn-back');
  ok((await p.locator('.step.active').getAttribute('data-step')) === '1' && (await p.inputValue('#f-propertyType')) === 'apartment', 'Quay lại bước 1 vẫn giữ dữ liệu đã chọn');
  await p.click('#btn-next'); await p.click('#btn-next');
  ok((await p.locator('.step.active').getAttribute('data-step')) === '3', 'Sang bước 3 (Thông tin chính)');
  await p.click('#btn-next');
  ok((await p.textContent('#e-title')).includes('ít nhất 10') && (await p.textContent('#e-description')).includes('ít nhất 30') && (await p.textContent('#e-area')).includes('Diện tích'), 'Bước 3: báo lỗi tiêu đề, mô tả, diện tích');
  await p.fill('#f-title', 'Bán căn hộ 2 phòng ngủ view thoáng, full nội thất');
  await p.fill('#f-description', 'Căn hộ tầng cao, thoáng mát, gần trường học và chợ, sổ đỏ chính chủ.');
  await p.fill('#f-priceValue', '3,5');
  ok((await p.textContent('#price-preview')).includes('3,5 tỷ'), 'Xem trước giá: "' + (await p.textContent('#price-preview')) + '"');
  await p.selectOption('#f-priceScale', 'million');
  ok((await p.textContent('#price-preview')).includes('3,5 triệu'), 'Đổi đơn vị sang triệu: "' + (await p.textContent('#price-preview')) + '"');
  await p.selectOption('#f-priceScale', 'billion');
  await p.check('input[name=negotiable]');
  ok((await p.locator('#f-priceValue').isDisabled()) && (await p.textContent('#price-preview')).includes('Thỏa thuận'), 'Chọn "Giá thỏa thuận": khóa ô giá');
  await p.uncheck('input[name=negotiable]');
  await p.fill('#f-area', '85'); await p.fill('#f-bedrooms', '2'); await p.fill('#f-bathrooms', '2');
  await p.selectOption('#f-direction', 'Nam');
  await p.screenshot({ path: shots + '/post-step3-mobile.png', fullPage: true });
  await p.click('#btn-next');
  ok((await p.locator('.step.active').getAttribute('data-step')) === '4', 'Sang bước 4 (Hình ảnh)');
  await p.click('#btn-next');
  ok((await p.textContent('#e-images')).includes('ít nhất 1 ảnh'), 'Bước 4 chưa có ảnh: báo lỗi');

  // Tải ảnh thật lên Cloudinary
  await p.setInputFiles('#f-files', [{ name: 'a.png', mimeType: 'image/png', buffer: PNG }, { name: 'b.png', mimeType: 'image/png', buffer: PNG }]);
  await p.waitForFunction(() => document.querySelectorAll('#thumbs .thumb').length === 2, null, { timeout: 40000 });
  ok(true, 'Tải 2 ảnh thật lên Cloudinary, hiện ảnh xem trước');
  ok((await p.textContent('#upload-status')).includes('Đã tải xong'), 'Thông báo tải xong: "' + (await p.textContent('#upload-status')) + '"');
  const firstUrl = await p.locator('#thumbs .thumb').first().getAttribute('data-url');
  const secondUrl = await p.locator('#thumbs .thumb').nth(1).getAttribute('data-url');
  ok(await p.locator('#thumbs .thumb').first().evaluate((e) => e.classList.contains('is-cover')), 'Ảnh đầu tiên là ảnh bìa');
  await p.locator('#thumbs .thumb').nth(1).locator('[data-act=cover]').click();
  ok((await p.locator('#thumbs .thumb').first().getAttribute('data-url')) === secondUrl, 'Đặt ảnh thứ hai làm ảnh bìa: đưa lên đầu');
  await p.locator('#thumbs .thumb').nth(1).locator('[data-act=remove]').click();
  ok((await p.locator('#thumbs .thumb').count()) === 1, 'Xóa ảnh khỏi danh sách');
  await p.setInputFiles('#f-files', [{ name: 'c.png', mimeType: 'image/png', buffer: PNG }]);
  await p.waitForFunction(() => document.querySelectorAll('#thumbs .thumb').length === 2, null, { timeout: 40000 });
  // Giả mạo: file chữ đặt tên .png
  await p.setInputFiles('#f-files', [{ name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('khong phai anh that su dau, chi la chu thuong thoi') }]);
  await p.waitForFunction(() => /không hợp lệ/.test(document.getElementById('upload-status').textContent), null, { timeout: 20000 });
  ok(true, 'File giả mạo bị từ chối với thông báo tiếng Việt');
  ok((await p.locator('#thumbs .thumb').count()) === 2, 'File giả mạo không thêm vào danh sách ảnh');
  await p.screenshot({ path: shots + '/post-step4-mobile.png', fullPage: true });
  await p.click('#btn-next');
  ok((await p.locator('.step.active').getAttribute('data-step')) === '5', 'Sang bước 5 (Liên hệ)');
  ok(await p.locator('#btn-submit').isVisible() && !(await p.locator('#btn-next').isVisible()), 'Bước cuối: hiện nút "Gửi tin", ẩn "Tiếp tục"');
  await p.fill('#f-contactPhone', '0913 000 111');
  ok((await p.locator('#review').textContent()).includes('Bán căn hộ 2 phòng ngủ'), 'Có phần tóm tắt trước khi gửi');
  await p.screenshot({ path: shots + '/post-step5-mobile.png', fullPage: true });
  await Promise.all([p.waitForURL(/tin-dang\?tab=pending/, { timeout: 30000 }), p.evaluate(() => document.getElementById('post-form').requestSubmit())]);
  ok((await p.textContent('.flash.success')).includes('Đăng tin thành công'), 'Gửi tin thành công: thông báo + chuyển tới tab Chờ duyệt');
  ok((await p.locator('.s-row').count()) === 1 && (await p.locator('.s-badge').first().textContent()) === 'Chờ duyệt', 'Danh sách có 1 tin, badge "Chờ duyệt"');
  const created = await Listing.findOne({ user: (await User.findOne({ email: EMAIL }))._id }).lean();
  ok(created.images.length === 2 && created.images[0].includes('/nhaviet/listings/'), 'Tin lưu 2 ảnh Cloudinary');
  await p.screenshot({ path: shots + '/listing-pending-mobile.png', fullPage: true });

  // ---- Bản nháp
  await p.goto(B + '/nguoi-ban/dang-tin');
  await p.selectOption('#f-propertyType', 'house');
  await p.click('#btn-next'); await p.selectOption('#f-province', 'da-nang'); await p.fill('#f-district', 'Hải Châu'); await p.click('#btn-next');
  await p.fill('#f-title', 'Bản nháp thử nhà phố Đà Nẵng tiện kinh doanh');
  await p.waitForTimeout(1200);
  await p.goto(B + '/nguoi-ban/dang-tin');
  ok(await p.locator('#draft-banner').isVisible(), 'Tải lại trang: hiện banner "bản nháp chưa gửi"');
  await p.click('#draft-restore');
  ok((await p.inputValue('#f-title')).includes('Bản nháp thử') && (await p.inputValue('#f-district')) === 'Hải Châu', 'Khôi phục bản nháp: điền lại các ô đã nhập');
  await p.reload(); await p.click('#draft-discard');
  await p.reload();
  ok(!(await p.locator('#draft-banner').isVisible()), 'Bỏ bản nháp: banner không còn hiện');

  // ---- Duyệt tin (công cụ dev) để thử ẩn / xóa
  await Listing.updateOne({ _id: created._id }, { $set: { status: 'active', expiresAt: new Date(Date.now() + 20 * 86400000) } });
  await p.goto(B + '/nguoi-ban/tin-dang');
  ok((await p.locator('.s-badge').first().textContent()) === 'Đang hiển thị', 'Sau khi duyệt: badge "Đang hiển thị"');
  await p.locator('.action-menu summary').first().click();
  ok(await p.locator('.action-menu[open] .menu').isVisible(), 'Bấm ⋯ mở menu thao tác');
  const labels = await p.locator('.action-menu[open] .menu a, .action-menu[open] .menu button').allTextContents();
  ok(['Sửa tin', 'Xem trên trang', 'Ẩn tin', 'Gia hạn 30 ngày', 'Xóa tin'].every((l) => labels.some((x) => x.includes(l))), 'Menu có: ' + labels.map((x) => x.trim()).join(' | '));
  await p.screenshot({ path: shots + '/action-menu-mobile.png' });
  await p.locator('.action-menu[open] button', { hasText: 'Ẩn tin' }).click();
  ok(await p.locator('#confirm-modal').isVisible() && (await p.textContent('#confirm-title')) === 'Ẩn tin này?', 'Bấm Ẩn tin: hiện hộp thoại xác nhận tự làm (không phải confirm() của trình duyệt)');
  ok((await Listing.findById(created._id).lean()).status === 'active', 'Chưa xác nhận: tin chưa bị ẩn');
  await p.screenshot({ path: shots + '/confirm-modal-mobile.png' });
  await p.keyboard.press('Escape');
  ok(!(await p.locator('#confirm-modal').isVisible()), 'Nhấn Esc đóng hộp thoại');
  await p.locator('.action-menu summary').first().click();
  await p.locator('.action-menu[open] button', { hasText: 'Ẩn tin' }).click();
  await p.click('#confirm-modal [data-modal-close].btn');
  ok((await Listing.findById(created._id).lean()).status === 'active', 'Bấm Hủy: tin không bị ẩn');
  await p.locator('.action-menu summary').first().click();
  await p.locator('.action-menu[open] button', { hasText: 'Ẩn tin' }).click();
  await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.click('#confirm-ok')]);
  ok((await p.textContent('.flash.success')).includes('Đã ẩn tin') && (await Listing.findById(created._id).lean()).status === 'hidden', 'Xác nhận: tin chuyển sang "Đã ẩn" + thông báo');
  ok(p.url().includes('/nguoi-ban/tin-dang'), 'Quay về đúng trang danh sách sau thao tác');
  await p.locator('.action-menu summary').first().click();
  await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.locator('.action-menu[open] button', { hasText: 'Hiện tin' }).click()]);
  ok((await Listing.findById(created._id).lean()).status === 'active', 'Hiện tin lại (không cần xác nhận)');
  await p.locator('.action-menu summary').first().click();
  await p.locator('.action-menu[open] button', { hasText: 'Xóa tin' }).click();
  ok((await p.textContent('#confirm-text')).includes('không thể hoàn tác'), 'Xóa tin: hộp thoại cảnh báo không hoàn tác');
  await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.click('#confirm-ok')]);
  ok((await Listing.findById(created._id).lean()).deleted === true && (await p.locator('.s-row').count()) === 0, 'Xóa tin: biến mất khỏi danh sách (xóa mềm)');
  ok(await p.locator('.empty-state').isVisible(), 'Danh sách rỗng hiện empty state có nút đăng tin');

  // ---- Vùng bấm >= 44px & không tràn ngang trên mobile, mọi trang người bán
  const pages = ['/nguoi-ban', '/nguoi-ban/tin-dang', '/nguoi-ban/dang-tin', '/nguoi-ban/khach-hang', '/nguoi-ban/tai-khoan'];
  for (const w of [320, 390, 768]) {
    await p.setViewportSize({ width: w, height: 844 });
    for (const path of pages) {
      await p.goto(B + path);
      const r = await p.evaluate(() => {
        const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const small = [];
        document.querySelectorAll('a, button, summary, select, input:not([type=hidden]):not(.sr-only), textarea').forEach((el) => {
          const cs = getComputedStyle(el); const rc = el.getBoundingClientRect();
          if (cs.display === 'none' || cs.visibility === 'hidden' || rc.width === 0 || el.closest('[hidden]') || el.classList.contains('skip-link') || el.type === 'file') return;
          if (el.matches('a') && el.closest('p, li')) return; // link trong đoạn văn
          if (el.type === 'checkbox' || el.type === 'radio') { if (!el.closest('label')) small.push(el.name); return; } // ô chọn: vùng bấm là cả nhãn
          if (rc.height < 44 && !(rc.width >= 44 && rc.height >= 36)) small.push((el.textContent || el.getAttribute('aria-label') || el.name || el.tagName).trim().slice(0, 18) + ' ' + Math.round(rc.width) + 'x' + Math.round(rc.height));
        });
        return { overflow, small };
      });
      ok(r.overflow <= 0, `@${w} ${path}: không tràn ngang`);
      if (r.small.length) ok(false, `@${w} ${path}: vùng bấm nhỏ: ${r.small.slice(0, 5).join(' | ')}`);
    }
  }

  // ================= DESKTOP (1440x900) =================
  const d = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); watch(d);
  await d.goto(B + '/user/login'); await d.fill('#login-account', EMAIL); await d.fill('#login-password', 'Matkhau123');
  await Promise.all([d.waitForURL(B + '/', { waitUntil: 'domcontentloaded' }), d.click('#form-login .btn-submit')]);
  await d.goto(B + '/nguoi-ban');
  ok((await d.locator('.seller-sidebar').isVisible()) && !(await d.locator('.bottom-nav').isVisible()), 'Desktop: sidebar trái, ẩn thanh điều hướng dưới');
  await d.screenshot({ path: shots + '/dashboard-desktop.png', fullPage: true });
  await d.goto(B + '/nguoi-ban/dang-tin');
  await d.screenshot({ path: shots + '/post-desktop.png', fullPage: true });
  await d.goto(B + '/nguoi-ban/tai-khoan');
  await d.screenshot({ path: shots + '/account-desktop.png', fullPage: true });

  ok(errs.length === 0, 'Không có lỗi JS / CSP / hộp thoại trình duyệt' + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
  await wipe();
  await mongoose.disconnect();
  await b.close();
})().catch(async (e) => { console.error('Lỗi chạy test:', e.message); try { await mongoose.connection.db && mongoose.disconnect(); } catch (x) {} process.exit(1); });
