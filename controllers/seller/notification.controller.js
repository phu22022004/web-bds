// [GET] /nguoi-ban/thong-bao?since=<ISO> — polling: trả thông báo mới + số badge chuông hiện tại.
// Thay cho SSE để chạy được trên serverless (Vercel). Client gọi định kỳ ~30s.
const notificationService = require('../../services/notification.service');
const sellerService = require('../../services/seller.service');

module.exports.poll = async (req, res) => {
  const userId = res.locals.currentUser.id;
  const [items, badges] = await Promise.all([
    notificationService.listSince(userId, req.query.since),
    sellerService.getBadges(userId),
  ]);
  res.json({ items, attention: badges.attention });
};
