/**
 * Test tự động cho GĐ5 — Admin panel
 * Chạy: node scripts/test-admin.js
 *
 * Yêu cầu:
 * - Server đang chạy trên PORT (mặc định 3000)
 * - Đã chạy node scripts/create-admin.js (có ít nhất 1 account)
 * - Database có dữ liệu seed (listings, projects, news)
 */
require('dotenv').config();
const http = require('http');
const https = require('https');

const BASE = `http://localhost:${process.env.PORT || 3000}`;
let passed = 0;
let failed = 0;
const cookies = {};

/* ---- HTTP helpers ---- */
function request(opts, body, freshCookies) {
  return new Promise((resolve, reject) => {
    const url = new URL(opts.path, BASE);
    const lib = url.protocol === 'https:' ? https : http;
    const reqOpts = {
      hostname: url.hostname,
      port:     url.port || (url.protocol === 'https:' ? 443 : 80),
      path:     url.pathname + url.search,
      method:   opts.method || 'GET',
      headers: Object.assign({
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: freshCookies ? '' : buildCookies(),
      }, opts.headers),
    };
    const req = lib.request(reqOpts, (res) => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => {
        if (!freshCookies) storeCookies(res.headers['set-cookie'] || []);
        resolve({ status: res.statusCode, headers: res.headers, body: data });
      });
    });
    req.on('error', reject);
    if (body) req.write(typeof body === 'string' ? body : new URLSearchParams(body).toString());
    req.end();
  });
}

function buildCookies() {
  return Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ');
}

function storeCookies(setCookieArr) {
  setCookieArr.forEach(c => {
    const [pair] = c.split(';');
    const [k, v] = pair.split('=');
    if (k && v !== undefined) cookies[k.trim()] = v.trim();
  });
}

function getCsrfFromHtml(html) {
  const m = html.match(/name="_csrf"\s+(?:content|value)="([^"]+)"/);
  if (!m) {
    const m2 = html.match(/meta[^>]+name="csrf-token"[^>]+content="([^"]+)"/);
    return m2 ? m2[1] : '';
  }
  return m[1];
}

/* ---- Test runner ---- */
function ok(name) { console.log('\x1b[32m✓\x1b[0m', name); passed++; }
function fail(name, detail) { console.log('\x1b[31m✗\x1b[0m', name, detail ? `(${detail})` : ''); failed++; }

function assert(name, condition, detail) {
  condition ? ok(name) : fail(name, detail);
}

/* ============================================================
   TEST CASES
   ============================================================ */
async function run() {
  console.log('\n=== Test GĐ5 Admin ===\n');

  /* -- 1. Login page -- */
  let res = await request({ path: '/admin/dang-nhap' });
  assert('1. GET /admin/dang-nhap → 200', res.status === 200, `status=${res.status}`);
  assert('2. Login form có trường email', res.body.includes('name="email"'));
  assert('3. Login form có CSRF', res.body.includes('_csrf') || res.body.includes('csrf-token'));

  /* -- 2. Login với sai thông tin -- */
  let csrf = getCsrfFromHtml(res.body);
  res = await request({ method: 'POST', path: '/admin/dang-nhap' }, { email: 'wrong@test.com', password: 'wrongpass', _csrf: csrf });
  const afterWrongLogin = res.headers.location || '';
  assert('4. Sai thông tin → không redirect về /admin', !afterWrongLogin.startsWith('/admin') || afterWrongLogin.includes('dang-nhap'), `location=${afterWrongLogin}`);

  /* -- 3. Login đúng -- */
  // Lấy CSRF mới (sau request sai có thể session mới)
  res = await request({ path: '/admin/dang-nhap' });
  csrf = getCsrfFromHtml(res.body);

  // Dùng email từ env, nếu không có thì dùng mặc định
  const adminEmail    = process.env.ADMIN_TEST_EMAIL    || 'admin@test.com';
  const adminPassword = process.env.ADMIN_TEST_PASSWORD || 'admin123456';

  res = await request({ method: 'POST', path: '/admin/dang-nhap' }, { email: adminEmail, password: adminPassword, _csrf: csrf });
  const loginLocation = res.headers.location || '';
  assert('5. Đăng nhập đúng → redirect về /admin', loginLocation === '/admin' || loginLocation.startsWith('/admin'), `location=${loginLocation}`);

  if (!loginLocation.startsWith('/admin') || loginLocation.includes('dang-nhap')) {
    console.log('\n⚠ Không đăng nhập được. Kiểm tra ADMIN_TEST_EMAIL và ADMIN_TEST_PASSWORD trong .env');
    console.log('Chạy: node scripts/create-admin.js để tạo tài khoản\n');
    summary(); return;
  }

  /* -- 4. Dashboard -- */
  res = await request({ path: '/admin' });
  if (res.status === 302) res = await request({ path: res.headers.location || '/admin' });
  assert('6. Dashboard → 200', res.status === 200, `status=${res.status}`);
  assert('7. Dashboard có thống kê tin', res.body.includes('chờ duyệt') || res.body.includes('admin-stat'));

  /* -- 5. Listing list -- */
  res = await request({ path: '/admin/tin-dang' });
  assert('8. GET /admin/tin-dang → 200', res.status === 200, `status=${res.status}`);
  assert('9. Listing list có bảng', res.body.includes('admin-table') || res.body.includes('table'));

  /* -- 6. Listing list search -- */
  res = await request({ path: '/admin/tin-dang?q=ban' });
  assert('10. Listing search → 200', res.status === 200, `status=${res.status}`);

  /* -- 7. Listing tab pending -- */
  res = await request({ path: '/admin/tin-dang?tab=pending' });
  assert('11. Listing tab pending → 200', res.status === 200);

  /* -- 8. Project list -- */
  res = await request({ path: '/admin/du-an' });
  assert('12. GET /admin/du-an → 200', res.status === 200, `status=${res.status}`);

  /* -- 9. Project create form -- */
  res = await request({ path: '/admin/du-an/them' });
  assert('13. GET /admin/du-an/them → 200', res.status === 200);
  assert('14. Project form có trường tên', res.body.includes('name="name"'));

  /* -- 10. News list -- */
  res = await request({ path: '/admin/tin-tuc' });
  assert('15. GET /admin/tin-tuc → 200', res.status === 200, `status=${res.status}`);

  /* -- 11. News create form -- */
  res = await request({ path: '/admin/tin-tuc/them' });
  assert('16. GET /admin/tin-tuc/them → 200', res.status === 200);
  assert('17. News form có TinyMCE', res.body.includes('tinymce') || res.body.includes('content'));

  /* -- 12. User list -- */
  res = await request({ path: '/admin/nguoi-dung' });
  assert('18. GET /admin/nguoi-dung → 200', res.status === 200, `status=${res.status}`);

  /* -- 13. Account list -- */
  res = await request({ path: '/admin/tai-khoan' });
  assert('19. GET /admin/tai-khoan → 200', res.status === 200, `status=${res.status}`);

  /* -- 14. Account create form -- */
  res = await request({ path: '/admin/tai-khoan/them' });
  assert('20. GET /admin/tai-khoan/them → 200', res.status === 200);
  assert('21. Account form có trường email', res.body.includes('name="email"'));

  /* -- 15. Role list -- */
  res = await request({ path: '/admin/vai-tro' });
  assert('22. GET /admin/vai-tro → 200', res.status === 200, `status=${res.status}`);
  assert('23. Role list có "Super Admin"', res.body.includes('Super Admin'));

  /* -- 16. Role create form -- */
  res = await request({ path: '/admin/vai-tro/them' });
  assert('24. GET /admin/vai-tro/them → 200', res.status === 200);
  assert('25. Role form có checkbox quyền', res.body.includes('type="checkbox"'));

  /* -- 17. TinyMCE static files -- */
  res = await request({ path: '/tinymce/tinymce.min.js' });
  assert('26. TinyMCE JS có thể truy cập', res.status === 200, `status=${res.status}`);

  /* -- 18. Unauthenticated access redirect -- */
  // Thử truy cập với session mới (không có cookie) → phải redirect
  res = await request({ path: '/admin/tin-dang' }, null, true); // fresh cookies
  assert('27. Truy cập không auth → redirect về đăng nhập', res.status === 302, `status=${res.status}`);

  /* -- 19. CSRF protection -- */
  res = await request({ method: 'POST', path: '/admin/dang-xuat' }, { _csrf: 'invalid-token' });
  assert('28. POST thiếu CSRF → 403 hoặc redirect', res.status === 403 || res.status === 302, `status=${res.status}`);

  /* -- 20. Logout -- */
  res = await request({ path: '/admin' });
  csrf = getCsrfFromHtml(res.body);
  res = await request({ method: 'POST', path: '/admin/dang-xuat' }, { _csrf: csrf });
  assert('29. Đăng xuất → redirect', res.status === 302, `status=${res.status}`);

  res = await request({ path: '/admin' });
  assert('30. Sau đăng xuất, truy cập /admin → redirect về đăng nhập', res.status === 302 || (res.headers.location || '').includes('dang-nhap'), `status=${res.status} loc=${res.headers.location}`);

  summary();
}

function summary() {
  const total = passed + failed;
  console.log(`\n=== Kết quả: ${passed}/${total} đạt ===`);
  if (failed > 0) {
    console.log(`${failed} test thất bại — xem chi tiết ở trên.`);
    process.exit(1);
  } else {
    console.log('Tất cả test đạt!\n');
  }
}

run().catch(err => {
  console.error('Lỗi chạy test:', err.message);
  process.exit(1);
});
