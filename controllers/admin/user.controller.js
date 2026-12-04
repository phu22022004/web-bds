// Quản lý người dùng cuối (không phải tài khoản admin)
const userSvc = require('../../services/admin-user.service');

// [GET] /admin/nguoi-dung
module.exports.index = async (req, res) => {
  const { rows, pg } = await userSvc.listUsers(req.query);
  res.render('admin/pages/user/index', {
    pageTitle: 'Người dùng | Nhà Việt Admin',
    rows, pg,
    q: req.query.q || '',
    statusFilter: req.query.status || 'all',
  });
};

// [GET] /admin/nguoi-dung/:id
module.exports.detail = async (req, res) => {
  const user = await userSvc.getUser(req.params.id);
  if (!user) return res.redirect('/admin/nguoi-dung');
  res.render('admin/pages/user/detail', {
    pageTitle: `${user.fullName} | Nhà Việt Admin`,
    user,
  });
};

// [PATCH] /admin/nguoi-dung/:id  → toggle block/unblock  → JSON
module.exports.toggleBlock = async (req, res) => {
  const user = await userSvc.blockUser(req.params.id, res.locals.currentAdmin._id.toString());
  if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
  res.json({ message: user.status === 'blocked' ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.', status: user.status });
};

// [DELETE] /admin/nguoi-dung/:id
module.exports.deleteItem = async (req, res) => {
  await userSvc.deleteUser(req.params.id, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Đã xóa người dùng.');
  res.redirect('/admin/nguoi-dung');
};
