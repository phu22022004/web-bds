// Chạy ngay trong <head> (đồng bộ): đánh dấu trang có JS để CSS mới ẩn phần tử chờ animation (progressive enhancement).
// Nếu reveal.js không chạy được sau 3 giây thì gỡ class "js" để nội dung luôn hiện.
document.documentElement.classList.add('js');
setTimeout(function () {
  if (!window.__revealReady) document.documentElement.classList.remove('js');
}, 3000);
