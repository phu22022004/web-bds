// Đổi ô "Sắp xếp" thì tải lại trang với ?sort=... (giữ nguyên bộ lọc khác, về trang 1). Trạng thái nằm trên URL.
document.querySelectorAll('[data-sort-select]').forEach(function (select) {
  select.addEventListener('change', function () {
    var url = new URL(window.location.href);
    if (select.value === 'newest') url.searchParams.delete('sort');
    else url.searchParams.set('sort', select.value);
    url.searchParams.delete('page');
    window.location.href = url.toString();
  });
});
