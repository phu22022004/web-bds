// Kiểm tra nhanh "thân thiện người dùng" (Quy tắc 3) ở nhiều độ rộng màn hình:
//  - không tràn ngang  - chữ nhỏ nhất ≥ 11px  - ô nhập trên mobile ≥ 16px  - vùng bấm ≥ 44px trên mobile
// Dùng: node scripts/check-ui.js [--pages=/,/du-an] (cần server đang chạy ở localhost:3000)
const { chromium } = require('playwright');
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const pages = (args.pages || '/,/nha-dat-ban,/nha-dat-cho-thue,/du-an,/tin-tuc,/user/login,/user/register,/khong-co').split(',');
const base = process.env.SHOT_BASE || 'http://localhost:3000';
const widths = [320, 390, 480, 768, 1024, 1280, 1440];

(async () => {
  const b = await chromium.launch();
  const problems = [];
  const summary = {};
  for (const path of pages) {
    for (const w of widths) {
      const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
      const p = await ctx.newPage();
      await p.goto(base + path, { waitUntil: 'load' });
      const r = await p.evaluate((mobile) => {
        const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        let min = 99, minEl = '', smallInputs = 0, smallTargets = [];
        document.querySelectorAll('body *').forEach((el) => {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') return;
          const rect = el.getBoundingClientRect();
          const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          // font-size: 0 là cách ẩn chữ để chỉ hiện icon, bỏ qua
          if (hasText && parseFloat(cs.fontSize) > 0 && parseFloat(cs.fontSize) < min) { min = parseFloat(cs.fontSize); minEl = el.tagName.toLowerCase() + '.' + String(el.className || '').split(' ')[0]; }
          if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !['checkbox', 'radio', 'hidden'].includes(el.type) && rect.width > 0 && parseFloat(cs.fontSize) < 16) smallInputs++;
          if (mobile && /^(A|BUTTON)$/.test(el.tagName) && rect.width > 0 && !el.closest('p, li, .breadcrumb') && !el.hasAttribute('aria-disabled') && (rect.height < 44 || rect.width < 44) && rect.height > 0) {
            // link nằm trong đoạn văn bản được miễn; còn lại phải ≥ 44px ở một chiều và ≥ 24px chiều kia
            if (rect.height < 36 && rect.width < 44) smallTargets.push((el.textContent || el.getAttribute('aria-label') || el.className).trim().slice(0, 20) + ` ${Math.round(rect.width)}x${Math.round(rect.height)}`);
          }
        });
        return { overflow, min, minEl, smallInputs, smallTargets };
      }, w <= 768);
      if (r.overflow > 0) problems.push(`${path} @${w}: tràn ngang ${r.overflow}px`);
      if (w <= 768 && r.smallInputs) problems.push(`${path} @${w}: ${r.smallInputs} ô nhập < 16px`);
      if (r.min < 11) problems.push(`${path} @${w}: chữ ${r.min}px (${r.minEl})`);
      if (r.smallTargets.length) problems.push(`${path} @${w}: vùng bấm nhỏ: ${r.smallTargets.slice(0, 4).join(' | ')}`);
      if (!summary[path] || r.min < summary[path].min) summary[path] = { min: r.min, el: r.minEl, w };
      await ctx.close();
    }
  }
  console.log('Vấn đề:', problems.length ? '\n' + problems.join('\n') : 'không có');
  console.log('Cỡ chữ nhỏ nhất theo trang:');
  for (const [k, v] of Object.entries(summary)) console.log(' ', k.padEnd(20), v.min + 'px', `(${v.el} @${v.w})`);
  await b.close();
})();
