// Cấu hình Cloudinary (lưu ảnh tin đăng trên đám mây). Khóa lấy từ .env, không hardcode.
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET,
  secure: true,
});

module.exports = cloudinary;
