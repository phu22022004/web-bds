// CRUD tài khoản quản trị viên
const accountSvc = require('../../services/admin-user.service');
const { validateAccount } = require('../../validates/admin/index.validate');

async function getRoles() {
  return accountSvc.listRoles();
}

// [GET] /admin/tai-khoan
module.exports.index = async (req, res) => {
  const { rows, pg } = await accountSvc.listAccounts(req.query);
  res.render('admin/pages/account/index', {
    pageTitle: 'Tài khoản | Nhà Việt Admin',
    rows, pg,
    q: req.query.q || '',
    statusFilter: req.query.status || 'all',
  });
};

// [GET] /admin/tai-khoan/them
module.exports.create = async (req, res) => {
  res.render('admin/pages/account/form', {
    pageTitle: 'Thêm tài khoản | Nhà Việt Admin',
    isCreate: true,
    account: {},
    errors: {},
    roles: await getRoles(),
  });
};

// [POST] /admin/tai-khoan
module.exports.createPost = async (req, res) => {
  const { errors, values } = await validateAccount(req.body, true);
  if (Object.keys(errors).length) {
    return res.render('admin/pages/account/form', {
      pageTitle: 'Thêm tài khoản | Nhà Việt Admin',
      isCreate: true,
      account: req.body,
      errors,
      roles: await getRoles(),
    });
  }
  await accountSvc.createAccount(values, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Thêm tài khoản thành công.');
  res.redirect('/admin/tai-khoan');
};

// [GET] /admin/tai-khoan/:id/sua
module.exports.edit = async (req, res) => {
  const account = await accountSvc.getAccount(req.params.id);
  if (!account) return res.redirect('/admin/tai-khoan');
  res.render('admin/pages/account/form', {
    pageTitle: 'Sửa tài khoản | Nhà Việt Admin',
    isCreate: false,
    account,
    errors: {},
    roles: await getRoles(),
  });
};

// [PATCH] /admin/tai-khoan/:id
module.exports.editPatch = async (req, res) => {
  const { errors, values } = await validateAccount(req.body, false);
  if (Object.keys(errors).length) {
    const account = await accountSvc.getAccount(req.params.id) || {};
    return res.render('admin/pages/account/form', {
      pageTitle: 'Sửa tài khoản | Nhà Việt Admin',
      isCreate: false,
      account: { ...account, ...req.body },
      errors,
      roles: await getRoles(),
    });
  }
  await accountSvc.updateAccount(req.params.id, values, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Đã cập nhật tài khoản.');
  res.redirect('/admin/tai-khoan');
};

// [DELETE] /admin/tai-khoan/:id
module.exports.deleteItem = async (req, res) => {
  // Không tự xóa tài khoản mình đang dùng
  if (req.params.id === res.locals.currentAdmin._id.toString()) {
    req.flash('error', 'Không thể xóa tài khoản đang đăng nhập.');
    return res.redirect('/admin/tai-khoan');
  }
  await accountSvc.deleteAccount(req.params.id, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Đã xóa tài khoản.');
  res.redirect('/admin/tai-khoan');
};
