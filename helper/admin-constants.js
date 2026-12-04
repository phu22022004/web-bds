// Danh sách quyền admin: mỗi quyền có key (lưu vào DB) và label (hiện trong form).
// Chia thành nhóm để dễ hiển thị trong form tạo/sửa vai trò.
module.exports.PERMISSIONS = [
  { group: 'Tin đăng', items: [
    { key: 'listing_view',    label: 'Xem danh sách tin đăng' },
    { key: 'listing_approve', label: 'Duyệt / Từ chối tin' },
  ]},
  { group: 'Dự án', items: [
    { key: 'project_view',   label: 'Xem danh sách dự án' },
    { key: 'project_edit',   label: 'Thêm / Sửa / Xóa dự án' },
  ]},
  { group: 'Tin tức', items: [
    { key: 'news_view',   label: 'Xem danh sách tin tức' },
    { key: 'news_edit',   label: 'Thêm / Sửa / Xóa tin tức' },
  ]},
  { group: 'Người dùng', items: [
    { key: 'user_view',  label: 'Xem danh sách người dùng' },
    { key: 'user_block', label: 'Khóa / Mở người dùng' },
  ]},
  { group: 'Tài khoản quản trị', items: [
    { key: 'account_view', label: 'Xem danh sách tài khoản' },
    { key: 'account_edit', label: 'Thêm / Sửa / Xóa tài khoản' },
  ]},
  { group: 'Vai trò', items: [
    { key: 'role_view', label: 'Xem danh sách vai trò' },
    { key: 'role_edit', label: 'Thêm / Sửa / Xóa vai trò' },
  ]},
];

// Mảng phẳng để kiểm tra nhanh key hợp lệ
module.exports.ALL_PERMISSION_KEYS = module.exports.PERMISSIONS.flatMap((g) => g.items.map((i) => i.key));
