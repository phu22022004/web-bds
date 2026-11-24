// Kênh người bán: menu thao tác trên từng tin, hộp thoại xác nhận (tự làm, không dùng confirm() của trình duyệt), khóa nút khi gửi form.
(function () {
  // ---------------- Menu thao tác (<details>): đóng khi bấm ra ngoài hoặc nhấn Esc ----------------
  var menus = document.querySelectorAll('details.action-menu');
  document.addEventListener('click', function (e) {
    menus.forEach(function (m) { if (!m.contains(e.target)) m.removeAttribute('open'); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') menus.forEach(function (m) { m.removeAttribute('open'); });
  });

  // ---------------- Hộp thoại xác nhận ----------------
  var modal = document.getElementById('confirm-modal');
  var dialog = modal && modal.querySelector('.modal-dialog');
  var okBtn = document.getElementById('confirm-ok');
  var pendingForm = null;
  var lastFocus = null;

  function openModal(form) {
    pendingForm = form;
    lastFocus = document.activeElement;
    document.getElementById('confirm-title').textContent = form.getAttribute('data-confirm-title') || 'Xác nhận';
    document.getElementById('confirm-text').textContent = form.getAttribute('data-confirm-text') || '';
    okBtn.textContent = form.getAttribute('data-confirm-label') || 'Xác nhận';
    modal.hidden = false;
    document.body.classList.add('modal-open');
    okBtn.focus();
  }
  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    pendingForm = null;
    if (lastFocus) lastFocus.focus();
  }

  if (modal) {
    // Bắt submit của các form cần xác nhận
    document.addEventListener('submit', function (e) {
      var form = e.target;
      if (form.hasAttribute('data-confirm-title') && !form.dataset.confirmed) {
        e.preventDefault();
        openModal(form);
      }
    });
    okBtn.addEventListener('click', function () {
      var form = pendingForm;
      if (!form) return;
      form.dataset.confirmed = '1';
      okBtn.disabled = true; // tránh bấm hai lần
      form.submit();
    });
    modal.querySelectorAll('[data-modal-close]').forEach(function (el) { el.addEventListener('click', closeModal); });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') closeModal();
      // Giữ con trỏ bàn phím trong hộp thoại (focus trap)
      if (e.key === 'Tab') {
        var f = dialog.querySelectorAll('button:not([disabled])');
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  // ---------------- Khóa nút khi đang gửi form thường (tránh bấm hai lần) ----------------
  document.querySelectorAll('form.s-form').forEach(function (form) {
    form.addEventListener('submit', function () {
      var b = form.querySelector('button[type="submit"]');
      if (b) { b.disabled = true; b.textContent = 'Đang lưu...'; }
    });
  });
  window.addEventListener('pageshow', function () {
    document.querySelectorAll('form.s-form button[type="submit"]').forEach(function (b) { b.disabled = false; });
    if (okBtn) okBtn.disabled = false;
  });
})();
