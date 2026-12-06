// Trang thanh toán gói tin: hiện QR VietQR, xử lý xác nhận đã chuyển khoản.
const system = require('../../config/system');
const sellerService = require('../../services/seller.service');
const { PACKAGES } = require('../../helper/constants');
const format = require('../../helper/format');

const P = system.prefixSeller;

// [GET] /nguoi-ban/thanh-toan/:id
module.exports.index = async (req, res, next) => {
  const userId = res.locals.currentUser.id;
  const listing = await sellerService.getForPayment(userId, req.params.id);
  if (!listing) return next(); // tin không tồn tại hoặc không ở trạng thái awaiting_payment → 404

  const pkg = PACKAGES[listing.packageType] || PACKAGES.bac;
  const { bank } = system;

  // VietQR tạo QR tĩnh, không cần API key
  // Template compact2: hiện logo ngân hàng + số tài khoản + tên + số tiền
  const addInfo = encodeURIComponent(`${listing.code} ${pkg.label.toUpperCase().replace(/\s+/g, ' ')}`);
  const qrUrl = `https://img.vietqr.io/image/${bank.code}-${bank.account}-compact2.png?amount=${pkg.price}&addInfo=${addInfo}&accountName=${encodeURIComponent(bank.name)}`;

  res.render('seller/pages/payment/index', {
    pageTitle: `Thanh toán ${pkg.label} | Kênh người bán`,
    active: 'listings',
    title: 'Thanh toán gói tin',
    listing: { id: String(listing._id), code: listing.code, title: listing.title },
    pkg: { ...pkg, priceText: format.formatPrice(pkg.price, 'total') },
    bank,
    qrUrl,
  });
};

// [POST] /nguoi-ban/thanh-toan/:id/xac-nhan
module.exports.confirm = async (req, res, next) => {
  const userId = res.locals.currentUser.id;
  const updated = await sellerService.confirmPayment(userId, req.params.id);
  if (!updated) return next();
  req.flash('success', 'Xác nhận thành công! Tin của bạn đang chờ admin duyệt và sẽ hiển thị sau khi được duyệt.');
  res.redirect(`${P}/tin-dang?tab=pending`);
};
