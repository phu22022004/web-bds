// [GET/POST] /admin/dang-nhap  [POST] /admin/dang-xuat
const bcrypt = require('bcrypt');
const Account = require('../../models/account.model');
const { validateLogin } = require('../../validates/admin/index.validate');

// [GET] /admin/dang-nhap
module.exports.loginGet = (req, res) => {
  res.render('admin/pages/auth/login', { pageTitle: 'Đăng nhập quản trị | Nhà Việt' });
};

// [POST] /admin/dang-nhap
module.exports.loginPost = async (req, res) => {
  const { errors, values } = validateLogin(req.body);
  if (Object.keys(errors).length) {
    return res.render('admin/pages/auth/login', {
      pageTitle: 'Đăng nhập quản trị | Nhà Việt',
      errors,
      formValues: values,
    });
  }
  const acc = await Account.findOne({ email: values.email, deleted: { $ne: true } }).populate('role').lean();
  // Chống anti-enumeration: thông báo chung dù email không tồn tại hay mật khẩu sai
  const match = acc && (await bcrypt.compare(values.password, acc.passwordHash));
  if (!acc || !match) {
    return res.render('admin/pages/auth/login', {
      pageTitle: 'Đăng nhập quản trị | Nhà Việt',
      errors: { general: 'Email hoặc mật khẩu không đúng.' },
      formValues: values,
    });
  }
  if (acc.status === 'blocked') {
    return res.render('admin/pages/auth/login', {
      pageTitle: 'Đăng nhập quản trị | Nhà Việt',
      errors: { general: 'Tài khoản này đã bị khóa. Liên hệ quản trị viên cấp cao.' },
      formValues: values,
    });
  }
  // Regenerate session để chống session fixation
  req.session.regenerate((err) => {
    req.session.adminId = acc._id.toString();
    // Cập nhật thời gian đăng nhập cuối (không await để không làm chậm redirect)
    Account.findByIdAndUpdate(acc._id, { lastLoginAt: new Date() }).catch(() => {});
    res.redirect('/admin');
  });
};

// [POST] /admin/dang-xuat
module.exports.logout = (req, res) => {
  req.session.adminId = null;
  req.flash('success', 'Đã đăng xuất.');
  res.redirect('/admin/dang-nhap');
};
