// Điểm khởi động của app: cấu hình bảo mật, session, view engine, static, routes, 404 và xử lý lỗi.
require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const methodOverride = require('method-override');
const flash = require('connect-flash');

const clientRoutes = require('./routes/client/index.route');
const sellerRoutes = require('./routes/seller/index.route');
const adminRoutes  = require('./routes/admin/index.route');
const system = require('./config/system');
const sellerService = require('./services/seller.service');
const commonMiddleware = require('./middlewares/client/common.middleware');
const csrf = require('./middlewares/client/csrf.middleware');
const sessionSave = require('./middlewares/client/session-save.middleware');
const { loadUser } = require('./middlewares/client/auth.middleware');
const sessionConfig = require('./config/session');
const format = require('./helper/format');
const database = require('./config/database');

const app = express();
const port = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Chạy sau proxy (Render, Nginx...) thì cần tin header X-Forwarded-* để cookie secure và giới hạn tần suất theo IP thật
if (isProd) app.set('trust proxy', 1);

// Pug là view engine duy nhất (không dùng .html)
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// Helper định dạng (giá, diện tích, thời gian) dùng được trong mọi file Pug: format.formatPrice(...)
app.locals.format = format;
// buildUrl(basePath, params, override): dựng URL giữ nguyên bộ lọc, dùng cho phân trang và link lọc
app.locals.buildUrl = require('./helper/pagination').buildUrl;
// Header bảo mật (helmet) + CSP: chỉ cho phép script của chính site; ảnh từ Unsplash/Cloudinary; font Google
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://cdnjs.cloudflare.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
        imgSrc: ["'self'", 'data:', 'https://images.unsplash.com', 'https://res.cloudinary.com', 'https://server.arcgisonline.com', 'https://img.vietqr.io'],
        connectSrc: ["'self'", 'https://nominatim.openstreetmap.org'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'self'"],
        upgradeInsecureRequests: isProd ? [] : null, // local chạy http nên không ép https
      },
    },
    referrerPolicy: { policy: 'same-origin' }, // chỉ gửi Referer trong cùng site (để redirect quay lại trang trước), không lộ ra ngoài
    strictTransportSecurity: isProd,
    crossOriginEmbedderPolicy: false,
  })
);

// File tĩnh (css, js, ảnh, favicon) nằm trong public/ — đặt TRƯỚC session để tải file tĩnh không tạo session
app.use(express.static(path.join(__dirname, 'public')));
// TinyMCE self-hosted: serve từ node_modules/tinymce tại /tinymce/
app.use('/tinymce', express.static(path.join(__dirname, 'node_modules', 'tinymce')));

app.use(cookieParser());
// Admin cần body limit lớn hơn (500kb) cho TinyMCE HTML; đặt TRƯỚC global (20kb)
// body-parser bỏ qua request đã được parse (req._body === true), không parse 2 lần
app.use('/admin', express.urlencoded({ extended: false, limit: '500kb' }));
app.use('/admin', express.json({ limit: '500kb' }));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use(express.json({ limit: '20kb' }));
app.use(methodOverride('_method')); // form HTML chỉ có GET/POST: ?_method=PATCH|DELETE để dùng các method khác

// Đảm bảo đã kết nối MongoDB trước khi xử lý request (cần cho serverless như Vercel, nơi không có
// bước connect lúc khởi động). Đặt sau static để tải file tĩnh không phải chờ DB. Kết nối được cache.
app.use(async (req, res, next) => {
  try { await database.connect(); next(); } catch (e) { next(e); }
});

app.use(sessionConfig());
app.use(flash());
app.use(sessionSave); // lưu session xong rồi mới redirect (tránh mất thông báo flash)
app.use(loadUser);
app.use(commonMiddleware);
app.use(csrf); // sau commonMiddleware để trang lỗi 403 vẫn có menu
app.use(system.prefixAdmin,  adminRoutes);  // admin: /admin/*
app.use(system.prefixSeller, sellerRoutes); // kênh người bán: /nguoi-ban/*
app.use('/', clientRoutes);

// Bảo trì định kỳ qua Vercel Cron (serverless không chạy setInterval được).
// Bảo vệ bằng CRON_SECRET: Vercel tự gửi header "Authorization: Bearer <CRON_SECRET>".
app.get('/internal/maintenance', async (req, res) => {
  const secret = process.env.CRON_SECRET;
  const sent = (req.get('authorization') || '').replace(/^Bearer\s+/i, '') || req.query.key;
  if (!secret || sent !== secret) return res.status(401).json({ message: 'Unauthorized' });
  try {
    await sellerService.runMaintenance();
    res.json({ ok: true, at: new Date().toISOString() });
  } catch (e) {
    console.error('[Bảo trì]', e.message);
    res.status(500).json({ ok: false });
  }
});

// 404: không có route nào khớp
app.use((req, res) => {
  res.status(404).render('client/pages/errors/error', {
    pageTitle: 'Không tìm thấy trang | Nhà Việt',
    status: 404,
    heading: 'Không tìm thấy trang',
    message: 'Trang bạn tìm có thể đã bị xóa hoặc đường dẫn chưa đúng. Hãy thử tìm kiếm hoặc quay về trang chủ.',
  });
});

// 500: lỗi không lường trước. Không hiện chi tiết kỹ thuật cho người dùng, chỉ log ở server.
// Express 5 tự chuyển lỗi của handler async vào đây.
app.use((err, req, res, next) => {
  // CastError: ObjectId không hợp lệ trong param → xem như 404 (ví dụ /tin/abc-sai)
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    return res.status(404).render('client/pages/errors/error', {
      pageTitle: 'Không tìm thấy trang | Nhà Việt',
      status: 404,
      heading: 'Không tìm thấy trang',
      message: 'Trang bạn tìm có thể đã bị xóa hoặc đường dẫn chưa đúng.',
    });
  }
  console.error('[Lỗi server]', err.message);
  res.status(err.status || 500).render('client/pages/errors/error', {
    pageTitle: 'Có lỗi xảy ra | Nhà Việt',
    status: err.status || 500,
    heading: 'Có lỗi xảy ra',
    message: 'Hệ thống đang gặp sự cố. Bạn vui lòng thử lại sau ít phút.',
  });
});

// Chạy server liên tục (local, Render, Railway): kết nối DB, chạy bảo trì định kỳ rồi lắng nghe cổng.
// Trên serverless (Vercel) file này được import nên require.main !== module -> chỉ export app, không listen.
if (require.main === module) {
  database
    .connect()
    .then(() => {
      // Bảo trì định kỳ: tin hết hạn -> expired, tin hẹn giờ đến giờ -> active (lúc khởi động và mỗi 10 phút)
      const maintain = () => sellerService.runMaintenance().catch((e) => console.error('[Bảo trì]', e.message));
      maintain();
      setInterval(maintain, 10 * 60 * 1000).unref();
      app.listen(port, () => console.log('Nhà Việt đang chạy tại http://localhost:' + port));
    })
    .catch((err) => {
      console.error('Không kết nối được MongoDB:', err.message);
      process.exit(1);
    });
}

module.exports = app;
