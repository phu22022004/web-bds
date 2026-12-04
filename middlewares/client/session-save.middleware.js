// Đảm bảo session đã LƯU XONG vào Mongo rồi mới chuyển hướng.
// Vì sao cần: express-session gửi phần đầu của phản hồi chuyển hướng (302 + Location) trước khi lưu xong session.
// Trình duyệt thấy 302 là gọi ngay trang kế tiếp, lúc đó session (chứa thông báo flash, trạng thái đăng nhập) có thể chưa kịp
// ghi vào DB -> thỉnh thoảng mất thông báo. Tài liệu express-session khuyên gọi req.session.save() trước res.redirect().
module.exports = (req, res, next) => {
  const redirect = res.redirect.bind(res);
  res.redirect = (...args) => {
    const s = req.session;
    // Chỉ lưu khi session có dữ liệu cần giữ (đã đăng nhập hoặc có thông báo flash), tránh tạo session rác cho khách vãng lai
    const hasData = s && (s.userId || (s.flash && Object.keys(s.flash).length > 0));
    if (!hasData || typeof s.save !== 'function') return redirect(...args);
    s.save((err) => {
      if (err) console.error('[Session] Lưu session thất bại:', err.message);
      redirect(...args);
    });
  };
  next();
};
