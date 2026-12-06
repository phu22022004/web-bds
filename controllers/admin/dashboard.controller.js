// [GET] /admin
const adminService = require('../../services/admin.service');

module.exports.index = async (req, res) => {
  const [counts, recentPending] = await Promise.all([
    adminService.getDashboardCounts(),
    adminService.listListings({ tab: 'pending', page: 1 }),
  ]);
  res.render('admin/pages/dashboard/index', {
    pageTitle: 'Tổng quan | Nhà Việt Admin',
    counts,
    recentPending: recentPending.rows.slice(0, 5),
  });
};
