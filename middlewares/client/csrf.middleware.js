// Chống CSRF bằng "double submit cookie".
// CSRF = trang xấu lén gửi form tới Nhà Việt bằng tài khoản đang đăng nhập của bạn.
// Cách chặn: server đặt 1 cookie ngẫu nhiên và nhúng cùng giá trị vào form (input ẩn _csrf) hoặc header X-CSRF-Token.
// Trang xấu không đọc được cookie của ta nên không thể gửi kèm giá trị khớp.
const crypto = require('crypto');

const COOKIE = 'nhaviet.csrf';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const same = (a, b) => {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
};

module.exports = (req, res, next) => {
  let token = req.cookies && req.cookies[COOKIE];
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    token = crypto.randomBytes(32).toString('hex');
    res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
  }
  res.locals.csrfToken = token; // dùng trong Pug: input(type="hidden" name="_csrf" value=csrfToken)

  if (SAFE_METHODS.has(req.method)) return next();
  const sent = (req.body && req.body._csrf) || req.get('x-csrf-token');
  if (same(sent, token)) return next();

  const wantsJson = req.get('accept') && req.get('accept').includes('application/json');
  if (wantsJson) return res.status(403).json({ message: 'Phiên làm việc đã hết hạn. Vui lòng tải lại trang.' });
  res.status(403).render('client/pages/errors/error', {
    pageTitle: 'Phiên làm việc đã hết hạn | Nhà Việt',
    status: 403,
    heading: 'Phiên làm việc đã hết hạn',
    message: 'Biểu mẫu bạn gửi không còn hợp lệ. Vui lòng tải lại trang rồi thử lại.',
  });
};
