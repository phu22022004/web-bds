// CÔNG CỤ DEV (tạm thời): duyệt hoặc từ chối tin đang chờ duyệt, để thử kênh người bán khi chưa có trang admin (GĐ5 sẽ thay thế).
// Dùng:  npm run approve -- NV310001            (duyệt: hiển thị ngay, hết hạn sau 30 ngày; tin hẹn giờ thì thành "chờ hiển thị")
//        npm run approve -- NV310001 --reject="Ảnh mờ, vui lòng chụp lại"
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Listing = require('../models/listing.model');

const code = (process.argv[2] || '').toUpperCase();
const rejectArg = process.argv.find((a) => a.startsWith('--reject='));
if (!/^NV\d+$/.test(code)) { console.error('Cách dùng: npm run approve -- NV310001 [--reject="lý do"]'); process.exit(1); }

(async () => {
  await mongoose.connect(process.env.MONGODB_URL);
  const l = await Listing.findOne({ code, deleted: { $ne: true } });
  if (!l) { console.error('Không tìm thấy tin', code); process.exit(1); }
  if (rejectArg) {
    l.status = 'rejected';
    l.rejectReason = rejectArg.slice('--reject='.length) || 'Nội dung chưa phù hợp';
  } else {
    const now = new Date();
    l.status = l.publishAt && l.publishAt > now ? 'scheduled' : 'active';
    if (!l.expiresAt || l.expiresAt < now) l.expiresAt = new Date(now.getTime() + 30 * 86400000);
    l.rejectReason = undefined;
  }
  await l.save();
  console.log(`Tin ${code} -> ${l.status}${l.status === 'active' ? ` (hết hạn ${l.expiresAt.toLocaleDateString('vi-VN')}, xem tại /${l.purpose === 'sale' ? 'nha-dat-ban' : 'nha-dat-cho-thue'}/${l.slug})` : ''}`);
  await mongoose.disconnect();
})();
