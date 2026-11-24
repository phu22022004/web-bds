// Gửi email bằng Nodemailer (Gmail SMTP). Tài khoản lấy từ .env: MAIL_USER, MAIL_PASS (mật khẩu ứng dụng Gmail).
// Không log địa chỉ email hay nội dung thư (CLAUDE.md mục 5).
const nodemailer = require('nodemailer');

let transporter;
function getTransporter() {
  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) throw new Error('Thiếu MAIL_USER hoặc MAIL_PASS trong .env');
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    });
  }
  return transporter;
}

// Kiểm tra đăng nhập SMTP (không gửi thư)
module.exports.verify = () => getTransporter().verify();

// Gửi mã OTP đặt lại mật khẩu
module.exports.sendOtp = async (to, otp, minutes) => {
  // MAIL_DISABLED=1: dùng khi chạy kiểm thử tự động, không gửi thư thật
  if (process.env.MAIL_DISABLED === '1') return;
  await getTransporter().sendMail({
    from: `"Nhà Việt" <${process.env.MAIL_USER}>`,
    to,
    subject: 'Mã xác nhận đặt lại mật khẩu Nhà Việt',
    text: `Mã xác nhận của bạn là ${otp}. Mã có hiệu lực trong ${minutes} phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này và không chia sẻ mã cho bất kỳ ai.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#242424">
      <h2 style="color:#c8161d;margin:0 0 12px">Nhà Việt</h2>
      <p>Bạn vừa yêu cầu đặt lại mật khẩu. Mã xác nhận của bạn là:</p>
      <p style="font-size:32px;font-weight:700;letter-spacing:8px;margin:16px 0;color:#101828">${otp}</p>
      <p>Mã có hiệu lực trong <strong>${minutes} phút</strong>.</p>
      <p style="color:#667085;font-size:13px">Nếu bạn không yêu cầu, hãy bỏ qua email này. Không chia sẻ mã cho bất kỳ ai, kể cả người tự nhận là nhân viên Nhà Việt.</p>
    </div>`,
  });
};
