(function () {
  'use strict';
  var csrfMeta = document.querySelector('meta[name="csrf-token"]');
  var csrf = csrfMeta ? csrfMeta.content : '';
  var jsonHeaders = { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-Token': csrf };

  function patchJSON(url, body) {
    return fetch(url, { method: 'PATCH', headers: jsonHeaders, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().then(function (d) { return { ok: r.ok, data: d }; });
      });
  }

  // ---- Duyệt tin ----
  document.querySelectorAll('.js-approve').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.dataset.id;
      if (!confirm('Duyệt tin này? Tin sẽ hiển thị ngay cho người xem.')) return;
      btn.disabled = true;
      patchJSON('/admin/tin-dang/' + id + '/duyet', {})
        .then(function (res) {
          alert(res.data.message || (res.ok ? 'Đã duyệt.' : 'Lỗi không xác định.'));
          if (res.ok) { location.reload(); } else { btn.disabled = false; }
        })
        .catch(function (err) { alert('Lỗi kết nối: ' + err.message); btn.disabled = false; });
    });
  });

  // ---- Từ chối tin ----
  var rejectId = null;
  var modal = document.getElementById('rejectModal');
  var textarea = document.getElementById('rejectReason');
  var errEl = document.getElementById('rejectReasonError');
  var okBtn = document.getElementById('rejectOk');
  var cancelBtn = document.getElementById('rejectCancel');

  document.querySelectorAll('.js-reject').forEach(function (btn) {
    btn.addEventListener('click', function () {
      rejectId = btn.dataset.id;
      textarea.value = '';
      errEl.textContent = '';
      modal.hidden = false;
      textarea.focus();
    });
  });

  if (cancelBtn) cancelBtn.addEventListener('click', function () { modal.hidden = true; });
  if (okBtn) okBtn.addEventListener('click', function () {
    var reason = textarea.value.trim();
    if (!reason) { errEl.textContent = 'Vui lòng nhập lý do.'; return; }
    okBtn.disabled = true;
    patchJSON('/admin/tin-dang/' + rejectId + '/tu-choi', { reason: reason })
      .then(function (res) {
        if (res.ok) { modal.hidden = true; alert(res.data.message); location.reload(); }
        else { errEl.textContent = res.data.message || 'Lỗi.'; okBtn.disabled = false; }
      })
      .catch(function (err) { errEl.textContent = 'Lỗi kết nối: ' + err.message; okBtn.disabled = false; });
  });
}());
