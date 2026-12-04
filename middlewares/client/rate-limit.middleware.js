// Giới hạn tần suất cho các route nhạy cảm (CLAUDE.md mục 12): chống dò mật khẩu, spam OTP, spam upload và form liên hệ.
const rateLimit = require('express-rate-limit');

// RATE_LIMIT_MULTIPLIER chỉ dùng khi chạy kiểm thử tự động (nới giới hạn). Production để trống = 1.
const MULT = Number(process.env.RATE_LIMIT_MULTIPLIER) || 1;

const make = (windowMinutes, max, heading, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: max * MULT,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      // Yêu cầu từ JavaScript (fetch) nhận JSON; trang thường nhận trang lỗi tiếng Việt
      if (req.get('accept') && req.get('accept').includes('application/json')) return res.status(429).json({ message: `${heading}. ${message}` });
      res.status(429).render('client/pages/errors/error', { pageTitle: 'Thao tác quá nhanh | Nhà Việt', status: 429, heading, message });
    },
  });

// Đăng nhập: tối đa 10 lần / 15 phút / IP
module.exports.login = make(15, 10, 'Bạn thử đăng nhập quá nhiều lần', 'Vì lý do bảo mật, vui lòng thử lại sau 15 phút.');
// Đăng ký: tối đa 10 lần / giờ / IP
module.exports.register = make(60, 10, 'Bạn thao tác quá nhanh', 'Vui lòng thử lại sau ít phút.');
// Xin OTP: tối đa 5 lần / giờ / IP
module.exports.otpRequest = make(60, 5, 'Bạn yêu cầu mã OTP quá nhiều lần', 'Vui lòng thử lại sau 1 giờ.');
// Nhập OTP + mật khẩu mới: tối đa 10 lần / 15 phút / IP
module.exports.otpVerify = make(15, 10, 'Bạn nhập mã OTP quá nhiều lần', 'Vui lòng thử lại sau 15 phút.');
// Upload ảnh: tối đa 30 yêu cầu / 10 phút / IP
module.exports.upload = make(10, 30, 'Bạn tải ảnh quá nhanh', 'Vui lòng đợi vài phút rồi thử lại.');
// Gửi yêu cầu liên hệ tới người bán: tối đa 5 lần / giờ / IP (chống spam)
module.exports.lead = make(60, 5, 'Bạn gửi yêu cầu liên hệ quá nhiều lần', 'Vui lòng thử lại sau 1 giờ.');
// Đổi mật khẩu khi đã đăng nhập: tối đa 5 lần / 15 phút / IP
module.exports.password = make(15, 5, 'Bạn đổi mật khẩu quá nhiều lần', 'Vui lòng thử lại sau 15 phút.');
// Đăng nhập admin: tối đa 10 lần / 15 phút / IP
module.exports.adminLogin = make(15, 10, 'Bạn thử đăng nhập quá nhiều lần', 'Vui lòng thử lại sau 15 phút.');
