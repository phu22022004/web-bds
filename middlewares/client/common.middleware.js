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
  next();
};
