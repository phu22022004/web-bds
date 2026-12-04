// Công cụ tính khoản vay mua nhà (công thức niên kim: trả đều mỗi tháng). Tính hoàn toàn trên trình duyệt.
(function () {
  var form = document.getElementById('loan-form');
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var money = function (vnd) { return Math.round(vnd).toLocaleString('vi-VN') + ' đ'; };

  // Kiểm tra từng ô, báo lỗi bằng tiếng Việt nói rõ cách sửa
  function validate() {
    var rules = [
      ['loan-amount', 1, 1000000, 'Nhập số tiền vay lớn hơn 0 (đơn vị: triệu đồng)'],
      ['loan-rate', 0.1, 30, 'Lãi suất phải từ 0,1 đến 30 (%/năm)'],
      ['loan-years', 1, 35, 'Thời hạn vay phải từ 1 đến 35 năm'],
    ];
    var ok = true;
    rules.forEach(function (r) {
      var input = $(r[0]);
      var v = parseFloat(input.value);
      var bad = !isFinite(v) || v < r[1] || v > r[2];
      form.querySelector('[data-error-for="' + r[0] + '"]').textContent = bad ? r[3] : '';
      input.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad) ok = false;
    });
    return ok;
  }

  function calculate() {
    if (!validate()) return;
    var principal = parseFloat($('loan-amount').value) * 1e6; // triệu -> đồng
    var monthlyRate = parseFloat($('loan-rate').value) / 100 / 12;
    var months = parseInt($('loan-years').value, 10) * 12;
    var monthly = principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months));
    var total = monthly * months;
    $('loan-monthly').textContent = money(monthly);
    $('loan-interest').textContent = money(total - principal);
    $('loan-total').textContent = money(total);
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); calculate(); });
  form.addEventListener('input', function (e) { if (e.target.matches('input')) validate(); });
  calculate();
})();
