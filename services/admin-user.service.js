// Quản lý người dùng cuối, tài khoản admin và vai trò.
const User = require('../models/user.model');
const Account = require('../models/account.model');
const Role = require('../models/role.model');
const bcrypt = require('bcrypt');
const { paginate } = require('../helper/pagination');
const { escapeRegex } = require('../helper/filters');
const { ALL_PERMISSION_KEYS } = require('../helper/admin-constants');

const PAGE_SIZE = 15;
const ACTIVE = { deleted: { $ne: true } };

// ===== NGƯỜI DÙNG CUỐI =====

module.exports.listUsers = async (query) => {
  const { q = '', status, page } = query;
  const filter = { ...ACTIVE };
  if (status && status !== 'all') filter.status = status;
  if (q.trim()) {
    const re = escapeRegex(q.trim());
    filter.$or = [
      { fullName: { $regex: re, $options: 'i' } },
      { email: { $regex: re, $options: 'i' } },
      { phone: { $regex: re, $options: 'i' } },
    ];
  }
  const total = await User.countDocuments(filter);
  const pg = paginate({ page, limit: PAGE_SIZE, total });
  const items = await User.find(filter)
    .sort({ createdAt: -1 })
    .skip(pg.skip)
    .limit(PAGE_SIZE)
    .select('fullName email phone accountType status createdAt lastLoginAt')
    .lean();
  return {
    rows: items.map((u) => ({ ...u, id: u._id.toString() })),
    pg,
  };
};

module.exports.getUser = async (id) =>
  User.findOne({ _id: id, ...ACTIVE }).select('-passwordHash').lean();

module.exports.blockUser = async (id, adminId) => {
  const u = await User.findOne({ _id: id, ...ACTIVE });
  if (!u) return null;
  u.status = u.status === 'blocked' ? 'active' : 'blocked'; // toggle
  await u.save();
  return u;
};

module.exports.deleteUser = async (id, adminId) => {
  const u = await User.findOne({ _id: id, ...ACTIVE });
  if (!u) return null;
  u.deleted = true;
  u.deletedBy = { account_id: adminId, deletedAt: new Date() };
  await u.save();
  return u;
};

// ===== TÀI KHOẢN ADMIN =====

module.exports.listAccounts = async (query) => {
  const { q = '', status, page } = query;
  const filter = { ...ACTIVE };
  if (status && status !== 'all') filter.status = status;
  if (q.trim()) {
    const re = escapeRegex(q.trim());
    filter.$or = [
      { fullName: { $regex: re, $options: 'i' } },
      { email: { $regex: re, $options: 'i' } },
    ];
  }
  const total = await Account.countDocuments(filter);
  const pg = paginate({ page, limit: PAGE_SIZE, total });
  const items = await Account.find(filter)
    .sort({ createdAt: -1 })
    .skip(pg.skip)
    .limit(PAGE_SIZE)
    .select('fullName email role status createdAt lastLoginAt')
    .populate('role', 'title')
    .lean();
  return {
    rows: items.map((a) => ({ ...a, id: a._id.toString() })),
    pg,
  };
};

module.exports.getAccount = async (id) =>
  Account.findOne({ _id: id, ...ACTIVE }).populate('role', 'title permissions').lean();

module.exports.createAccount = async (data, creatorId) => {
  const passwordHash = await bcrypt.hash(data.password, 12);
  const acc = new Account({
    fullName: data.fullName,
    email: data.email,
    passwordHash,
    role: data.roleId || null,
    status: 'active',
    createdBy: { account_id: creatorId, createdAt: new Date() },
  });
  await acc.save();
  return acc;
};

module.exports.updateAccount = async (id, data, editorId) => {
  const acc = await Account.findOne({ _id: id, ...ACTIVE });
  if (!acc) return null;
  if (data.fullName) acc.fullName = data.fullName;
  if (data.email) acc.email = data.email;
  if (data.roleId !== undefined) acc.role = data.roleId || null;
  if (data.status) acc.status = data.status;
  if (data.password) acc.passwordHash = await bcrypt.hash(data.password, 12);
  acc.updatedBy.push({ account_id: editorId, updatedAt: new Date() });
  await acc.save();
  return acc;
};

module.exports.deleteAccount = async (id, editorId) => {
  const acc = await Account.findOne({ _id: id, ...ACTIVE });
  if (!acc) return null;
  acc.deleted = true;
  acc.deletedBy = { account_id: editorId, deletedAt: new Date() };
  await acc.save();
  return acc;
};

// ===== VAI TRÒ =====

module.exports.listRoles = async () =>
  Role.find(ACTIVE).sort({ title: 1 }).select('title permissions').lean();

module.exports.getRole = async (id) => Role.findOne({ _id: id, ...ACTIVE }).lean();

module.exports.createRole = async (data, adminId) => {
  const perms = (data.permissions || []).filter((p) => ALL_PERMISSION_KEYS.includes(p));
  const role = new Role({
    title: data.title,
    permissions: perms,
    createdBy: { account_id: adminId, createdAt: new Date() },
  });
  await role.save();
  return role;
};

module.exports.updateRole = async (id, data, adminId) => {
  const role = await Role.findOne({ _id: id, ...ACTIVE });
  if (!role) return null;
  if (data.title) role.title = data.title;
  if (data.permissions) role.permissions = data.permissions.filter((p) => ALL_PERMISSION_KEYS.includes(p));
  role.updatedBy.push({ account_id: adminId, updatedAt: new Date() });
  await role.save();
  return role;
};

module.exports.deleteRole = async (id, adminId) => {
  // Kiểm tra không còn tài khoản nào dùng vai trò này
  const count = await Account.countDocuments({ role: id, ...ACTIVE });
  if (count > 0) return { error: `Có ${count} tài khoản đang dùng vai trò này. Hãy đổi vai trò cho họ trước.` };
  const role = await Role.findOne({ _id: id, ...ACTIVE });
  if (!role) return null;
  role.deleted = true;
  role.deletedBy = { account_id: adminId, deletedAt: new Date() };
  await role.save();
  return role;
};

// Dùng cho script create-admin: tạo vai trò "Super Admin" với mọi quyền nếu chưa có
module.exports.ensureSuperAdminRole = async () => {
  let role = await Role.findOne({ title: 'Super Admin', ...ACTIVE });
  if (!role) {
    role = new Role({ title: 'Super Admin', permissions: ALL_PERMISSION_KEYS });
    await role.save();
  }
  return role;
};
