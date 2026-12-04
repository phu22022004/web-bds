// Model người dùng cuối (khách tìm nhà, môi giới / chủ nhà). Xem CLAUDE.md mục 8.
// KHÔNG lưu mật khẩu gốc: chỉ lưu passwordHash (bcrypt).
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true }, // dạng 10 chữ số: 0912345678
    passwordHash: { type: String, required: true },
    // Giá trị lấy đúng từ radio "account-type" ở form đăng ký: finder = Người tìm nhà, agent = Môi giới / Chủ nhà
    accountType: { type: String, enum: ['finder', 'agent'], default: 'finder' },
    status: { type: String, enum: ['active', 'blocked'], default: 'active' },
    savedListings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Listing' }],
    lastLoginAt: Date,
    deleted: { type: Boolean, default: false },
    deletedBy: { account_id: String, deletedAt: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema, 'users');
