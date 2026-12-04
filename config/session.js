// Cấu hình session: lưu ở MongoDB (collection "sessions") bằng connect-mongo, cookie httpOnly + sameSite.
// Giải thích: session là "phiên đăng nhập". Trình duyệt chỉ giữ một mã ngẫu nhiên trong cookie, dữ liệu thật nằm ở server (Mongo),
// nên khởi động lại server vẫn không bị đăng xuất.
const session = require('express-session');
const MongoStore = require('connect-mongo').default || require('connect-mongo');

const isProd = process.env.NODE_ENV === 'production';

module.exports = () => {
  if (!process.env.SESSION_SECRET) throw new Error('Thiếu SESSION_SECRET trong file .env');
  return session({
    name: 'nhaviet.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false, // chỉ tạo session khi thật sự cần (đăng nhập, flash), tránh rác trong DB
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URL,
      collectionName: 'sessions',
      ttl: 30 * 24 * 60 * 60, // dọn session cũ sau 30 ngày
      touchAfter: 24 * 3600, // chỉ ghi lại thời gian truy cập tối đa 1 lần/ngày
    }),
    cookie: {
      httpOnly: true, // JS trên trang không đọc được cookie -> chống đánh cắp qua XSS
      sameSite: 'lax', // không gửi cookie khi bị trang khác gọi ngầm -> giảm CSRF
      secure: isProd, // production chạy HTTPS thì chỉ gửi cookie qua HTTPS
      maxAge: undefined, // cookie phiên; nếu chọn "Ghi nhớ đăng nhập" sẽ đặt 30 ngày lúc đăng nhập
    },
  });
};
