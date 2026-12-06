// Controller tài khoản. Controller mỏng: đọc request, kiểm tra (validates/), gọi service, render hoặc redirect.
const userService = require('../../services/user.service');
const validate = require('../../validates/client/user.validate');

const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000; // "Ghi nhớ đăng nhập": 30 ngày

// Render trang đăng nhập/đăng ký (cùng một giao diện 2 tab). Giữ lại dữ liệu đã nhập khi có lỗi (Quy tắc 3).
function renderAuth(res, tab, { values = {}, errors = {}, formError = '', next = '' } = {}, status = 200) {
  const titles = { login: 'Đăng nhập | Nhà Việt', register: 'Đăng ký | Nhà Việt' };
  res.status(status).render(`client/pages/user/${tab}`, {
    pageTitle: titles[tab],
    metaDescription: 'Tài khoản Nhà Việt - Nền tảng tìm kiếm và đăng tin bất động sản toàn quốc.',
    activeTab: tab,
    forms: { [tab]: { values, errors, formError }, [tab === 'login' ? 'register' : 'login']: { values: {}, errors: {}, formError: '' } },
    next,
  });
}

// Tạo phiên đăng nhập mới. regenerate = cấp mã session mới (chống tấn công "session fixation")
function startSession(req, user, remember) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = user.id;
      if (remember) req.session.cookie.maxAge = REMEMBER_MS;
      resolve();
    });
  });
}

// [GET] /user/login
module.exports.login = (req, res) => renderAuth(res, 'login', { next: validate.safeNext(req.query.next) });

// [POST] /user/login
module.exports.loginPost = async (req, res) => {
  const next = validate.safeNext(req.body.next);
  const { values, errors, key, isEmail, password } = validate.login(req.body);
  if (Object.keys(errors).length) return renderAuth(res, 'login', { values, errors, next }, 400);

  const result = await userService.authenticate(key, isEmail, password);
  if (result.error) return renderAuth(res, 'login', { values, formError: result.error, next }, 401);

  await startSession(req, result.user, values.remember);
  req.flash('success', `Đăng nhập thành công. Chào mừng ${result.user.fullName} quay lại Nhà Việt!`);
  res.redirect(next || '/');
};

// [GET] /user/register
module.exports.register = (req, res) => renderAuth(res, 'register', { next: validate.safeNext(req.query.next) });

// [POST] /user/register
module.exports.registerPost = async (req, res) => {
  const next = validate.safeNext(req.body.next);
  const { values, errors, password } = validate.register(req.body);
  if (Object.keys(errors).length) return renderAuth(res, 'register', { values, errors, next }, 400);

  const result = await userService.register(values, password);
  if (result.errors) return renderAuth(res, 'register', { values, errors: result.errors, next }, 409);

  await startSession(req, result.user, false);
  req.flash('success', `Tạo tài khoản thành công. Chào mừng ${result.user.fullName} đến với Nhà Việt!`);
  res.redirect(next || '/');
};

// [POST] /user/logout
module.exports.logout = (req, res) => {
  req.session.regenerate(() => {
    // regenerate đã hủy session cũ và cấp mã mới (trống), nên không cần xóa cookie
    req.flash('success', 'Bạn đã đăng xuất.');
    res.redirect('/');
  });
};

// [GET] /user/forgot-password
module.exports.forgot = (req, res) =>
  res.render('client/pages/user/forgot-password', { pageTitle: 'Quên mật khẩu | Nhà Việt', values: {}, errors: {} });

// [POST] /user/forgot-password
module.exports.forgotPost = async (req, res) => {
  const { values, errors } = validate.forgot(req.body);
  if (Object.keys(errors).length) {
    return res.status(400).render('client/pages/user/forgot-password', { pageTitle: 'Quên mật khẩu | Nhà Việt', values, errors });
  }
  await userService.requestOtp(values.email); // luôn trả lời giống nhau, không tiết lộ email có tồn tại hay không
  req.flash('success', 'Nếu email này đã đăng ký, mã OTP gồm 6 chữ số đã được gửi tới hộp thư của bạn. Mã có hiệu lực 10 phút.');
  res.redirect(`/user/reset-password?email=${encodeURIComponent(values.email)}`);
};

// [GET] /user/reset-password?email=
module.exports.reset = (req, res) => {
  const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase().slice(0, 120) : '';
  res.render('client/pages/user/reset-password', { pageTitle: 'Đặt lại mật khẩu | Nhà Việt', values: { email }, errors: {} });
};

// [POST] /user/reset-password
module.exports.resetPost = async (req, res) => {
  const { values, errors, password } = validate.reset(req.body);
  const render = (errs, status) =>
    res.status(status).render('client/pages/user/reset-password', { pageTitle: 'Đặt lại mật khẩu | Nhà Việt', values, errors: errs });
  if (Object.keys(errors).length) return render(errors, 400);

  const result = await userService.resetPassword(values.email, values.otp, password);
  if (result.error) return render({ [result.field || 'otp']: result.error }, 400);

  req.flash('success', 'Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.');
  res.redirect('/user/login');
};

// [GET] /user/profile
module.exports.profile = async (req, res) => {
  const data = await userService.getProfile(res.locals.currentUser.id);
  res.render('client/pages/user/profile', { pageTitle: 'Thông tin tài khoản | Nhà Việt', profile: data, errors: {}, pwErrors: {} });
};

// [POST] /user/profile  — cập nhật họ tên + SĐT
module.exports.profilePost = async (req, res) => {
  const { values, errors } = validate.profile(req.body);
  const data = await userService.getProfile(res.locals.currentUser.id);
  if (Object.keys(errors).length) {
    return res.status(400).render('client/pages/user/profile', { pageTitle: 'Thông tin tài khoản | Nhà Việt', profile: { ...data, ...values }, errors, pwErrors: {} });
  }
  const result = await userService.updateProfile(res.locals.currentUser.id, values);
  if (result.errors) {
    return res.status(409).render('client/pages/user/profile', { pageTitle: 'Thông tin tài khoản | Nhà Việt', profile: { ...data, ...values }, errors: result.errors, pwErrors: {} });
  }
  req.flash('success', 'Cập nhật thông tin thành công.');
  res.redirect('/user/profile');
};

// [POST] /user/profile/doi-mat-khau
module.exports.changePasswordPost = async (req, res) => {
  const { errors, current, next } = validate.changePassword(req.body);
  const data = await userService.getProfile(res.locals.currentUser.id);
  if (Object.keys(errors).length) {
    return res.status(400).render('client/pages/user/profile', { pageTitle: 'Thông tin tài khoản | Nhà Việt', profile: data, errors: {}, pwErrors: errors });
  }
  const result = await userService.changePassword(res.locals.currentUser.id, current, next, req.sessionID);
  if (result.errors) {
    return res.status(400).render('client/pages/user/profile', { pageTitle: 'Thông tin tài khoản | Nhà Việt', profile: data, errors: {}, pwErrors: result.errors });
  }
  req.flash('success', 'Đổi mật khẩu thành công.');
  res.redirect('/user/profile');
};

// [GET] /user/saved
module.exports.saved = async (req, res) => {
  const listings = await userService.getSavedListings(res.locals.currentUser.id);
  res.render('client/pages/user/saved', { pageTitle: 'Tin đã lưu | Nhà Việt', listings });
};

// [POST] /user/saved/:id  (JSON) — bật/tắt lưu tin
module.exports.toggleSaved = async (req, res) => {
  const result = await userService.toggleSaved(res.locals.currentUser.id, req.params.id);
  if (!result) return res.status(404).json({ message: 'Không tìm thấy tin đăng.' });
  res.json(result);
};
