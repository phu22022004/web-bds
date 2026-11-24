// Tài khoản của người bán: xem và sửa thông tin, đổi mật khẩu
const userService = require('../../services/user.service');
const validate = require('../../validates/client/user.validate');
const system = require('../../config/system');

const render = async (res, { profileErrors = {}, passwordErrors = {}, profileValues = null, status = 200 } = {}) => {
  const profile = await userService.getProfile(res.locals.currentUser.id);
  res.status(status).render('seller/pages/account/index', {
    pageTitle: 'Tài khoản | Kênh người bán', active: 'account', title: 'Tài khoản',
    profile, profileValues: profileValues || { fullName: profile.fullName, phone: profile.phone }, profileErrors, passwordErrors,
  });
};

// [GET] /nguoi-ban/tai-khoan
module.exports.index = (req, res) => render(res);

// [PATCH] /nguoi-ban/tai-khoan
module.exports.profilePatch = async (req, res) => {
  const { values, errors } = validate.profile(req.body);
  if (Object.keys(errors).length) return render(res, { profileErrors: errors, profileValues: values, status: 400 });
  const r = await userService.updateProfile(res.locals.currentUser.id, values);
  if (r.errors) return render(res, { profileErrors: r.errors, profileValues: values, status: 409 });
  req.flash('success', 'Đã cập nhật thông tin tài khoản.');
  res.redirect(`${system.prefixSeller}/tai-khoan`);
};

// [PATCH] /nguoi-ban/tai-khoan/mat-khau
module.exports.passwordPatch = async (req, res) => {
  const { errors, current, next } = validate.changePassword(req.body);
  if (Object.keys(errors).length) return render(res, { passwordErrors: errors, status: 400 });
  const r = await userService.changePassword(res.locals.currentUser.id, current, next, req.sessionID);
  if (r.errors) return render(res, { passwordErrors: r.errors, status: 400 });
  req.flash('success', 'Đổi mật khẩu thành công. Các thiết bị khác đã bị đăng xuất.');
  res.redirect(`${system.prefixSeller}/tai-khoan`);
};
