// Model vai trò admin: title, permissions[]. Giải thích: thay vì hardcode quyền cho từng tài khoản,
// ta tạo "Role" (ví dụ "Biên tập viên"), gắn danh sách quyền, rồi gán Role cho Account.
// Khi cần thay đổi quyền của nhóm, chỉ sửa 1 Role thay vì sửa từng tài khoản.
const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, unique: true },
    // Danh sách khóa quyền, ví dụ ['listing_view', 'listing_approve', 'project_edit']
    // Xem constants-admin.js để biết danh sách đầy đủ
    permissions: [String],
    deleted: { type: Boolean, default: false },
    deletedBy: { account_id: String, deletedAt: Date },
    createdBy: { account_id: String, createdAt: { type: Date, default: Date.now } },
    updatedBy: [{ account_id: String, updatedAt: Date }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Role', roleSchema, 'roles');
