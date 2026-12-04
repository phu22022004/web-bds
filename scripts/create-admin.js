/**
 * Tạo tài khoản admin đầu tiên + vai trò Super Admin
 * Chạy: node scripts/create-admin.js
 */
require('dotenv').config();
const mongoose  = require('mongoose');
const bcrypt    = require('bcrypt');
const readline  = require('readline');
const database  = require('../config/database');

database.connect();

const Account = require('../models/account.model');
const Role    = require('../models/role.model');
const { ALL_PERMISSION_KEYS } = require('../helper/admin-constants');

async function ensureSuperAdminRole() {
  let role = await Role.findOne({ title: 'Super Admin', deleted: false });
  if (!role) {
    role = await Role.create({ title: 'Super Admin', permissions: ALL_PERMISSION_KEYS });
    console.log('Đã tạo vai trò "Super Admin".');
  }
  return role;
}

function ask(rl, question) {
  return new Promise(resolve => rl.question(question, resolve));
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    await new Promise(resolve => setTimeout(resolve, 1200)); // chờ kết nối Mongo

    const existing = await Account.findOne({ deleted: false });
    if (existing) {
      console.log('Đã có tài khoản admin tồn tại. Script này chỉ dùng lần đầu.');
      process.exit(0);
    }

    console.log('\n=== Tạo tài khoản admin đầu tiên ===\n');
    const fullName = await ask(rl, 'Họ và tên: ');
    const email    = await ask(rl, 'Email: ');
    const password = await ask(rl, 'Mật khẩu (tối thiểu 8 ký tự): ');

    if (!fullName.trim() || !email.trim() || password.length < 8) {
      console.error('Dữ liệu không hợp lệ. Vui lòng chạy lại.');
      process.exit(1);
    }

    const role = await ensureSuperAdminRole();
    const passwordHash = await bcrypt.hash(password, 10);

    await Account.create({
      fullName: fullName.trim(),
      email:    email.trim().toLowerCase(),
      passwordHash,
      role:   role._id,
      status: 'active',
    });

    console.log('\nTài khoản admin đã được tạo thành công.');
    console.log('Email:', email.trim().toLowerCase());
    console.log('Vai trò: Super Admin (toàn quyền)');
    console.log('\nĐăng nhập tại: http://localhost:3000/admin/dang-nhap\n');
  } catch (err) {
    console.error('Lỗi:', err.message);
    process.exit(1);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

main();
