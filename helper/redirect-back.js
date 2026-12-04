// Sau thao tác ghi dữ liệu: flash rồi quay về trang trước (Referer), có trang dự phòng (CLAUDE.md mục 5).
// Chỉ chấp nhận Referer cùng host để tránh bị lợi dụng chuyển hướng ra trang khác (open redirect).
module.exports = (req, res, fallback) => {
  const ref = req.get('referer');
  if (ref) {
    try {
      const u = new URL(ref);
      if (u.host === req.get('host')) return res.redirect(u.pathname + u.search);
    } catch (e) {
      /* Referer hỏng: dùng trang dự phòng */
    }
  }
  res.redirect(fallback);
};
