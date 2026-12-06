// Kết nối MongoDB Atlas bằng Mongoose. URL lấy từ .env (MONGODB_URL), không hardcode.
// Cache promise kết nối để môi trường serverless (Vercel) tái dùng giữa các lần gọi, không mở lại mỗi request.
const mongoose = require('mongoose');

let connecting = null;

module.exports.connect = async () => {
  if (!process.env.MONGODB_URL) {
    throw new Error('Thiếu MONGODB_URL trong file .env');
  }
  // Đã kết nối thì dùng lại luôn
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  // Đang kết nối thì chờ chung một promise (tránh mở nhiều kết nối song song)
  if (connecting) return connecting;
  connecting = mongoose
    .connect(process.env.MONGODB_URL, { serverSelectionTimeoutMS: 15000 })
    .then((m) => {
      console.log(`Đã kết nối MongoDB (database: ${mongoose.connection.name})`);
      return m;
    })
    .catch((err) => {
      connecting = null; // cho phép thử lại ở request sau nếu lần này lỗi
      throw err;
    });
  return connecting;
};
