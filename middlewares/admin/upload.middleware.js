// Nhận file ảnh tải lên từ form admin (multer lưu tạm RAM, controller đẩy lên Cloudinary).
const multer = require('multer');

const MAX_FILE_MB = 5;
const accept = ['image/jpeg', 'image/png', 'image/webp'];

const makeUploader = (fieldName, maxCount) => {
  const u = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: maxCount },
    fileFilter: (req, file, cb) => cb(null, accept.includes(file.mimetype)),
  });
  return (req, res, next) => {
    const handler = maxCount === 1 ? u.single(fieldName) : u.array(fieldName, maxCount);
    handler(req, res, (err) => {
      if (!err) return next();
      const msg = err.code === 'LIMIT_FILE_SIZE'
        ? `Mỗi ảnh tối đa ${MAX_FILE_MB}MB.`
        : err.code === 'LIMIT_FILE_COUNT' ? `Tối đa ${maxCount} ảnh.`
        : 'Không đọc được file tải lên.';
      res.status(400).json({ message: msg });
    });
  };
};

// 1 ảnh (thumbnail tin tức, ảnh đơn trong TinyMCE)
module.exports.single = makeUploader('image', 1);
// Nhiều ảnh (gallery dự án, tối đa 10)
module.exports.images = makeUploader('images', 10);
