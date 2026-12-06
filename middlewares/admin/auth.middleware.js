// Xác thực admin: nạp tài khoản admin từ session, kiểm tra đăng nhập, kiểm tra quyền.
// Admin dùng session key "adminId" (tách riêng khỏi "userId" của người dùng cuối).
const Account = require('../../models/account.model');

// Nạp currentAdmin vào res.locals cho mọi route admin
module.exports.loadAdmin = async (req, res, next) => {
  res.locals.currentAdmin = null;
  if (!req.session || !req.session.adminId) return next();
  const admin = await Account.findOne({
    _id: req.session.adminId,
    status: 'active',
    deleted: { $ne: true },
  })
    .populate('role')
    .lean();
  if (!admin) {
    // Tài khoản bị khóa/xóa sau khi đăng nhập: hủy phiên
    return req.session.regenerate(() => next());
  }
  res.locals.currentAdmin = admin;
  next();
};

// Route chỉ dành cho admin đã đăng nhập
module.exports.requireAdmin = (req, res, next) => {
  if (res.locals.currentAdmin) return next();
  if (req.session && req.session.flash) req.flash('error', 'Vui lòng đăng nhập vào trang quản trị.');
  else req.session.flash = { error: ['Vui lòng đăng nhập vào trang quản trị.'] };
  res.redirect('/admin/dang-nhap');
};

// Trang chỉ dành cho khách (login): đã đăng nhập thì về dashboard
module.exports.guestAdmin = (req, res, next) => {
  if (res.locals.currentAdmin) return res.redirect('/admin');
  next();
};

// Kiểm tra quyền cụ thể. Dùng: router.get('/...', checkPermission('listing_approve'), controller.action)
// Giải thích: admin có role "Biên tập viên" không có quyền 'listing_approve' sẽ bị chặn ở đây.
module.exports.checkPermission = (permission) => (req, res, next) => {
  const admin = res.locals.currentAdmin;
  if (!admin) return res.redirect('/admin/dang-nhap');
  const perms = (admin.role && admin.role.permissions) || [];
  if (perms.includes(permission)) return next();
  if (req.xhr || (req.get('accept') || '').includes('application/json') || req.get('content-type') === 'application/json') {
    return res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này.' });
  }
  res.status(403).render('admin/pages/errors/403', {
    pageTitle: 'Không có quyền | Nhà Việt Admin',
    heading: 'Bạn không có quyền thực hiện thao tác này',
    message: 'Liên hệ quản trị viên cấp cao để được cấp thêm quyền.',
  });
};
