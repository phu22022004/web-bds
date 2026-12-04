// Gắn dữ liệu dùng chung cho mọi view phía client (menu, đường dẫn hiện tại).
const navItems = [
  { href: '/nha-dat-ban', label: 'Nhà đất bán' },
  { href: '/nha-dat-cho-thue', label: 'Nhà đất cho thuê' },
  { href: '/du-an', label: 'Dự án' },
  { href: '/tin-tuc', label: 'Tin tức' },
  // Chưa có trang: hiển thị kèm "Sắp ra mắt" thay vì link chết href="#"
  { label: 'Wiki BĐS', soon: true },
];

module.exports = (req, res, next) => {
  res.locals.navItems = navItems;
  res.locals.currentPath = req.path;
  // Thông báo 1 lần (thành công / lỗi) đặt bằng req.flash() ở request trước, hiện rồi tự mất
  // Chỉ gọi req.flash() khi session đã có dữ liệu flash: gọi khi chưa có sẽ tạo session mới cho MỌI khách truy cập (rác trong DB)
  const hasFlash = req.session && req.session.flash && Object.keys(req.session.flash).length > 0;
  res.locals.flash = hasFlash ? { success: req.flash('success'), error: req.flash('error') } : { success: [], error: [] };
  next();
};
