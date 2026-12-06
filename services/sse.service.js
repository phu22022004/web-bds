// Server-Sent Events: quản lý kết nối và gửi event theo userId.
// Mỗi userId có thể mở nhiều tab → dùng Set để giữ nhiều response.

const clients = new Map(); // Map<userId:string, Set<res>>

function add(userId, res) {
  const id = String(userId);
  if (!clients.has(id)) clients.set(id, new Set());
  clients.get(id).add(res);
}

function remove(userId, res) {
  const id = String(userId);
  const set = clients.get(id);
  if (!set) return;
  set.delete(res);
  if (!set.size) clients.delete(id);
}

// Gửi event tới tất cả tab của một người dùng
function send(userId, event, data) {
  const set = clients.get(String(userId));
  if (!set || !set.size) return;
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  set.forEach(function (res) {
    try { res.write(msg); } catch (e) { /* tab đã đóng */ }
  });
}

module.exports = { add, remove, send };
