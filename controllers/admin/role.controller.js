// CRUD vai trò
const roleSvc = require('../../services/admin-user.service');
const { validateRole } = require('../../validates/admin/index.validate');
const { PERMISSIONS } = require('../../helper/admin-constants');

// [GET] /admin/vai-tro
module.exports.index = async (req, res) => {
  const rows = await roleSvc.listRoles();
  res.render('admin/pages/role/index', {
    pageTitle: 'Vai trò | Nhà Việt Admin',
    rows,
  });
};

// [GET] /admin/vai-tro/them
module.exports.create = (req, res) => {
  res.render('admin/pages/role/form', {
    pageTitle: 'Thêm vai trò | Nhà Việt Admin',
    isCreate: true,
    role: {},
    errors: {},
    permissionGroups: PERMISSIONS,
  });
};

// [POST] /admin/vai-tro
module.exports.createPost = async (req, res) => {
  const { errors, values } = validateRole(req.body);
  if (Object.keys(errors).length) {
    return res.render('admin/pages/role/form', {
      pageTitle: 'Thêm vai trò | Nhà Việt Admin',
      isCreate: true,
      role: req.body,
      errors,
      permissionGroups: PERMISSIONS,
    });
  }
  await roleSvc.createRole(values, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Thêm vai trò thành công.');
  res.redirect('/admin/vai-tro');
};

// [GET] /admin/vai-tro/:id/sua
module.exports.edit = async (req, res) => {
  const role = await roleSvc.getRole(req.params.id);
  if (!role) return res.redirect('/admin/vai-tro');
  res.render('admin/pages/role/form', {
    pageTitle: 'Sửa vai trò | Nhà Việt Admin',
    isCreate: false,
    role,
    errors: {},
    permissionGroups: PERMISSIONS,
  });
};

// [PATCH] /admin/vai-tro/:id
module.exports.editPatch = async (req, res) => {
  const { errors, values } = validateRole(req.body);
  if (Object.keys(errors).length) {
    const role = await roleSvc.getRole(req.params.id) || {};
    return res.render('admin/pages/role/form', {
      pageTitle: 'Sửa vai trò | Nhà Việt Admin',
      isCreate: false,
      role: { ...role, ...req.body },
      errors,
      permissionGroups: PERMISSIONS,
    });
  }
  await roleSvc.updateRole(req.params.id, values, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Đã cập nhật vai trò.');
  res.redirect('/admin/vai-tro');
};

// [DELETE] /admin/vai-tro/:id  → JSON (vì cần hiện lỗi khi còn tài khoản dùng)
module.exports.deleteItem = async (req, res) => {
  const result = await roleSvc.deleteRole(req.params.id, res.locals.currentAdmin._id.toString());
  if (!result) return res.status(404).json({ message: 'Không tìm thấy vai trò.' });
  if (result.error) return res.status(400).json({ message: result.error });
  req.flash('success', 'Đã xóa vai trò.');
  res.redirect('/admin/vai-tro');
};
