// Ô tìm kiếm trang chủ: gửi tới trang tương ứng với tab đang chọn (Bán / Cho thuê / Dự án).
// Tự dựng URL (bỏ tham số "purpose" và giá trị rỗng) để địa chỉ gọn: /nha-dat-ban?province=ha-noi&keyword=...
(function () {
  var form = document.getElementById('home-search');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var purpose = form.querySelector('input[name="purpose"]:checked');
    var qs = new URLSearchParams();
    ['keyword', 'province', 'propertyType', 'floors'].forEach(function (name) {
      var el = form.elements[name];
      // Trang dự án chưa có bộ lọc "loại nhà đất" hay "số tầng" của tin đăng
      if (!el || ((name === 'propertyType' || name === 'floors') && purpose.value === 'project')) return;
      var v = el.value.trim();
      if (v) qs.set(name, v);
    });
    var s = qs.toString();
    window.location.href = purpose.getAttribute('data-action') + (s ? '?' + s : '');
  });
})();
