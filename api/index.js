// Điểm vào cho Vercel serverless: tái dùng app Express đã cấu hình trong index.js.
// Mọi request được vercel.json điều hướng về đây; Express tự xử lý static, routes, 404.
module.exports = require('../index.js');
