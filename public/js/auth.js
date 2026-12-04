// Giao diện đăng nhập / đăng ký / quên mật khẩu.
// - Kiểm tra từng ô ngay khi rời ô (inline), cùng luật với server (server vẫn kiểm tra lại, không tin client).
// - Khóa nút khi đang gửi để tránh bấm hai lần. - Đổi tab đăng nhập/đăng ký và cập nhật URL.
(function () {
  var $ = function (id) { return document.getElementById(id); };

  // ---------------- Luật kiểm tra (trả về chuỗi lỗi, rỗng nếu hợp lệ) ----------------
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function phoneNorm(v) {
    var d = v.trim().replace(/[\s.\-()]/g, '');
    if (d.indexOf('+84') === 0) d = '0' + d.slice(3);
    else if (d.indexOf('84') === 0 && d.length === 11) d = '0' + d.slice(2);
    return d;
  }
  var RULES = {
    account: function (v) {
      v = v.trim();
      if (!v) return 'Vui lòng nhập email hoặc số điện thoại';
      var ok = v.indexOf('@') > -1 ? EMAIL_RE.test(v) : /^0\d{9}$/.test(phoneNorm(v));
      return ok ? '' : 'Hãy nhập email hợp lệ hoặc số điện thoại 10 chữ số';
    },
    'required-password': function (v) { return v ? '' : 'Vui lòng nhập mật khẩu'; },
    fullName: function (v) {
      v = v.trim();
      if (v.length < 2) return 'Vui lòng nhập họ và tên (ít nhất 2 ký tự)';
      return v.length > 60 ? 'Họ và tên không được dài quá 60 ký tự' : '';
    },
    phone: function (v) { return /^0\d{9}$/.test(phoneNorm(v)) ? '' : 'Số điện thoại phải có 10 chữ số, bắt đầu bằng số 0'; },
    email: function (v) { return EMAIL_RE.test(v.trim()) ? '' : 'Email chưa đúng định dạng, ví dụ: ten@gmail.com'; },
    password: function (v) {
      if (v.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự';
      return /[A-Za-z]/.test(v) && /\d/.test(v) ? '' : 'Mật khẩu cần có cả chữ và số';
    },
    otp: function (v) { return /^\d{6}$/.test(v.replace(/\s/g, '')) ? '' : 'Mã OTP gồm đúng 6 chữ số'; },
    confirm: function (v, form) {
      var pw = form.querySelector('input[data-rule="password"]');
      return pw && v === pw.value ? '' : 'Mật khẩu nhập lại chưa khớp';
    },
  };

  function setError(input, message) {
    var box = $(input.id + '-error');
    if (box) box.textContent = message;
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }
  function check(input) {
    var rule = RULES[input.getAttribute('data-rule')];
    if (!rule) return true;
    var msg = rule(input.value, input.form);
    setError(input, msg);
    return !msg;
  }

  document.querySelectorAll('form.auth-form').forEach(function (form) {
    var inputs = form.querySelectorAll('input[data-rule]');
    inputs.forEach(function (input) {
      // Báo lỗi khi rời ô; sau đó vừa gõ vừa cập nhật để lỗi biến mất ngay khi sửa đúng
      input.addEventListener('blur', function () { if (input.value) check(input); input.dataset.touched = '1'; });
      input.addEventListener('input', function () { if (input.dataset.touched || input.getAttribute('aria-invalid') === 'true') check(input); });
    });

    var terms = form.querySelector('#terms');
    var termsError = $('terms-error');
    function checkTerms() {
      if (!terms) return true;
      var ok = terms.checked;
      termsError.textContent = ok ? '' : 'Bạn cần đồng ý với Điều khoản dịch vụ để tiếp tục';
      return ok;
    }
    if (terms) terms.addEventListener('change', checkTerms);

    form.addEventListener('submit', function (e) {
      var firstBad = null;
      inputs.forEach(function (input) { if (!check(input) && !firstBad) firstBad = input; });
      if (!checkTerms() && !firstBad) firstBad = terms;
      if (firstBad) { e.preventDefault(); firstBad.focus(); return; }
      // Hợp lệ: khóa nút để tránh gửi hai lần, đổi chữ cho người dùng biết đang xử lý
      var btn = form.querySelector('.btn-submit');
      if (btn) {
        btn.disabled = true;
        var label = btn.querySelector('span');
        if (label && btn.dataset.loadingText) { btn.dataset.originalText = label.textContent; label.textContent = btn.dataset.loadingText; }
      }
    });
  });

  // Quay lại bằng nút Back của trình duyệt: trang có thể được khôi phục khi nút còn bị khóa -> mở khóa
  window.addEventListener('pageshow', function () {
    document.querySelectorAll('.btn-submit').forEach(function (btn) {
      btn.disabled = false;
      var label = btn.querySelector('span');
      if (label && btn.dataset.originalText) label.textContent = btn.dataset.originalText;
    });
  });

  // ---------------- Chuyển tab đăng nhập / đăng ký (chỉ có ở trang auth) ----------------
  var loginBtn = $('tab-login-btn');
  if (loginBtn) {
    var registerBtn = $('tab-register-btn');
    var switchTab = function (tab, pushUrl) {
      var isRegister = tab === 'register';
      loginBtn.classList.toggle('active', !isRegister);
      loginBtn.setAttribute('aria-selected', String(!isRegister));
      registerBtn.classList.toggle('active', isRegister);
      registerBtn.setAttribute('aria-selected', String(isRegister));
      $('pane-login').classList.toggle('active', !isRegister);
      $('pane-register').classList.toggle('active', isRegister);
      // Đổi URL (/user/login <-> /user/register, giữ ?next=) để F5 hoặc chia sẻ link vẫn đúng tab
      if (pushUrl) history.replaceState(null, '', (isRegister ? '/user/register' : '/user/login') + window.location.search);
      document.title = (isRegister ? 'Đăng ký' : 'Đăng nhập') + ' | Nhà Việt';
    };
    loginBtn.addEventListener('click', function () { switchTab('login', true); });
    registerBtn.addEventListener('click', function () { switchTab('register', true); });
    document.querySelectorAll('[data-switch-tab]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); switchTab(a.getAttribute('data-switch-tab'), true); });
    });
  }

  // ---------------- Hiện / ẩn mật khẩu ----------------
  document.querySelectorAll('[data-toggle-password]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = $(btn.getAttribute('data-toggle-password'));
      var use = btn.querySelector('use');
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      use.setAttribute('href', show ? '#i-eye-off' : '#i-eye');
    });
  });
})();
