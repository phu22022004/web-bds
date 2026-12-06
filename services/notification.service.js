// Logic thông báo người bán: tạo thông báo khi có sự kiện, và lấy thông báo mới cho polling.
const Notification = require('../models/notification.model');

// Tạo thông báo (không chặn luồng chính nếu lỗi). type: listing_approved | listing_rejected | new_lead
module.exports.create = (userId, type, data = {}) =>
  Notification.create({ user: userId, type, data }).catch((e) => console.error('[Thông báo]', e.message));

// Lấy các thông báo phát sinh SAU mốc "since" (ISO) — dùng cho polling. Không có since hợp lệ -> rỗng.
module.exports.listSince = async (userId, since) => {
  const t = since ? new Date(since) : null;
  if (!t || Number.isNaN(t.getTime())) return [];
  return Notification.find({ user: userId, createdAt: { $gt: t } })
    .sort({ createdAt: 1 })
    .limit(20)
    .lean();
};
