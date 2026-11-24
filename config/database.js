// Kết nối MongoDB Atlas bằng Mongoose. URL lấy từ .env (MONGODB_URL), không hardcode.
const mongoose = require('mongoose');
const slugUpdater = require('mongoose-slug-updater');

// Plugin tạo slug tự động từ trường chỉ định (ví dụ title -> "can-ho-3-phong-ngu")
mongoose.plugin(slugUpdater);

module.exports.connect = async () => {
  if (!process.env.MONGODB_URL) {
    throw new Error('Thiếu MONGODB_URL trong file .env');
  }
  await mongoose.connect(process.env.MONGODB_URL, { serverSelectionTimeoutMS: 15000 });
  console.log(`Đã kết nối MongoDB (database: ${mongoose.connection.name})`);
};
