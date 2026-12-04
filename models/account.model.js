// Model tài khoản admin (quản trị viên). Khác với User (người dùng cuối ở routes/client):
// - Account dùng để đăng nhập vào /admin
// - Mỗi Account có 1 Role quyết định quyền làm gì
const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    // Vai trò: quyết định quyền làm gì trong trang admin. Null = chưa gán vai trò (không làm được gì ngoài đăng nhập).
    role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' },
    status: { type: String, enum: ['active', 'blocked'], default: 'active' },
    lastLoginAt: Date,
    deleted: { type: Boolean, default: false },
    deletedBy: { account_id: String, deletedAt: Date },
    createdBy: { account_id: String, createdAt: { type: Date, default: Date.now } },
    updatedBy: [{ account_id: String, updatedAt: Date }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Account', accountSchema, 'accounts');
