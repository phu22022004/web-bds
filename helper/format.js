// Helper định dạng theo cách người Việt quen đọc (Quy tắc 3 trong CLAUDE.md).

// Làm tròn 1 chữ số thập phân, dấu phẩy thay dấu chấm, bỏ ",0": 3.5 -> "3,5", 4.0 -> "4"
function trim(n) {
  return (Math.round(n * 10) / 10).toString().replace('.', ',');
}

// formatPrice(3500000000) -> "3,5 tỷ" · (850000000) -> "850 triệu"
// formatPrice(15000000, 'per_month') -> "15 triệu/tháng" · (null) -> "Thỏa thuận"
function formatPrice(value, unit = 'total') {
  if (!value || unit === 'negotiable') return 'Thỏa thuận';
  let text;
  if (value >= 1e9) text = `${trim(value / 1e9)} tỷ`;
  else if (value >= 1e6) text = `${trim(value / 1e6)} triệu`;
  else text = `${value.toLocaleString('vi-VN')} đ`;
  if (unit === 'per_month') text += '/tháng';
  if (unit === 'per_m2') text += '/m²';
  return text;
}

// formatArea(85) -> "85 m²"
function formatArea(value) {
  if (!value) return '';
  return `${value.toLocaleString('vi-VN')} m²`;
}

// formatNumber(12480) -> "12.480"
function formatNumber(value) {
  return Number(value || 0).toLocaleString('vi-VN');
}

// formatTimeAgo(date) -> "Vừa xong" | "5 phút trước" | "2 giờ trước" | "Hôm qua" | "3 ngày trước" | "12/11/2026"
function formatTimeAgo(date, now = new Date()) {
  const d = new Date(date);
  const minutes = Math.floor((now - d) / 60000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const days = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  if (days === 0) return `${Math.floor(minutes / 60)} giờ trước`;
  if (days === 1) return 'Hôm qua';
  if (days < 7) return `${days} ngày trước`;
  return d.toLocaleDateString('vi-VN');
}

module.exports = { formatPrice, formatArea, formatNumber, formatTimeAgo };
