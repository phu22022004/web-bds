(function () {
  'use strict';
  var list = document.getElementById('adminImageList');
  var keptInput = document.getElementById('keptImages');
  var removedInput = document.getElementById('removedImages');
  if (!list || !keptInput) return;

  var kept = JSON.parse(keptInput.value || '[]');
  var removed = [];

  list.addEventListener('click', function (e) {
    var btn = e.target.closest('.admin-image-remove');
    if (!btn) return;
    var item = btn.closest('.admin-image-item');
    var src = item.dataset.src;
    if (src) { kept = kept.filter(function (u) { return u !== src; }); removed.push(src); }
    keptInput.value = JSON.stringify(kept);
    removedInput.value = JSON.stringify(removed);
    item.remove();
  });

  var imgInput = document.getElementById('projectImages');
  if (imgInput) {
    imgInput.addEventListener('change', function (e) {
      Array.from(e.target.files).forEach(function (f) {
        var reader = new FileReader();
        reader.onload = function (ev) {
          var div = document.createElement('div');
          div.className = 'admin-image-item admin-image-new';
          div.innerHTML = '<img src="' + ev.target.result + '" width="120" height="90" loading="lazy"><button class="admin-image-remove" type="button" aria-label="Xóa ảnh">\xd7</button>';
          list.appendChild(div);
        };
        reader.readAsDataURL(f);
      });
    });
  }
}());
