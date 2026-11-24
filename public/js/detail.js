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
