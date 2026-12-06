// Script dùng chung mọi trang công khai: nút "Lên đầu trang", thông báo flash tự ẩn, lưu tin (trái tim).
(function () {
  // ----- Nút "Lên đầu trang" (hiện khi cuộn xuống quá 600px) -----
  var btn = document.getElementById('to-top');
  if (btn) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        btn.classList.toggle('show', window.scrollY > 600);
        ticking = false;
      });
    }, { passive: true });
    btn.addEventListener('click', function () {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  // ----- Thông báo flash: tự ẩn sau 4 giây, có nút đóng -----
  function dismiss(el) {
    el.classList.add('hide');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
  }
  function watch(el) {
    var timer = setTimeout(function () { dismiss(el); }, 4000);
    var close = el.querySelector('.flash-close');
    if (close) close.addEventListener('click', function () { clearTimeout(timer); dismiss(el); });
  }
  document.querySelectorAll('.flash').forEach(watch);

  // Hiện thông báo từ JS: window.NhaViet.toast('Đã lưu tin', 'success' | 'error')
  window.NhaViet = window.NhaViet || {};
  window.NhaViet.toast = function (message, type) {
    var stack = document.querySelector('.flash-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'flash-stack';
      stack.setAttribute('role', 'region');
      stack.setAttribute('aria-label', 'Thông báo');
      document.body.appendChild(stack);
    }
    var el = document.createElement('div');
    el.className = 'flash ' + (type || 'success');
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    var span = document.createElement('span');
    span.textContent = message; // textContent: không chèn HTML
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'flash-close';
    close.setAttribute('aria-label', 'Đóng thông báo');
    close.textContent = '×';
    el.appendChild(span);
    el.appendChild(close);
    stack.appendChild(el);
    watch(el);
  };

  // ----- Lưu tin: bấm trái tim -> POST /user/saved/:id -----
  var meta = document.querySelector('meta[name="csrf-token"]');
  var csrf = meta ? meta.getAttribute('content') : '';
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-save-id]');
    if (!b || b.disabled) return;
    e.preventDefault();
    b.disabled = true; // khóa nút khi đang gửi, tránh bấm hai lần
    fetch('/user/saved/' + encodeURIComponent(b.getAttribute('data-save-id')), {
      method: 'POST',
      headers: { Accept: 'application/json', 'X-CSRF-Token': csrf },
    })
      .then(function (r) { return r.json().then(function (data) { return { status: r.status, data: data }; }); })
      .then(function (res) {
        if (res.status === 401 && res.data.redirect) {
          // Chưa đăng nhập: sang trang đăng nhập, nhớ trang đang xem để quay lại sau khi đăng nhập
          window.location.href = res.data.redirect + '?next=' + encodeURIComponent(window.location.pathname + window.location.search);
          return;
        }
        if (res.status !== 200) throw new Error(res.data.message || 'Lỗi');
        b.classList.toggle('saved', res.data.saved);
        b.setAttribute('aria-pressed', String(res.data.saved));
        b.setAttribute('aria-label', res.data.saved ? 'Bỏ lưu tin' : 'Lưu tin');
        // Cập nhật text node nếu nút có text (trang chi tiết); card chỉ có SVG thì không ảnh hưởng
        b.childNodes.forEach(function (n) { if (n.nodeType === Node.TEXT_NODE && n.nodeValue.trim()) n.nodeValue = res.data.saved ? 'Đã lưu' : 'Lưu tin'; });
        window.NhaViet.toast(res.data.saved ? 'Đã lưu tin. Xem lại ở mục Tin đã lưu.' : 'Đã bỏ lưu tin.', 'success');
      })
      .catch(function () { window.NhaViet.toast('Không thể lưu tin lúc này. Vui lòng thử lại.', 'error'); })
      .then(function () { b.disabled = false; });
  });
})();
