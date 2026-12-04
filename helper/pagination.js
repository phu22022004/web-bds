// Phân trang + dựng lại URL giữ nguyên bộ lọc (trạng thái lưu trên URL: ?province=...&page=2).

// paginate({ page, limit, total }) -> { page, pages, limit, skip, total, hasPrev, hasNext, items }
// items: danh sách số trang để vẽ, có "…" ở giữa. Ví dụ [1, '…', 4, 5, 6, '…', 12]
function paginate({ page, limit, total }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(Math.max(parseInt(page, 10) || 1, 1), pages);
  const set = new Set([1, pages, current - 1, current, current + 1]);
  const nums = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const items = [];
  nums.forEach((n, i) => {
    // Khoảng trống đúng 1 trang thì hiện luôn số đó, từ 2 trang trở lên mới dùng dấu …
    if (i > 0 && n - nums[i - 1] === 2) items.push(n - 1);
    else if (i > 0 && n - nums[i - 1] > 2) items.push('…');
    items.push(n);
  });
  return {
    page: current, pages, limit, total,
    skip: (current - 1) * limit,
    hasPrev: current > 1, hasNext: current < pages, items,
  };
}

// buildUrl('/nha-dat-ban', { province: 'ha-noi', page: 3 }, { page: 4 }) -> '/nha-dat-ban?province=ha-noi&page=4'
// Giá trị override = null/'' thì bỏ khỏi URL.
function buildUrl(basePath, params = {}, override = {}) {
  const merged = { ...params, ...override };
  const qs = new URLSearchParams();
  Object.entries(merged).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && !(k === 'page' && Number(v) === 1)) qs.set(k, v);
  });
  const s = qs.toString();
  return s ? `${basePath}?${s}` : basePath;
}

module.exports = { paginate, buildUrl };
