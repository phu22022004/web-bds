/* Admin panel JS — flash auto-hide, confirm modal, sidebar toggle */
(function () {
  'use strict';

  /* ---- Flash auto-hide ---- */
  document.querySelectorAll('.admin-flash-item').forEach(function (el) {
    setTimeout(function () {
      el.style.transition = 'opacity .3s';
      el.style.opacity = '0';
      setTimeout(function () { el.remove(); }, 320);
    }, 5000);

    var btn = el.querySelector('.flash-close');
    if (btn) btn.addEventListener('click', function () { el.remove(); });
  });

  /* ---- Confirm modal ---- */
  var modal = document.getElementById('confirmModal');
  if (modal) {
    var titleEl  = modal.querySelector('[data-modal-title]');
    var bodyEl   = modal.querySelector('[data-modal-body]');
    var okBtn    = modal.querySelector('[data-modal-ok]');
    var cancelBtn = modal.querySelector('[data-modal-cancel]');

    function openModal(title, body, action, method) {
      if (titleEl) titleEl.textContent = title || 'Xác nhận';
      if (bodyEl)  bodyEl.textContent  = body  || '';
      okBtn.dataset.action = action;
      okBtn.dataset.method = method || 'DELETE';
      modal.removeAttribute('hidden');
      okBtn.focus();
    }

    function closeModal() { modal.setAttribute('hidden', ''); }

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-confirm-action]');
      if (trigger) {
        e.preventDefault();
        openModal(
          trigger.dataset.confirmTitle,
          trigger.dataset.confirmBody,
          trigger.dataset.confirmAction,
          trigger.dataset.confirmMethod
        );
      }
    });

    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

    okBtn.addEventListener('click', function () {
      var action = okBtn.dataset.action;
      var method = okBtn.dataset.method || 'DELETE';
      var csrf   = document.querySelector('meta[name="csrf-token"]');

      var form = document.createElement('form');
      form.method = 'POST';
      form.action = action;

      var methodInput = document.createElement('input');
      methodInput.type  = 'hidden';
      methodInput.name  = '_method';
      methodInput.value = method;
      form.appendChild(methodInput);

      if (csrf) {
        var csrfInput = document.createElement('input');
        csrfInput.type  = 'hidden';
        csrfInput.name  = '_csrf';
        csrfInput.value = csrf.content;
        form.appendChild(csrfInput);
      }

      document.body.appendChild(form);
      form.submit();
    });
  }

  /* ---- Sidebar mobile toggle ---- */
  var menuBtn = document.getElementById('menuToggle');
  var sidebar = document.querySelector('.admin-sidebar');

  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', function () {
      sidebar.classList.toggle('open');
    });

    document.addEventListener('click', function (e) {
      if (sidebar.classList.contains('open') &&
          !sidebar.contains(e.target) &&
          e.target !== menuBtn) {
        sidebar.classList.remove('open');
      }
    });
  }

  /* ---- Active nav item ---- */
  var path = window.location.pathname;
  document.querySelectorAll('.admin-nav-item').forEach(function (a) {
    var href = a.getAttribute('href');
    if (href && href !== '/admin' && path.startsWith(href)) {
      a.classList.add('active');
    } else if (href === '/admin' && (path === '/admin' || path === '/admin/')) {
      a.classList.add('active');
    }
  });
}());
