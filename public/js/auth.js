// Giao diện trang đăng nhập / đăng ký (chuyển từ <script> inline của login.html gốc).
// GĐ1: chỉ giả lập (chưa có backend). GĐ3 sẽ gửi form thật lên server (bcrypt + session).
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var alertBox = $('auth-alert');
  var alertMsg = $('alert-message');
  var hideTimer;

  // Hiện thông báo, tự ẩn sau 4 giây (Quy tắc 3)
  function showAlert(type, message) {
    alertBox.className = 'auth-alert ' + type;
    alertMsg.textContent = message;
    alertBox.style.display = 'flex';
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { alertBox.style.display = 'none'; }, 4000);
  }

  // Chuyển tab và cập nhật URL (/user/login <-> /user/register) để F5 hoặc chia sẻ link vẫn giữ đúng tab
  function switchTab(tab, pushUrl) {
    var isRegister = tab === 'register';
    $('tab-login-btn').classList.toggle('active', !isRegister);
    $('tab-login-btn').setAttribute('aria-selected', String(!isRegister));
    $('tab-register-btn').classList.toggle('active', isRegister);
    $('tab-register-btn').setAttribute('aria-selected', String(isRegister));
    $('pane-login').classList.toggle('active', !isRegister);
    $('pane-register').classList.toggle('active', isRegister);
    alertBox.style.display = 'none';
    if (pushUrl) history.replaceState(null, '', isRegister ? '/user/register' : '/user/login');
    document.title = (isRegister ? 'Đăng ký' : 'Đăng nhập') + ' | Nhà Việt';
  }

  $('tab-login-btn').addEventListener('click', function () { switchTab('login', true); });
  $('tab-register-btn').addEventListener('click', function () { switchTab('register', true); });
  document.querySelectorAll('[data-switch-tab]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); switchTab(a.getAttribute('data-switch-tab'), true); });
  });

  // Hiện / ẩn mật khẩu
  document.querySelectorAll('[data-toggle-password]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = $(btn.getAttribute('data-toggle-password'));
      var use = btn.querySelector('use');
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      use.setAttribute('href', show ? '#i-eye-off' : '#i-eye');
    });
  });

  // Quên mật khẩu: chưa có trang (làm ở GĐ3), báo rõ thay vì dùng prompt() của trình duyệt
  $('forgot-link').addEventListener('click', function (e) {
    e.preventDefault();
    showAlert('error', 'Tính năng khôi phục mật khẩu sắp ra mắt. Bạn vui lòng quay lại sau.');
  });

  // Giả lập đăng nhập / đăng ký (GĐ1). Khóa nút khi đang xử lý để tránh bấm hai lần.
  function fakeSubmit(form, message, redirectAfter) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('.btn-submit');
      btn.disabled = true;
      showAlert('success', message(form));
      setTimeout(function () { window.location.href = '/'; }, redirectAfter);
    });
  }
  fakeSubmit($('form-login'), function () {
    return 'Đăng nhập thành công! Chào mừng bạn (' + $('login-account').value.trim() + ') trở lại Nhà Việt.';
  }, 1200);
  fakeSubmit($('form-register'), function () {
    return 'Tài khoản của ' + $('reg-name').value.trim() + ' đã được khởi tạo thành công! Đang chuyển hướng...';
  }, 1500);
})();
