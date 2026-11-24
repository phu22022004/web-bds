// Điểm khởi động của app: cấu hình view engine, static, routes, 404 và xử lý lỗi.
require('dotenv').config();
const path = require('path');
const express = require('express');

const clientRoutes = require('./routes/client/index.route');
const commonMiddleware = require('./middlewares/client/common.middleware');
const format = require('./helper/format');
const database = require('./config/database');

const app = express();
const port = process.env.PORT || 3000;

// Pug là view engine duy nhất (không dùng .html)
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// Helper định dạng (giá, diện tích, thời gian) dùng được trong mọi file Pug: format.formatPrice(...)
app.locals.format = format;
// buildUrl(basePath, params, override): dựng URL giữ nguyên bộ lọc, dùng cho phân trang và link lọc
app.locals.buildUrl = require('./helper/pagination').buildUrl;

// File tĩnh (css, js, ảnh, favicon) nằm trong public/
app.use(express.static(path.join(__dirname, 'public')));

app.use(commonMiddleware);
app.use('/', clientRoutes);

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
  console.error('[Lỗi server]', err.message);
  res.status(500).render('client/pages/errors/error', {
    pageTitle: 'Có lỗi xảy ra | Nhà Việt',
    status: 500,
    heading: 'Có lỗi xảy ra',
    message: 'Hệ thống đang gặp sự cố. Bạn vui lòng thử lại sau ít phút.',
  });
});

// Kết nối MongoDB xong mới nhận request
database
  .connect()
  .then(() => app.listen(port, () => console.log('Nhà Việt đang chạy tại http://localhost:' + port)))
  .catch((err) => {
    console.error('Không kết nối được MongoDB:', err.message);
    process.exit(1);
  });
