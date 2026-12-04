// [GET] /nguoi-ban  — Tổng quan: số tin theo trạng thái, tổng lượt xem, tin mới đăng
const sellerService = require('../../services/seller.service');

module.exports.index = async (req, res) => {
  const data = await sellerService.dashboard(res.locals.currentUser.id);
  res.render('seller/pages/dashboard/index', { pageTitle: 'Tổng quan | Kênh người bán', active: 'overview', title: 'Tổng quan', ...data });
};
