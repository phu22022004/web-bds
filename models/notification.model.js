// Thông báo cho người bán (tin được duyệt/từ chối, khách liên hệ mới).
// Lưu vào DB để client "hỏi định kỳ" (polling) lấy được — chạy được trên serverless (Vercel).
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['listing_approved', 'listing_rejected', 'new_lead'], required: true },
    data: { type: Object, default: {} }, // { code, title, reason, listingCode... } tùy loại
  },
  { timestamps: true }
);

// Truy vấn polling: thông báo của 1 người, mới nhất trước
notificationSchema.index({ user: 1, createdAt: -1 });
// Tự xóa thông báo cũ sau 30 ngày để không phình DB
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

module.exports = mongoose.model('Notification', notificationSchema, 'notifications');
