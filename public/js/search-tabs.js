// Tab chuyển trang trong search panel: <button data-href="/duong-dan"> bấm vào thì chuyển trang.
// (Bản gốc dùng onclick inline; chuyển ra file riêng theo CLAUDE.md mục 6.)
document.addEventListener('click', function (e) {
  var btn = e.target.closest('[data-href]');
  if (btn) window.location.href = btn.getAttribute('data-href');
});
