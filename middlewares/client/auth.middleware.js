// Nạp người dùng đang đăng nhập và bảo vệ route cần đăng nhập.
const userService = require('../../services/user.service');

// Gắn res.locals.currentUser và res.locals.savedIds cho mọi view (header hiện tên, card hiện trái tim đã lưu)
module.exports.loadUser = async (req, res, next) => {
  res.locals.currentUser = null;
  res.locals.savedIds = new Set();
  if (!req.session || !req.session.userId) return next();
  const user = await userService.findPublicById(req.session.userId);
  if (!user) {
    // tài khoản đã bị xóa / khóa: bỏ phiên cũ. Dùng regenerate (cấp session trống mới), không dùng destroy,
    // vì các bước sau (req.flash...) vẫn cần req.session tồn tại.
    return req.session.regenerate(() => next());
  }
  res.locals.currentUser = user;
  res.locals.savedIds = new Set(user.savedIds);
  next();
};

// Route cần đăng nhập. Trang thường: chuyển tới /user/login?next=... ; API JSON: trả 401 (trình duyệt tự thêm ?next= là trang đang xem).
module.exports.requireAuth = (req, res, next) => {
  if (res.locals.currentUser) return next();
  const wantsJson = req.get('accept') && req.get('accept').includes('application/json');
  if (wantsJson) return res.status(401).json({ message: 'Bạn cần đăng nhập để thực hiện thao tác này.', redirect: '/user/login' });
  req.flash('error', 'Vui lòng đăng nhập để tiếp tục.');
  res.redirect(`/user/login?next=${encodeURIComponent(req.originalUrl)}`);
};

// Trang chỉ dành cho khách (đăng nhập, đăng ký): đã đăng nhập thì về trang chủ
module.exports.guestOnly = (req, res, next) => (res.locals.currentUser ? res.redirect('/') : next());
