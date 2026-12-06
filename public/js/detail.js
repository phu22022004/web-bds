// Trang chi tiết: gallery ảnh, lightbox, hiện số điện thoại, sao chép liên kết.
(function () {
  // ----- Gallery: bấm ảnh nhỏ thì đổi ảnh lớn -----
  var main = document.getElementById('gallery-main');
  var count = document.getElementById('gallery-count');
  var thumbs = document.querySelectorAll('.thumb');
  var currentIndex = 0;
  var allSrcs = Array.prototype.map.call(thumbs, function (t) { return t.getAttribute('data-src'); });

  function goTo(idx) {
    if (!allSrcs.length) return;
    currentIndex = (idx + allSrcs.length) % allSrcs.length;
    var src = allSrcs[currentIndex];
    // Cập nhật ảnh chính
    if (main) { main.removeAttribute('srcset'); main.src = src; }
    if (count) count.textContent = (currentIndex + 1) + ' / ' + allSrcs.length;
    thumbs.forEach(function (x, i) { x.classList.toggle('active', i === currentIndex); });
    // Cập nhật lightbox nếu đang mở
    var lb = document.getElementById('lb-img');
    if (lb) { lb.src = src; lb.alt = 'Ảnh ' + (currentIndex + 1); }
    var lbCount = document.getElementById('lb-count');
    if (lbCount) lbCount.textContent = (currentIndex + 1) + ' / ' + allSrcs.length;
  }

  thumbs.forEach(function (t, i) {
    t.addEventListener('click', function () { goTo(i); });
  });

  // ----- Lightbox: bấm ảnh lớn để phóng to -----
  var galleryWrap = document.querySelector('.gallery-main');
  if (galleryWrap && allSrcs.length) {
    galleryWrap.style.cursor = 'zoom-in';
    galleryWrap.addEventListener('click', function () { openLightbox(currentIndex); });
  }

  function openLightbox(idx) {
    var lb = document.getElementById('lightbox');
    if (!lb) return;
    document.body.classList.add('lb-open');
    lb.removeAttribute('hidden');
    goTo(idx);
    lb.focus();
  }

  function closeLightbox() {
    var lb = document.getElementById('lightbox');
    if (lb) lb.setAttribute('hidden', '');
    document.body.classList.remove('lb-open');
  }

  // Tạo lightbox DOM nếu chưa có
  if (allSrcs.length) {
    var lb = document.createElement('div');
    lb.id = 'lightbox';
    lb.setAttribute('hidden', '');
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('tabindex', '-1');
    lb.innerHTML = '<button class="lb-close" aria-label="Đóng">&#x2715;</button>' +
      '<button class="lb-prev" aria-label="Ảnh trước">&#8249;</button>' +
      '<div class="lb-stage"><img id="lb-img" src="" alt=""></div>' +
      '<button class="lb-next" aria-label="Ảnh sau">&#8250;</button>' +
      '<span id="lb-count" class="lb-count"></span>';
    document.body.appendChild(lb);

    lb.querySelector('.lb-close').addEventListener('click', closeLightbox);
    lb.querySelector('.lb-prev').addEventListener('click', function () { goTo(currentIndex - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { goTo(currentIndex + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });

    // Phím tắt
    document.addEventListener('keydown', function (e) {
      if (lb.hasAttribute('hidden')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') goTo(currentIndex - 1);
      if (e.key === 'ArrowRight') goTo(currentIndex + 1);
    });

    // Swipe mobile (touch)
    var touchStartX = 0;
    lb.addEventListener('touchstart', function (e) { touchStartX = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 50) goTo(currentIndex + (dx < 0 ? 1 : -1));
    });

    // Swipe gallery chính trên mobile
    var galMain = document.querySelector('.gallery-main');
    if (galMain) {
      var gTouchX = 0;
      galMain.addEventListener('touchstart', function (e) { gTouchX = e.changedTouches[0].clientX; }, { passive: true });
      galMain.addEventListener('touchend', function (e) {
        var dx = e.changedTouches[0].clientX - gTouchX;
        if (Math.abs(dx) > 50) { goTo(currentIndex + (dx < 0 ? 1 : -1)); }
      });
    }
  }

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

  // ----- Bản đồ Leaflet + CartoDB (chỉ khởi tạo khi có #d-map và Leaflet đã tải) -----
  var mapEl = document.getElementById('d-map');
  if (mapEl && window.L) {
    var lat = parseFloat(mapEl.getAttribute('data-lat'));
    var lng = parseFloat(mapEl.getAttribute('data-lng'));
    if (isFinite(lat) && isFinite(lng)) {
      var map = L.map(mapEl, { scrollWheelZoom: false }).setView([lat, lng], 15);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a> &mdash; Source: Esri, HERE, Garmin, OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);
      var pinIcon = L.divIcon({
        html: '<i class="fa-solid fa-location-dot" style="color:#c8161d;font-size:32px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,.35))"></i>',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -34],
        className: '',
      });
      L.marker([lat, lng], { icon: pinIcon }).addTo(map).bindPopup(mapEl.getAttribute('data-title') || '').openPopup();
    }
  }

  // ----- Sao chép liên kết -----
  var share = document.getElementById('share-btn');
  var toast = document.getElementById('share-toast');
  if (share) {
    share.addEventListener('click', function () {
      var done = function (msg) {
        toast.textContent = msg;
        setTimeout(function () { toast.textContent = ''; }, 4000);
      };
      if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).then(function () { done('Đã sao chép liên kết.'); }, function () { done('Không sao chép được, hãy copy từ thanh địa chỉ.'); });
      } else {
        done('Trình duyệt không hỗ trợ, hãy copy từ thanh địa chỉ.');
      }
    });
  }

  // ----- Báo cáo tin -----
  var reportBtn = document.getElementById('report-btn');
  var reportModal = document.getElementById('report-modal');
  var reportCancel = document.getElementById('report-cancel');
  var reportForm = document.getElementById('report-form');

  if (reportBtn && reportModal) {
    reportBtn.addEventListener('click', function () {
      reportModal.removeAttribute('hidden');
      reportModal.querySelector('input[type="radio"]').focus();
    });
    reportCancel.addEventListener('click', function () { reportModal.setAttribute('hidden', ''); });
    reportModal.addEventListener('click', function (e) { if (e.target === reportModal) reportModal.setAttribute('hidden', ''); });
    document.addEventListener('keydown', function (e) {
      if (!reportModal.hasAttribute('hidden') && e.key === 'Escape') reportModal.setAttribute('hidden', '');
    });
    reportForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var reason = (reportForm.elements.reason || {}).value;
      if (!reason) return;
      // Demo: chỉ hiện thông báo thành công (không gửi server)
      reportModal.setAttribute('hidden', '');
      toast.textContent = 'Cảm ơn bạn đã báo cáo. Chúng tôi sẽ xem xét sớm nhất.';
      setTimeout(function () { toast.textContent = ''; }, 5000);
      reportForm.reset();
    });
  }
})();
