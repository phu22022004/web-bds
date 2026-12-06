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

// Thông báo tin được duyệt
module.exports.sendListingApproved = async (to, listing) => {
  if (process.env.MAIL_DISABLED === '1') return;
  const url = `${process.env.SITE_URL || 'http://localhost:3000'}/${listing.purpose === 'rent' ? 'nha-dat-cho-thue' : 'nha-dat-ban'}/${listing.slug}`;
  await getTransporter().sendMail({
    from: `"Nhà Việt" <${process.env.MAIL_USER}>`,
    to,
    subject: `✅ Tin đăng "${listing.title.slice(0, 50)}" đã được duyệt`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#242424">
      <h2 style="color:#c8161d;margin:0 0 12px">Nhà Việt</h2>
      <p>Tin đăng của bạn đã được <strong style="color:#027a48">duyệt thành công</strong> và đang hiển thị trên trang web.</p>
      <div style="border:1px solid #e4e7ec;border-radius:8px;padding:16px;margin:16px 0">
        <p style="margin:0 0 8px;font-size:13px;color:#667085">Mã tin: <strong>${listing.code}</strong></p>
        <p style="margin:0;font-size:16px;font-weight:600;color:#101828">${listing.title}</p>
      </div>
      <a href="${url}" style="display:inline-block;padding:12px 24px;background:#c8161d;color:#fff;border-radius:8px;font-weight:700;text-decoration:none">Xem tin đăng</a>
      <p style="color:#667085;font-size:13px;margin-top:16px">Tin sẽ hiển thị đến khi hết hạn. Bạn có thể quản lý tin tại Kênh người bán.</p>
    </div>`,
  });
};

// Thông báo tin bị từ chối
module.exports.sendListingRejected = async (to, listing, reason) => {
  if (process.env.MAIL_DISABLED === '1') return;
  await getTransporter().sendMail({
    from: `"Nhà Việt" <${process.env.MAIL_USER}>`,
    to,
    subject: `❌ Tin đăng "${listing.title.slice(0, 50)}" chưa được duyệt`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#242424">
      <h2 style="color:#c8161d;margin:0 0 12px">Nhà Việt</h2>
      <p>Tin đăng của bạn <strong style="color:#b42318">chưa được duyệt</strong> vì chưa đáp ứng tiêu chí đăng tin.</p>
      <div style="border:1px solid #e4e7ec;border-radius:8px;padding:16px;margin:16px 0">
        <p style="margin:0 0 8px;font-size:13px;color:#667085">Mã tin: <strong>${listing.code}</strong></p>
        <p style="margin:0 0 12px;font-size:16px;font-weight:600;color:#101828">${listing.title}</p>
        <p style="margin:0;font-size:14px;color:#667085">Lý do: <strong style="color:#b42318">${reason}</strong></p>
      </div>
      <a href="${process.env.SITE_URL || 'http://localhost:3000'}/nguoi-ban/tin-dang?tab=rejected" style="display:inline-block;padding:12px 24px;background:#c8161d;color:#fff;border-radius:8px;font-weight:700;text-decoration:none">Chỉnh sửa tin</a>
      <p style="color:#667085;font-size:13px;margin-top:16px">Sau khi chỉnh sửa, tin sẽ được gửi lại để duyệt.</p>
    </div>`,
  });
};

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
