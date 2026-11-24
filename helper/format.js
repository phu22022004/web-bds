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

// formatPricePerM2(42e9, 320) -> "131,3 tr/m²" · (18e6, 74) -> "243.000 đ/m²"
function formatPricePerM2(price, area) {
  if (!price || !area) return '';
  const per = price / area;
  if (per >= 1e6) return `${trim(per / 1e6)} tr/m²`;
  return `${(Math.round(per / 1000) * 1000).toLocaleString('vi-VN')} đ/m²`;
}

// formatAddress({ district, province }) -> "Thủ Đức, Hồ Chí Minh". parts: các phần muốn hiện, theo thứ tự.
function formatAddress(address = {}, parts = ['district', 'province']) {
  return parts.map((p) => address[p]).filter(Boolean).join(', ');
}

// Địa chỉ đầy đủ: "Đường A, Phường B, Quận C, Tỉnh D"
function formatFullAddress(address = {}) {
  return formatAddress(address, ['street', 'ward', 'district', 'province']);
}

// maskPhone('0912345678') -> "0912 345 ***" (che 3 số cuối, chỉ hiện đủ khi người xem bấm)
function maskPhone(phone = '') {
  const d = String(phone).replace(/\D/g, '');
  if (d.length < 7) return '';
  return `${d.slice(0, 4)} ${d.slice(4, 7)} ${'*'.repeat(d.length - 7)}`;
}

// formatPhone('0912345678') -> "0912 345 678"
function formatPhone(phone = '') {
  const d = String(phone).replace(/\D/g, '');
  return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : d;
}

// formatDate(date) -> "24/11/2026"
function formatDate(date) {
  return date ? new Date(date).toLocaleDateString('vi-VN') : '';
}

// initials('Nguyễn Văn An') -> "NA" (chữ cái đầu của họ và tên)
function initials(name = '') {
  const w = name.trim().split(/\s+/).filter(Boolean);
  if (!w.length) return 'NV';
  return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
}

// imgSrcset(url, [480, 960]) -> "url&w=480 480w, url&w=960 960w" (chỉ cho ảnh Unsplash; ảnh khác trả chuỗi rỗng)
// Mỗi màn hình tải đúng kích thước cần, thay vì luôn tải ảnh lớn nhất.
function imgSrcset(url, widths) {
  if (!url) return '';
  if (url.includes('res.cloudinary.com')) return widths.map((w) => `${imgSized(url, w)} ${w}w`).join(', ');
  if (!url.includes('images.unsplash.com')) return '';
  const base = url.replace(/&h=\d+/, '');
  return widths.map((w) => base.replace(/([?&])w=\d+/, `$1w=${w}`) + ` ${w}w`).join(', ');
}

// imgSized(url, 200) -> URL ảnh có chiều rộng 200px (dùng cho ảnh thu nhỏ). Ảnh khác giữ nguyên.
// Cloudinary: chèn biến đổi f_auto (định dạng nhẹ nhất trình duyệt hỗ trợ), q_auto, w_<rộng> sau "/image/upload/".
function imgSized(url, width) {
  if (!url) return url;
  if (url.includes('res.cloudinary.com')) return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width},c_limit/`);
  if (!url.includes('images.unsplash.com')) return url;
  return url.replace(/&h=\d+/, '').replace(/([?&])w=\d+/, `$1w=${width}`);
}

module.exports = {
  imgSrcset, imgSized,
  formatPrice, formatArea, formatNumber, formatTimeAgo,
  formatPricePerM2, formatAddress, formatFullAddress, maskPhone, formatPhone, formatDate, initials,
};
