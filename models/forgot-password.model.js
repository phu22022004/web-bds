// Mã OTP quên mật khẩu. otpHash là bản băm (không lưu OTP gốc). Mongo tự xóa document khi quá expireAt (TTL index).
const mongoose = require('mongoose');

const forgotPasswordSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    otpHash: { type: String, required: true },
    attempts: { type: Number, default: 0 }, // số lần nhập sai, tối đa 5
    expireAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// expireAfterSeconds: 0 -> xóa ngay khi đến thời điểm expireAt
forgotPasswordSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('ForgotPassword', forgotPasswordSchema, 'forgotpasswords');
