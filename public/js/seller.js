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

  // Đặt số badge chuông theo giá trị server trả về (0 thì ẩn badge)
  function setBellBadge(n) {
    var badge = document.querySelector('#bell-btn .bell-badge');
    if (n > 0) {
      var text = n > 9 ? '9+' : String(n);
      if (badge) badge.textContent = text;
      else if (bellBtn) {
        var nb = document.createElement('span');
        nb.className = 'bell-badge';
        nb.textContent = text;
        bellBtn.appendChild(nb);
      }
    } else if (badge) {
      badge.remove();
    }
  }

  // Hiện toast cho 1 thông báo theo loại
  function notifyToast(item) {
    var d = item.data || {};
    if (item.type === 'listing_approved') showSellerToast('Tin "' + (d.code || d.title || '') + '" đã được duyệt và đang hiển thị!', 'success');
    else if (item.type === 'listing_rejected') showSellerToast('Tin "' + (d.code || d.title || '') + '" bị từ chối: ' + (d.reason || ''), 'danger');
    else if (item.type === 'new_lead') showSellerToast('Khách hàng mới liên hệ về tin ' + (d.listingCode || ''), 'info');
  }

  // ---------------- Polling thông báo (thay SSE để chạy được trên serverless/Vercel) ----------------
  // Chỉ hiện thông báo phát sinh SAU khi mở trang; mỗi lần poll cập nhật lại badge theo server.
  var notiSince = new Date().toISOString();
  function pollNotifications() {
    fetch('/nguoi-ban/thong-bao?since=' + encodeURIComponent(notiSince), { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        if (!res) return;
        if (res.items && res.items.length) {
          res.items.forEach(notifyToast);
          notiSince = res.items[res.items.length - 1].createdAt;
        }
        if (typeof res.attention === 'number') setBellBadge(res.attention);
      })
      .catch(function () {});
  }
  setInterval(pollNotifications, 30000);
})();
