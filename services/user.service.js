// Logic tài khoản người dùng: đăng ký, đăng nhập, quên mật khẩu (OTP), tin đã lưu.
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/user.model');
const ForgotPassword = require('../models/forgot-password.model');
const Listing = require('../models/listing.model');
const mail = require('./mail.service');
const { CARD_FIELDS, toListingCard } = require('./mappers');

const BCRYPT_ROUNDS = 12;
const OTP_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_SECONDS = 60;
// Băm "giả" để thời gian phản hồi giống nhau dù tài khoản có tồn tại hay không (chống dò tài khoản bằng thời gian)
const DUMMY_HASH = bcrypt.hashSync('khong-phai-mat-khau-that', BCRYPT_ROUNDS);

const publicUser = (u) => ({ id: String(u._id), fullName: u.fullName, email: u.email, accountType: u.accountType });

// ---------------------------------------------------------------- Đăng ký
// Trả về { user } hoặc { errors } (email / số điện thoại đã tồn tại)
module.exports.register = async ({ fullName, email, phone, accountType }, password) => {
  const dup = await User.findOne({ $or: [{ email }, { phone }] }).select('email phone').lean();
  if (dup) {
    const errors = {};
    if (dup.email === email) errors.email = 'Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác';
    if (dup.phone === phone) errors.phone = 'Số điện thoại này đã được đăng ký. Hãy đăng nhập hoặc dùng số khác';
    return { errors };
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    const u = await User.create({ fullName, email, phone, accountType, passwordHash });
    return { user: publicUser(u) };
  } catch (e) {
    // Hai người đăng ký cùng lúc: unique index của Mongo chặn bản ghi thứ hai
    if (e.code === 11000) return { errors: { email: 'Email hoặc số điện thoại này đã được đăng ký' } };
    throw e;
  }
};

// ---------------------------------------------------------------- Đăng nhập
// key: email (chữ thường) hoặc số điện thoại đã chuẩn hóa. Trả về { user } | { error } (thông báo chung, không tiết lộ tài khoản có tồn tại không)
module.exports.authenticate = async (key, isEmail, password) => {
  const u = await User.findOne({ [isEmail ? 'email' : 'phone']: key, deleted: { $ne: true } });
  const ok = await bcrypt.compare(password, u ? u.passwordHash : DUMMY_HASH);
  if (!u || !ok) return { error: 'Email/số điện thoại hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại' };
  if (u.status === 'blocked') return { error: 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ hỗ trợ' };
  u.lastLoginAt = new Date();
  await u.save();
  return { user: publicUser(u) };
};

module.exports.findPublicById = async (id) => {
  if (!mongoose.isValidObjectId(id)) return null;
  const u = await User.findOne({ _id: id, deleted: { $ne: true }, status: 'active' }).select('fullName email accountType savedListings').lean();
  return u ? { ...publicUser(u), savedIds: (u.savedListings || []).map(String) } : null;
};

// ---------------------------------------------------------------- Quên mật khẩu (OTP)
// Luôn trả về như nhau dù email có tồn tại hay không (không cho dò tài khoản). Lỗi gửi mail chỉ ghi log phía server.
module.exports.requestOtp = async (email) => {
  const u = await User.findOne({ email, status: 'active', deleted: { $ne: true } }).select('_id').lean();
  if (!u) return;
  const last = await ForgotPassword.findOne({ email }).select('createdAt').lean();
  if (last && Date.now() - new Date(last.createdAt).getTime() < OTP_RESEND_SECONDS * 1000) return; // chờ 60 giây mới gửi lại

  const otp = String(crypto.randomInt(0, 1000000)).padStart(6, '0'); // dùng crypto, không dùng Math.random
  await ForgotPassword.deleteMany({ email });
  await ForgotPassword.create({
    email,
    otpHash: await bcrypt.hash(otp, 10),
    expireAt: new Date(Date.now() + OTP_MINUTES * 60 * 1000),
  });
  try {
    await mail.sendOtp(email, otp, OTP_MINUTES);
  } catch (err) {
    console.error('[Mail] Gửi OTP thất bại:', err.message);
  }
};

// Trả về { ok: true } | { error, field? }
module.exports.resetPassword = async (email, otp, newPassword) => {
  const bad = { error: 'Mã OTP không đúng hoặc đã hết hạn. Bạn có thể yêu cầu mã mới', field: 'otp' };
  const rec = await ForgotPassword.findOne({ email });
  if (!rec || rec.expireAt < new Date()) return bad;
  if (rec.attempts >= OTP_MAX_ATTEMPTS) {
    await ForgotPassword.deleteOne({ _id: rec._id });
    return { error: 'Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu mã mới', field: 'otp' };
  }
  const match = await bcrypt.compare(otp, rec.otpHash);
  if (!match) {
    await ForgotPassword.updateOne({ _id: rec._id }, { $inc: { attempts: 1 } });
    return bad;
  }
  const u = await User.findOne({ email, status: 'active', deleted: { $ne: true } });
  if (!u) return bad;
  u.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await u.save();
  await ForgotPassword.deleteMany({ email });
  // Đăng xuất mọi thiết bị đang đăng nhập bằng mật khẩu cũ (session lưu ở collection "sessions")
  await mongoose.connection.db.collection('sessions').deleteMany({ session: { $regex: String(u._id) } });
  return { ok: true };
};

// ---------------------------------------------------------------- Tin đã lưu
// Bật/tắt lưu tin. Trả về { saved: true|false } hoặc null nếu tin không tồn tại / chưa duyệt.
module.exports.toggleSaved = async (userId, listingId) => {
  if (!mongoose.isValidObjectId(listingId)) return null;
  const exists = await Listing.exists({ _id: listingId, status: 'active', deleted: { $ne: true } });
  if (!exists) return null;
  // $pull trước: nếu tin đang được lưu thì gỡ ra (modifiedCount = 1), ngược lại thêm bằng $addToSet. Thao tác nguyên tử.
  const pulled = await User.updateOne({ _id: userId, savedListings: listingId }, { $pull: { savedListings: listingId } });
  if (pulled.modifiedCount) return { saved: false };
  await User.updateOne({ _id: userId }, { $addToSet: { savedListings: listingId } });
  return { saved: true };
};

module.exports.getSavedListings = async (userId) => {
  const u = await User.findById(userId)
    .populate({ path: 'savedListings', match: { status: 'active', deleted: { $ne: true } }, select: CARD_FIELDS })
    .lean();
  const items = (u && u.savedListings) || [];
  return items.reverse().map(toListingCard); // mới lưu hiện trước
};
