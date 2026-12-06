// [GET] /nguoi-ban/events — SSE stream cho kênh người bán.
// Trình duyệt giữ kết nối mở; server push event khi có duyệt/từ chối tin hoặc lead mới.
const sse = require('../../services/sse.service');

module.exports.stream = function (req, res) {
  // Header bắt buộc cho SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // tắt buffer của Nginx/proxy
  res.flushHeaders();

  const userId = String(res.locals.currentUser.id);
  sse.add(userId, res);

  // Ping mỗi 25 giây để giữ kết nối qua proxy/load balancer
  const ping = setInterval(function () {
    try { res.write(':ping\n\n'); } catch (e) { clearInterval(ping); }
  }, 25000);

  // Gửi event "connected" để client biết stream đã sẵn sàng
  res.write('event: connected\ndata: {"ok":true}\n\n');

  req.on('close', function () {
    clearInterval(ping);
    sse.remove(userId, res);
  });
};
