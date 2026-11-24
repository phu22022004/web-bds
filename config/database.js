// Kết nối MongoDB Atlas bằng Mongoose. URL lấy từ .env (MONGODB_URL), không hardcode.
const mongoose = require('mongoose');

module.exports.connect = async () => {
  if (!process.env.MONGODB_URL) {
    throw new Error('Thiếu MONGODB_URL trong file .env');
  }
  await mongoose.connect(process.env.MONGODB_URL, { serverSelectionTimeoutMS: 15000 });
  console.log(`Đã kết nối MongoDB (database: ${mongoose.connection.name})`);
};
