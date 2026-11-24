// Gắn dữ liệu dùng chung cho mọi trang kênh người bán: menu điều hướng và số thông báo.
const system = require('../../config/system');
const sellerService = require('../../services/seller.service');

module.exports = async (req, res, next) => {
  const p = system.prefixSeller;
  res.locals.sellerPrefix = p;
  res.locals.sellerNav = [
    { key: 'overview', href: p, label: 'Tổng quan', icon: 'i-grid', exact: true },
    { key: 'listings', href: `${p}/tin-dang`, label: 'Tin đăng', icon: 'i-list' },
    { key: 'leads', href: `${p}/khach-hang`, label: 'Khách hàng', icon: 'i-users' },
    { key: 'account', href: `${p}/tai-khoan`, label: 'Tài khoản', icon: 'i-user' },
  ];
  res.locals.sellerBadges = await sellerService.getBadges(res.locals.currentUser.id);
  next();
};
