// Chụp screenshot full page (desktop 1440x900 + mobile 390x844) — Quy tắc 1 trong CLAUDE.md
// Dùng:  npm run shot -- --page=home --tag=gd1-after
//        npm run shot -- --page=home --tag=baseline   (chụp HTML gốc bằng static server mini, rồi lưu vào baseline/)
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => { const t = a.replace(/^--/, ''); const i = t.indexOf('='); return [t.slice(0, i), t.slice(i + 1)]; }) // tách ở dấu = đầu tiên (giá trị có thể chứa dấu =)
);
const page = args.page || 'home';
const tag = args.tag || 'gd1-after';
const root = path.join(__dirname, '..');

// Đường dẫn của từng trang: bản Pug (route) và bản HTML gốc (baseline)
const ROUTES = {
  home: { pug: '/', html: '/html/homepage.html' },
  login: { pug: '/user/login', html: '/html/login.html' },
  sale: { pug: '/nha-dat-ban', html: '/html/page2.html' },
  rent: { pug: '/nha-dat-cho-thue', html: '/html/page3.html' },
  project: { pug: '/du-an', html: '/html/page4.html' },
  news: { pug: '/tin-tuc', html: '/html/page5.html' },
  // Admin pages (trang công khai, không cần đăng nhập để chụp layout)
  'admin-login': { pug: '/admin/dang-nhap' },
};
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

// Static server mini để phục vụ HTML gốc (css/, html/, favicon.svg)
function startStatic() {
  const types = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.js': 'text/javascript' };
  const server = http.createServer((req, res) => {
    const staticRoot = path.join(root, '_to_delete'); // HTML gốc đã chuyển vào _to_delete/
    const file = path.join(staticRoot, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(staticRoot) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); return res.end('404');
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(0, () => r(server)));
}

(async () => {
  // --path=/duong-dan cho phép chụp trang bất kỳ (ví dụ trang chi tiết); --page chỉ là tên file ảnh
  const route = args.path ? { pug: args.path } : ROUTES[page];
  if (!route) throw new Error('Trang không hợp lệ: ' + page);
  const isBaseline = tag === 'baseline';
  let server, base, urlPath;
  if (isBaseline) {
    server = await startStatic();
    base = `http://localhost:${server.address().port}`;
    urlPath = route.html;
  } else {
    base = process.env.SHOT_BASE || 'http://localhost:3000';
    urlPath = route.pug;
  }
  const [stage, label] = isBaseline ? ['baseline', null] : tag.split('-');
  const outDir = path.join(root, 'docs', 'screenshots', stage);
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  for (const [name, viewport] of Object.entries(VIEWPORTS)) {
    // reducedMotion: tắt animation để ảnh không bị bắt giữa chừng (Quy tắc 2)
    const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(base + urlPath, { waitUntil: 'networkidle' });
    // Cuộn hết trang để ảnh lazy-load được tải
    await p.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 80));
      }
      window.scrollTo(0, 0);
    });
    await p.waitForLoadState('networkidle');
    const file = path.join(outDir, `${page}-${name}${label ? '-' + label : ''}.png`);
    await p.screenshot({ path: file, fullPage: true });
    console.log('Đã lưu', path.relative(root, file));
    await ctx.close();
  }
  await browser.close();
  if (server) server.close();
})();
