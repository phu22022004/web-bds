(function () {
  'use strict';
  var csrfMeta = document.querySelector('meta[name="csrf-token"]');
  var csrf = csrfMeta ? csrfMeta.content : '';
  var jsonHeaders = { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-Token': csrf };

  function patchJSON(url, body) {
    return fetch(url, { method: 'PATCH', headers: jsonHeaders, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); });
  }

  var approveBtn = document.querySelector('.js-approve-detail');
  var rejectBtn = document.querySelector('.js-reject-detail');
  if (!approveBtn) return;
  var id = approveBtn.dataset.id;

  approveBtn.addEventListener('click', function () {
    if (!confirm('Duyệt tin này?')) return;
    approveBtn.disabled = true;
    patchJSON('/admin/tin-dang/' + id + '/duyet', {})
      .then(function (res) {
        alert(res.data.message || (res.ok ? 'Đã duyệt.' : 'Lỗi.'));
        if (res.ok) location.href = '/admin/tin-dang';
        else approveBtn.disabled = false;
      })
      .catch(function (err) { alert('Lỗi: ' + err.message); approveBtn.disabled = false; });
  });

  var modal = document.getElementById('rejectModalDetail');
  var textarea = document.getElementById('rejectReasonDetail');
  var errEl = document.getElementById('rejectReasonDetailError');
  var okBtn = document.getElementById('rejectDetailOk');
  var cancelBtn = document.getElementById('rejectDetailCancel');

  rejectBtn.addEventListener('click', function () { modal.hidden = false; textarea.focus(); });
  if (cancelBtn) cancelBtn.addEventListener('click', function () { modal.hidden = true; });
  if (okBtn) okBtn.addEventListener('click', function () {
    var reason = textarea.value.trim();
    if (!reason) { errEl.textContent = 'Vui lòng nhập lý do.'; return; }
    okBtn.disabled = true;
    patchJSON('/admin/tin-dang/' + id + '/tu-choi', { reason: reason })
      .then(function (res) {
        if (res.ok) { alert(res.data.message); location.href = '/admin/tin-dang'; }
        else { errEl.textContent = res.data.message || 'Lỗi.'; okBtn.disabled = false; }
      })
      .catch(function (err) { errEl.textContent = 'Lỗi: ' + err.message; okBtn.disabled = false; });
  });
}());
