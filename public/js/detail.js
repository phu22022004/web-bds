// Trang chi tiết: gallery ảnh, hiện số điện thoại, sao chép liên kết.
(function () {
  // ----- Gallery: bấm ảnh nhỏ thì đổi ảnh lớn -----
  var main = document.getElementById('gallery-main');
  var count = document.getElementById('gallery-count');
  var thumbs = document.querySelectorAll('.thumb');
  thumbs.forEach(function (t) {
    t.addEventListener('click', function () {
      main.removeAttribute('srcset'); // srcset sẽ ghi đè src nếu giữ lại
      main.src = t.getAttribute('data-src');
      thumbs.forEach(function (x) { x.classList.remove('active'); });
      t.classList.add('active');
      if (count) count.textContent = t.getAttribute('data-index') + ' / ' + thumbs.length;
    });
  });

  // ----- Hiện số điện thoại: chỉ gọi server khi người xem bấm (số đầy đủ không nằm sẵn trong HTML) -----
  var phoneBtn = document.getElementById('phone-btn');
  if (phoneBtn) {
    var phoneText = document.getElementById('phone-text');
    var callLink = document.getElementById('phone-call');
    phoneBtn.addEventListener('click', function () {
      phoneBtn.disabled = true; // khóa nút khi đang tải, tránh bấm hai lần
      phoneBtn.textContent = 'Đang tải...';
      fetch(phoneBtn.getAttribute('data-url'), { headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .then(function (data) {
          phoneText.textContent = data.phone;
          callLink.href = 'tel:' + data.phone.replace(/\s/g, '');
          callLink.hidden = false;
          phoneBtn.hidden = true;
        })
        .catch(function () {
          phoneBtn.disabled = false;
          phoneBtn.textContent = 'Hiện số điện thoại';
          phoneText.textContent = 'Không tải được số điện thoại, vui lòng thử lại.';
        });
    });
  }

  // ----- Gửi yêu cầu liên hệ tới người đăng tin (fetch JSON; không có JS thì form gửi bình thường) -----
  var lead = document.getElementById('lead-form');
  if (lead) {
    var leadBtn = document.getElementById('lead-submit');
    var leadResult = document.getElementById('lead-result');
    var csrf = (document.querySelector('meta[name="csrf-token"]') || {}).content || '';
    var setErr = function (id, msg) {
      document.getElementById('lead-' + id + '-error').textContent = msg || '';
      document.getElementById('lead-' + id).setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    var phoneOk = function (v) {
      var d = v.replace(/[\s.\-()]/g, '');
      if (d.indexOf('+84') === 0) d = '0' + d.slice(3);
      return /^0\d{9}$/.test(d);
    };
    lead.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = lead.elements.name.value.trim();
      var phone = lead.elements.phone.value.trim();
      var bad = false;
      setErr('name', name.length < 2 ? 'Vui lòng nhập họ tên (ít nhất 2 ký tự)' : '');
      setErr('phone', phoneOk(phone) ? '' : 'Số điện thoại phải có 10 chữ số, bắt đầu bằng số 0');
      if (name.length < 2) { bad = true; lead.elements.name.focus(); }
      else if (!phoneOk(phone)) { bad = true; lead.elements.phone.focus(); }
      if (bad) return;
      leadBtn.disabled = true; // khóa nút khi đang gửi, tránh bấm hai lần
      leadBtn.textContent = leadBtn.getAttribute('data-loading-text');
      leadResult.className = 'lead-result';
      leadResult.textContent = '';
      fetch(lead.getAttribute('action'), {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({ name: name, phone: phone, message: lead.elements.message.value }),
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (res.ok) {
            leadResult.textContent = res.data.message;
            lead.elements.message.value = '';
          } else if (res.data.errors) {
            if (res.data.errors.name) setErr('name', res.data.errors.name);
            if (res.data.errors.phone) setErr('phone', res.data.errors.phone);
          } else {
            leadResult.className = 'lead-result error';
            leadResult.textContent = res.data.message || 'Không gửi được yêu cầu. Vui lòng thử lại.';
          }
        })
        .catch(function () { leadResult.className = 'lead-result error'; leadResult.textContent = 'Không gửi được yêu cầu. Vui lòng thử lại.'; })
        .then(function () { leadBtn.disabled = false; leadBtn.textContent = 'Gửi yêu cầu liên hệ'; });
    });
  }

  // ----- Sao chép liên kết -----
  var share = document.getElementById('share-btn');
  var toast = document.getElementById('share-toast');
  if (share) {
    share.addEventListener('click', function () {
      var done = function (msg) {
        toast.textContent = msg;
        setTimeout(function () { toast.textContent = ''; }, 4000); // tự ẩn sau 4 giây
      };
      if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).then(function () { done('Đã sao chép liên kết.'); }, function () { done('Không sao chép được, hãy copy từ thanh địa chỉ.'); });
      } else {
        done('Trình duyệt không hỗ trợ, hãy copy từ thanh địa chỉ.');
      }
    });
  }
})();
