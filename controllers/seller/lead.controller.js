// Khách hàng: yêu cầu liên hệ gửi tới tin của người bán
const sellerService = require('../../services/seller.service');
const system = require('../../config/system');
const redirectBack = require('../../helper/redirect-back');

// [GET] /nguoi-ban/khach-hang
module.exports.index = async (req, res) => {
  const data = await sellerService.listLeads(res.locals.currentUser.id, req.query.page);
  res.render('seller/pages/lead/index', { pageTitle: 'Khách hàng | Kênh người bán', active: 'leads', title: 'Khách hàng', ...data });
};

// [PATCH] /nguoi-ban/khach-hang/:id  — đánh dấu đã liên hệ
module.exports.markContacted = async (req, res, next) => {
  const r = await sellerService.markLeadContacted(res.locals.currentUser.id, req.params.id);
  if (!r) return next();
  req.flash('success', 'Đã đánh dấu đã liên hệ.');
  redirectBack(req, res, `${system.prefixSeller}/khach-hang`);
};
