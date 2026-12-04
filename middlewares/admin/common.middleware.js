// Dữ liệu dùng chung cho mọi view admin: prefix, badge đếm tin chờ duyệt.
const Listing = require('../../models/listing.model');

module.exports = async (req, res, next) => {
  res.locals.adminPrefix = '/admin';
  // Đếm tin đang chờ duyệt để hiện badge trên menu (chỉ khi đã đăng nhập)
  if (res.locals.currentAdmin) {
    res.locals.pendingCount = await Listing.countDocuments({ status: 'pending', deleted: { $ne: true } }).catch(() => 0);
  }
  next();
};
