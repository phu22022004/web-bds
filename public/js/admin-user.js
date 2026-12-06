(function () {
  'use strict';
  var csrfMeta = document.querySelector('meta[name="csrf-token"]');
  var csrf = csrfMeta ? csrfMeta.content : '';
  var jsonHeaders = { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-Token': csrf };

  document.querySelectorAll('.js-toggle-block').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var action = btn.dataset.status === 'blocked' ? 'Mở khóa' : 'Khóa';
      if (!confirm(action + ' tài khoản này?')) return;
      btn.disabled = true;
      fetch('/admin/nguoi-dung/' + btn.dataset.id, {
        method: 'PATCH', headers: jsonHeaders, body: JSON.stringify({})
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (res.ok) { location.reload(); }
          else { alert(res.data.message || 'Lỗi.'); btn.disabled = false; }
        })
        .catch(function (err) { alert('Lỗi: ' + err.message); btn.disabled = false; });
    });
  });
}());
