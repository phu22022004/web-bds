// Animation xuất hiện khi cuộn (Quy tắc 2). JS thuần + IntersectionObserver, không dùng thư viện.
// Dùng: data-reveal="fade-up|fade|zoom-in|slide-left|slide-right" trên phần tử,
//       data-reveal-stagger trên container (các con hiện lần lượt, trễ 80ms/phần tử, tối đa 6 nấc),
//       data-reveal-now cho hero (animate ngay khi tải trang, không chờ cuộn).
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Không hỗ trợ IntersectionObserver hoặc người dùng chọn giảm chuyển động -> hiện luôn, không animation
  if (!('IntersectionObserver' in window) || reduce) {
    root.classList.remove('js');
    window.__revealReady = true;
    return;
  }

  var STAGGER_MS = 80;
  var MAX_STEPS = 5; // phần tử thứ 6 trở đi dùng chung mức trễ cuối
  var DURATION_MS = 600;

  function show(el) {
    if (el.hasAttribute('data-reveal-stagger')) {
      Array.prototype.forEach.call(el.children, function (child, i) {
        child.style.setProperty('--reveal-delay', Math.min(i, MAX_STEPS) * STAGGER_MS + 'ms');
      });
    }
    el.classList.add('is-revealed');
    // Chạy xong thì gỡ trạng thái ẩn/transition để hiệu ứng hover của card hoạt động bình thường
    setTimeout(function () { el.classList.add('is-done'); }, DURATION_MS + MAX_STEPS * STAGGER_MS + 100);
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      show(entry.target);
      observer.unobserve(entry.target); // chỉ animate một lần
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });

  document.querySelectorAll('[data-reveal], [data-reveal-stagger]').forEach(function (el) {
    if (el.hasAttribute('data-reveal-now')) {
      // Đợi 2 frame để trạng thái ẩn được vẽ trước, transition mới chạy
      requestAnimationFrame(function () { requestAnimationFrame(function () { show(el); }); });
    } else {
      observer.observe(el);
    }
  });

  window.__revealReady = true;
})();
