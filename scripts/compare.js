// So sánh ảnh baseline (HTML gốc) với ảnh mới bằng pixelmatch (Quy tắc 1).
// Dùng: node scripts/compare.js --page=home --stage=gd1 --label=after
// Ảnh khác kích thước (trang cao hơn/thấp hơn) được đệm nền trắng cho bằng nhau, rồi báo riêng chênh lệch chiều cao.
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch').default || require('pixelmatch');

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const page = args.page || 'home';
const stage = args.stage || 'gd1';
const label = args.label || 'after';
const dir = path.join(__dirname, '..', 'docs', 'screenshots');
// --from=<stage>:<label> để so với ảnh khác thay vì baseline (ví dụ --from=gd1b:before)
const [fromStage, fromLabel] = args.from ? args.from.split(':') : ['baseline', null];
const fromFile = (page, vp) => path.join(dir, fromStage, fromLabel ? `${page}-${vp}-${fromLabel}.png` : `${page}-${vp}.png`);

function pad(png, w, h) {
  const out = new PNG({ width: w, height: h });
  out.data.fill(255);
  PNG.bitblt(png, out, 0, 0, png.width, png.height, 0, 0);
  return out;
}

for (const vp of ['desktop', 'mobile']) {
  const a = PNG.sync.read(fs.readFileSync(fromFile(page, vp)));
  const b = PNG.sync.read(fs.readFileSync(path.join(dir, stage, `${page}-${vp}-${label}.png`)));
  const w = Math.max(a.width, b.width);
  const h = Math.max(a.height, b.height);
  const diff = new PNG({ width: w, height: h });
  const n = pixelmatch(pad(a, w, h).data, pad(b, w, h).data, diff.data, w, h, { threshold: 0.1 });
  fs.mkdirSync(path.join(dir, stage, 'diff'), { recursive: true });
  fs.writeFileSync(path.join(dir, stage, 'diff', `${page}-${vp}-diff.png`), PNG.sync.write(diff));
  console.log(`${page} ${vp}: gốc ${a.width}x${a.height} | mới ${b.width}x${b.height} | khác ${((n / (w * h)) * 100).toFixed(2)}% pixel`);
}
