// Yêu cầu liên hệ: khách gửi từ trang chi tiết tin, người bán xem ở tab "Khách hàng".
const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema(
  {
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, // chủ tin (để lọc nhanh)
    name: { type: String, required: true, trim: true, maxlength: 60 },
    phone: { type: String, required: true, trim: true },
    message: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: ['new', 'contacted'], default: 'new' },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

leadSchema.index({ seller: 1, deleted: 1, createdAt: -1 });

module.exports = mongoose.model('Lead', leadSchema, 'leads');
