// [GET] /admin
const adminService = require('../../services/admin.service');

module.exports.index = async (req, res) => {
  const counts = await adminService.getDashboardCounts();
  res.render('admin/pages/dashboard/index', {
    pageTitle: 'Tổng quan | Nhà Việt Admin',
    counts,
  });
};
