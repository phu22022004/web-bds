// Nhận file ảnh gửi lên (multer, lưu tạm trong RAM rồi đẩy sang Cloudinary). Giới hạn dung lượng, số file và loại file.
// Lưu ý: kiểm tra Content-Type chỉ là lớp lọc đầu; controller còn kiểm tra "chữ ký" thật của file (xem services/upload.service.js).
const multer = require('multer');

const MAX_FILE_MB = 5;
const MAX_FILES = 20; // tối đa của gói Kim Cương

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: MAX_FILES, fields: 5 },
  fileFilter: (req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});

// Bọc multer để trả lỗi JSON tiếng Việt thay vì làm sập request
module.exports.images = (req, res, next) => {
  uploader.array('files', MAX_FILES)(req, res, (err) => {
    if (!err) return next();
    const messages = {
      LIMIT_FILE_SIZE: `Mỗi ảnh tối đa ${MAX_FILE_MB}MB. Hãy chọn ảnh nhỏ hơn.`,
      LIMIT_FILE_COUNT: `Mỗi lần chỉ tải tối đa ${MAX_FILES} ảnh.`,
      LIMIT_UNEXPECTED_FILE: 'Dữ liệu tải lên không hợp lệ.',
    };
    res.status(400).json({ message: messages[err.code] || 'Không đọc được file tải lên. Vui lòng thử lại.' });
  });
};

module.exports.MAX_FILE_MB = MAX_FILE_MB;
