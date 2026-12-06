// Kênh người bán: menu thao tác trên từng tin, hộp thoại xác nhận (tự làm, không dùng confirm() của trình duyệt), khóa nút khi gửi form.
(function () {
  // ---------------- Dropdown chuông thông báo ----------------
  var bellBtn = document.getElementById('bell-btn');
  var bellDropdown = document.getElementById('bell-dropdown');
  if (bellBtn && bellDropdown) {
    bellBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !bellDropdown.hasAttribute('hidden');
      if (open) { bellDropdown.setAttribute('hidden', ''); bellBtn.setAttribute('aria-expanded', 'false'); }
      else { bellDropdown.removeAttribute('hidden'); bellBtn.setAttribute('aria-expanded', 'true'); }
    });
    document.addEventListener('click', function (e) {
      if (!bellBtn.contains(e.target) && !bellDropdown.contains(e.target)) {
        bellDropdown.setAttribute('hidden', ''); bellBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { bellDropdown.setAttribute('hidden', ''); bellBtn.setAttribute('aria-expanded', 'false'); }
    });
  }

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

  // ---------------- Toast thông báo ----------------
  function showSellerToast(msg, type) {
    var area = document.getElementById('s-toast-area');
    if (!area) {
      area = document.createElement('div');
      area.id = 's-toast-area';
      document.body.appendChild(area);
    }
    var t = document.createElement('div');
    t.className = 's-toast s-toast--' + (type || 'info');
    t.textContent = msg;
    area.appendChild(t);
    // Trigger reflow để animation chạy
    t.getBoundingClientRect();
    t.classList.add('s-toast--show');
    setTimeout(function () {
      t.classList.remove('s-toast--show');
      setTimeout(function () { t.remove(); }, 300);
    }, 4500);
  }

  // Tăng badge chuông +1
  function incrementBellBadge() {
    var badge = document.querySelector('#bell-btn .bell-badge');
    if (badge) {
      var n = parseInt(badge.textContent, 10) || 0;
      n++;
      badge.textContent = n > 9 ? '9+' : n;
    } else if (bellBtn) {
      var nb = document.createElement('span');
      nb.className = 'bell-badge';
      nb.textContent = '1';
      bellBtn.appendChild(nb);
    }
  }

  // ---------------- SSE: nhận thông báo real-time ----------------
  if (window.EventSource) {
    var es = new EventSource('/nguoi-ban/events');
    es.addEventListener('listing_approved', function (e) {
      var d = JSON.parse(e.data);
      showSellerToast('Tin "' + (d.code || d.title) + '" đã được duyệt và đang hiển thị!', 'success');
    });
    es.addEventListener('listing_rejected', function (e) {
      var d = JSON.parse(e.data);
      showSellerToast('Tin "' + (d.code || d.title) + '" bị từ chối: ' + (d.reason || ''), 'danger');
      incrementBellBadge();
    });
    es.addEventListener('new_lead', function (e) {
      var d = JSON.parse(e.data);
      showSellerToast('Khách hàng mới liên hệ về tin ' + (d.listingCode || ''), 'info');
      incrementBellBadge();
    });
    es.onerror = function () { es.close(); };
  }
})();
