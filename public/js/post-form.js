// Form đăng / sửa tin nhiều bước: chuyển bước, kiểm tra từng bước, tải ảnh lên, xem trước giá, tự lưu nháp.
// Server vẫn kiểm tra lại toàn bộ khi gửi (không tin client). Không có JS thì form hiện đủ các bước trong một trang.
(function () {
  var wrap = document.querySelector('.post-wrap');
  var form = document.getElementById('post-form');
  if (!wrap || !form) return;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var TOTAL = 5;
  var isEdit = wrap.getAttribute('data-mode') === 'edit';
  var draftKey = wrap.getAttribute('data-draft-key');
  var types = JSON.parse(form.getAttribute('data-types'));
  var maxImages = parseInt(form.getAttribute('data-max-images'), 10) || 10;
  var pkgMaxImagesMap = {};
  try { pkgMaxImagesMap = JSON.parse(form.getAttribute('data-pkg-max-images') || '{}'); } catch (e) { /* bỏ qua */ }
  var csrf = (document.querySelector('meta[name="csrf-token"]') || {}).content || '';
  var current = parseInt(wrap.getAttribute('data-start-step'), 10) || 1;

  wrap.classList.add('stepped'); // CSS: có JS thì chỉ hiện bước hiện tại

  var el = function (name) { return form.elements[name]; };
  var val = function (name) { var e = el(name); return e ? String(e.value || '').trim() : ''; };
  var purpose = function () { var r = form.querySelector('input[name="purpose"]:checked'); return r ? r.value : 'sale'; };
  var pkgType = function () { var r = form.querySelector('input[name="packageType"]:checked'); return r ? r.value : 'thuong'; };
  var pkgMaxImages = function () { return pkgMaxImagesMap[pkgType()] || maxImages; };
  var PKG_LABELS = { thuong: 'Tin Thường (30 ngày)', bac: 'Tin Bạc (45 ngày)', vang: 'Tin Vàng (60 ngày)', 'kim-cuong': 'Tin VIP Kim Cương (90 ngày)' };

  function updatePkgHint() {
    var hint = document.getElementById('hint-max-images');
    if (hint) hint.textContent = String(pkgMaxImages());
  }
  form.querySelectorAll('input[name="packageType"]').forEach(function (r) { r.addEventListener('change', updatePkgHint); });

  // ---------------- Hiển thị theo loại tin (bán / cho thuê) ----------------
  function syncPurpose() {
    var p = purpose();
    var sel = el('propertyType');
    var old = sel.value;
    sel.innerHTML = '<option value="">Chọn loại nhà đất</option>';
    types[p].forEach(function (t) {
      var o = document.createElement('option');
      o.value = t.value; o.textContent = t.label;
      if (t.value === old) o.selected = true;
      sel.appendChild(o);
    });
    wrap.classList.toggle('is-rent', p === 'rent'); // CSS ẩn/hiện ô đơn vị giá
    updatePreview();
  }
  form.querySelectorAll('input[name="purpose"]').forEach(function (r) { r.addEventListener('change', syncPurpose); });

  // ---------------- Geocoding (Nominatim) ----------------
  var geocodeBtn = document.getElementById('geocode-btn');
  var geocodeStatus = document.getElementById('geocode-status');
  if (geocodeBtn && geocodeStatus) {
    // Bỏ tiền tố hành chính và số nhà để Nominatim tìm chính xác hơn
    var stripAdmin = function (s) { return s.replace(/^(phường|xã|thị trấn|quận|huyện|thị xã|thành phố)\s+/i, '').trim(); };
    var stripNumber = function (s) { return s.replace(/^\d[\d\s\/\-]*/,'').trim(); }; // "12 Trần Duy Hưng" -> "Trần Duy Hưng"

    var nominatimFetch = function (q) {
      return fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q + ', Việt Nam'), {
        headers: { 'Accept-Language': 'vi' }
      }).then(function (r) { return r.json(); });
    };

    geocodeBtn.addEventListener('click', function () {
      var provOpt = el('province') && el('province').options[el('province').selectedIndex];
      var prov = provOpt && provOpt.value ? provOpt.textContent : '';
      var district = stripAdmin(val('district'));
      var ward = stripAdmin(val('ward'));
      var street = stripNumber(val('street'));

      if (!district && !prov) {
        geocodeStatus.className = 'err'; geocodeStatus.textContent = 'Vui lòng nhập địa chỉ trước khi tìm vị trí.';
        return;
      }

      geocodeBtn.disabled = true;
      geocodeStatus.className = ''; geocodeStatus.textContent = 'Đang tìm vị trí...';

      // Thử lần lượt: đầy đủ → bỏ số nhà → bỏ phường → chỉ quận+tỉnh
      var queries = [];
      if (street && ward && district && prov) queries.push([street, ward, district, prov].join(', '));
      if (street && district && prov) queries.push([street, district, prov].join(', '));
      if (ward && district && prov) queries.push([ward, district, prov].join(', '));
      if (district && prov) queries.push([district, prov].join(', '));

      var tryNext = function (i) {
        if (i >= queries.length) {
          geocodeStatus.className = 'err';
          geocodeStatus.textContent = 'Không tìm thấy vị trí. Thử nhập địa chỉ cụ thể hơn hoặc bỏ tiền tố "Phường/Quận".';
          geocodeBtn.disabled = false;
          return;
        }
        nominatimFetch(queries[i])
          .then(function (data) {
            if (!data || !data.length) { tryNext(i + 1); return; }
            var lat = parseFloat(data[0].lat); var lng = parseFloat(data[0].lon);
            var fLat = document.getElementById('f-lat'); var fLng = document.getElementById('f-lng');
            if (fLat) fLat.value = lat; if (fLng) fLng.value = lng;
            geocodeStatus.className = 'ok';
            geocodeStatus.textContent = 'Đã xác định: ' + (data[0].display_name || '').split(',').slice(0, 3).join(',').trim();
            saveDraft();
            geocodeBtn.disabled = false;
          })
          .catch(function () {
            geocodeStatus.className = 'err'; geocodeStatus.textContent = 'Không tìm được vị trí. Vui lòng thử lại.';
            geocodeBtn.disabled = false;
          });
      };
      tryNext(0);
    });
  }

  // ---------------- Xem trước giá ----------------
  function parseNum(s) { s = String(s).replace(/\s/g, '').replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; }
  function fmtPrice(vnd, rent) {
    var t;
    if (vnd >= 1e9) t = (Math.round(vnd / 1e8) / 10).toString().replace('.', ',') + ' tỷ';
    else t = (Math.round(vnd / 1e5) / 10).toString().replace('.', ',') + ' triệu';
    return t + (rent ? '/tháng' : '');
  }
  function updatePreview() {
    var out = $('#price-preview');
    var neg = el('negotiable').checked;
    el('priceValue').disabled = neg;
    el('priceScale').disabled = neg;
    var v = parseNum(el('priceValue').value);
    var rent = purpose() === 'rent';
    if (neg) { out.textContent = 'Giá hiển thị: Thỏa thuận'; return; }
    if (!isFinite(v) || v <= 0) { out.textContent = ''; return; }
    var scale = rent || el('priceScale').value === 'million' ? 1e6 : 1e9;
    out.textContent = 'Giá hiển thị: ' + fmtPrice(v * scale, rent);
  }
  ['input', 'change'].forEach(function (ev) {
    el('priceValue').addEventListener(ev, updatePreview);
    el('priceScale').addEventListener(ev, updatePreview);
    el('negotiable').addEventListener(ev, updatePreview);
  });

  // ---------------- Kiểm tra từng bước (cùng luật với server) ----------------
  function setErr(name, msg) {
    var box = document.getElementById('e-' + name);
    if (box) box.textContent = msg || '';
    var input = el(name);
    if (input && input.setAttribute) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  var phoneNorm = function (v) { var d = v.replace(/[\s.\-()]/g, ''); if (d.indexOf('+84') === 0) d = '0' + d.slice(3); return d; };
  var VALIDATORS = {
    1: function () {
      var e = {};
      if (!val('propertyType')) e.propertyType = 'Vui lòng chọn loại nhà đất phù hợp';
      return e;
    },
    2: function () {
      var e = {};
      if (!val('province')) e.province = 'Vui lòng chọn tỉnh / thành phố';
      if (val('district').length < 2) e.district = 'Vui lòng nhập quận / huyện';
      return e;
    },
    3: function () {
      var e = {};
      var t = val('title').replace(/\s+/g, ' ');
      if (t.length < 10) e.title = 'Tiêu đề cần ít nhất 10 ký tự để người xem hiểu rõ tin của bạn';
      if (val('description').length < 30) e.description = 'Mô tả cần ít nhất 30 ký tự';
      if (!el('negotiable').checked) {
        var v = parseNum(val('priceValue'));
        if (!isFinite(v) || v <= 0) e.priceValue = 'Vui lòng nhập giá, hoặc chọn "Giá thỏa thuận"';
      }
      var a = parseNum(val('area'));
      if (!isFinite(a) || a < 1 || a > 100000) e.area = 'Diện tích phải từ 1 đến 100.000 m²';
      var fv = val('floors');
      if (fv !== '' && (!/^\d{1,2}$/.test(fv) || Number(fv) < 1 || Number(fv) > 99)) e.floors = 'Số tầng phải từ 1 đến 99';
      return e;
    },
    4: function () {
      var e = {};
      var cnt = $$('#thumbs .thumb').length;
      var limit = pkgMaxImages();
      if (!cnt) e.images = 'Vui lòng tải lên ít nhất 1 ảnh';
      else if (cnt > limit) e.images = 'Gói này chỉ cho phép tối đa ' + limit + ' ảnh. Hãy xóa bớt.';
      return e;
    },
    5: function () {
      var e = {};
      if (val('contactName').length < 2) e.contactName = 'Vui lòng nhập tên người liên hệ';
      if (!/^0\d{9}$/.test(phoneNorm(val('contactPhone')))) e.contactPhone = 'Số điện thoại phải có 10 chữ số, bắt đầu bằng số 0';
      return e;
    },
  };
  var FIELDS = { 1: ['propertyType'], 2: ['province', 'district'], 3: ['title', 'description', 'priceValue', 'area', 'floors'], 4: ['images'], 5: ['contactName', 'contactPhone'] };

  function validateStep(n, focus) {
    var errs = VALIDATORS[n]();
    FIELDS[n].forEach(function (f) { setErr(f, errs[f]); });
    var first = FIELDS[n].filter(function (f) { return errs[f]; })[0];
    if (first && focus) {
      var target = el(first);
      if (target && target.focus) target.focus();
      else { var box = document.getElementById('e-' + first); if (box) box.scrollIntoView({ block: 'center' }); }
    }
    return !first;
  }

  // Đang có lỗi thì kiểm tra lại ngay khi người dùng sửa (input/change) để lỗi biến mất sớm
  ['input', 'change'].forEach(function (ev) {
    form.addEventListener(ev, function (e) {
      var t = e.target;
      var n = t.closest && t.closest('.step');
      if (!n || !t.name || t.getAttribute('aria-invalid') !== 'true') return;
      var step = parseInt(n.getAttribute('data-step'), 10);
      if (FIELDS[step].indexOf(t.name) > -1) { var errs = VALIDATORS[step](); setErr(t.name, errs[t.name]); }
    });
  });

  // Kiểm tra khi rời ô
  form.addEventListener('focusout', function (e) {
    var n = e.target.closest && e.target.closest('.step');
    if (!n || !e.target.name || !e.target.value) return;
    var step = parseInt(n.getAttribute('data-step'), 10);
    var f = e.target.name;
    if (FIELDS[step].indexOf(f) > -1) { var errs = VALIDATORS[step](); setErr(f, errs[f]); }
  });

  // ---------------- Chuyển bước ----------------
  var back = $('#btn-back'), next = $('#btn-next'), submit = $('#btn-submit');
  function show(n) {
    current = Math.max(1, Math.min(TOTAL, n));
    $$('.step', form).forEach(function (s) { s.classList.toggle('active', parseInt(s.getAttribute('data-step'), 10) === current); });
    $$('.progress li').forEach(function (li) {
      var i = parseInt(li.getAttribute('data-step-label'), 10);
      li.classList.toggle('done', i < current);
      li.classList.toggle('current', i === current);
      if (i === current) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $('.progress-bar span').style.width = (current / TOTAL) * 100 + '%';
    back.hidden = current === 1;
    next.hidden = current === TOTAL;
    submit.hidden = current !== TOTAL;
    if (current === TOTAL) buildReview();
    var top = $('.post-wrap').getBoundingClientRect().top + window.scrollY - 70;
    window.scrollTo({ top: Math.max(0, top), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  next.addEventListener('click', function () { if (validateStep(current, true)) show(current + 1); });
  back.addEventListener('click', function () { show(current - 1); });
  // Bấm số bước trên thanh tiến trình để quay lại bước đã qua
  $$('.progress li').forEach(function (li) {
    li.addEventListener('click', function () {
      var i = parseInt(li.getAttribute('data-step-label'), 10);
      if (i < current) show(i);
    });
  });

  // Bấm Enter trong ô nhập: sang bước kế tiếp thay vì gửi form giữa chừng
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && current < TOTAL && e.target.tagName === 'INPUT' && e.target.type !== 'submit') { e.preventDefault(); next.click(); }
  });

  // ---------------- Tóm tắt trước khi gửi ----------------
  function buildReview() {
    var box = $('#review');
    var neg = el('negotiable').checked;
    var rent = purpose() === 'rent';
    var scale = rent || el('priceScale').value === 'million' ? 1e6 : 1e9;
    var price = neg ? 'Thỏa thuận' : fmtPrice(parseNum(val('priceValue')) * scale, rent);
    var prov = el('province').options[el('province').selectedIndex];
    var rows = [
      ['Loại tin', (rent ? 'Cho thuê' : 'Bán') + ' · ' + (el('propertyType').selectedOptions[0] || {}).textContent],
      ['Gói tin', PKG_LABELS[pkgType()] || pkgType()],
      ['Địa chỉ', [val('street'), val('ward'), val('district'), prov ? prov.textContent : ''].filter(Boolean).join(', ')],
      ['Tiêu đề', val('title')],
      ['Giá · Diện tích', price + ' · ' + val('area') + ' m²'],
      ['Số ảnh', String($$('#thumbs .thumb').length)],
    ];
    box.innerHTML = '';
    var h = document.createElement('h3'); h.textContent = 'Kiểm tra lại trước khi gửi'; box.appendChild(h);
    rows.forEach(function (r) {
      var d = document.createElement('div');
      var a = document.createElement('span'); a.textContent = r[0];
      var b = document.createElement('strong'); b.textContent = r[1]; // textContent: không chèn HTML
      d.appendChild(a); d.appendChild(b); box.appendChild(d);
    });
  }

  // ---------------- Tải ảnh ----------------
  var thumbs = $('#thumbs'), fileInput = $('#f-files'), status = $('#upload-status');
  function markCover() { $$('.thumb', thumbs).forEach(function (t, i) { t.classList.toggle('is-cover', i === 0); }); }
  function addThumb(url) {
    var li = document.createElement('li'); li.className = 'thumb'; li.setAttribute('data-url', url);
    var img = document.createElement('img'); img.alt = 'Ảnh tải lên'; img.width = 120; img.height = 96;
    img.src = url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_240,c_limit/');
    var hid = document.createElement('input'); hid.type = 'hidden'; hid.name = 'images'; hid.value = url;
    var tag = document.createElement('span'); tag.className = 'cover-tag'; tag.textContent = 'Ảnh bìa';
    var acts = document.createElement('div'); acts.className = 'thumb-actions';
    var c = document.createElement('button'); c.type = 'button'; c.setAttribute('data-act', 'cover'); c.textContent = 'Đặt làm ảnh bìa';
    var r = document.createElement('button'); r.type = 'button'; r.setAttribute('data-act', 'remove'); r.setAttribute('aria-label', 'Xóa ảnh'); r.textContent = '×';
    acts.appendChild(c); acts.appendChild(r);
    [img, hid, tag, acts].forEach(function (n) { li.appendChild(n); });
    thumbs.appendChild(li);
  }
  thumbs.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (!b) return;
    var li = b.closest('.thumb');
    if (b.getAttribute('data-act') === 'remove') li.remove();
    else thumbs.insertBefore(li, thumbs.firstChild); // đặt làm ảnh bìa = đưa lên đầu
    markCover(); saveDraft();
  });
  markCover();

  fileInput.addEventListener('change', function () {
    var files = Array.prototype.slice.call(fileInput.files);
    fileInput.value = '';
    var limit = pkgMaxImages();
    var room = limit - $$('.thumb', thumbs).length;
    if (!files.length) return;
    if (room <= 0) { status.textContent = 'Đã đủ ' + limit + ' ảnh theo gói tin. Hãy xóa bớt ảnh để tải thêm.'; status.className = 'upload-status error'; return; }
    var big = files.filter(function (f) { return f.size > 5 * 1024 * 1024; });
    files = files.filter(function (f) { return f.size <= 5 * 1024 * 1024; }).slice(0, room);
    if (!files.length) { status.textContent = 'Mỗi ảnh tối đa 5MB. Hãy chọn ảnh nhỏ hơn.'; status.className = 'upload-status error'; return; }
    var fd = new FormData();
    files.forEach(function (f) { fd.append('files', f); });
    status.className = 'upload-status'; status.textContent = 'Đang tải ' + files.length + ' ảnh lên...';
    fileInput.disabled = true;
    fetch('/nguoi-ban/anh', { method: 'POST', body: fd, headers: { Accept: 'application/json', 'X-CSRF-Token': csrf } })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.data.message || 'Tải ảnh thất bại');
        res.data.urls.forEach(addThumb);
        markCover(); setErr('images', ''); saveDraft();
        var notes = res.data.errors.concat(big.length ? [big.length + ' ảnh vượt quá 5MB nên bị bỏ qua.'] : []);
        status.textContent = notes.length ? notes.join(' ') : 'Đã tải xong ' + res.data.urls.length + ' ảnh.';
        status.className = 'upload-status' + (notes.length ? ' error' : '');
      })
      .catch(function (err) { status.textContent = err.message || 'Không tải được ảnh. Vui lòng thử lại.'; status.className = 'upload-status error'; })
      .then(function () { fileInput.disabled = false; });
  });

  // ---------------- Tự lưu nháp (localStorage, theo tài khoản; chỉ khi đăng tin mới) ----------------
  var banner = $('#draft-banner');
  var TEXT_FIELDS = ['propertyType', 'province', 'district', 'ward', 'street', 'title', 'description', 'priceValue', 'priceScale', 'area', 'bedrooms', 'bathrooms', 'floors', 'direction', 'legal', 'publishAt', 'contactName', 'contactPhone', 'lat', 'lng'];
  var timer;
  function snapshot() {
    var d = { purpose: purpose(), packageType: pkgType(), negotiable: el('negotiable').checked, images: $$('#thumbs .thumb').map(function (t) { return t.getAttribute('data-url'); }) };
    TEXT_FIELDS.forEach(function (f) { d[f] = el(f) ? el(f).value : ''; });
    return d;
  }
  function hasContent(d) { return !!(d.title || d.description || d.district || d.priceValue || d.images.length); }
  function saveDraft() {
    if (isEdit) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      try {
        var d = snapshot();
        if (hasContent(d)) localStorage.setItem(draftKey, JSON.stringify(d)); else localStorage.removeItem(draftKey);
      } catch (e) { /* trình duyệt chặn localStorage: bỏ qua */ }
    }, 800);
  }
  function restore(d) {
    var r = form.querySelector('input[name="purpose"][value="' + d.purpose + '"]');
    if (r) r.checked = true;
    syncPurpose();
    var rPkg = form.querySelector('input[name="packageType"][value="' + (d.packageType || 'thuong') + '"]');
    if (rPkg) rPkg.checked = true;
    TEXT_FIELDS.forEach(function (f) { if (el(f) && d[f] != null) el(f).value = d[f]; });
    el('negotiable').checked = !!d.negotiable;
    thumbs.innerHTML = '';
    (d.images || []).forEach(addThumb);
    markCover(); updatePreview();
  }
  if (!isEdit) {
    var d0;
    try { d0 = JSON.parse(localStorage.getItem(draftKey) || 'null'); } catch (e) { d0 = null; }
    var formEmpty = !val('title') && !val('description') && !$$('#thumbs .thumb').length;
    if (d0 && hasContent(d0) && formEmpty) {
      banner.hidden = false;
      $('#draft-restore').addEventListener('click', function () { restore(d0); banner.hidden = true; });
      $('#draft-discard').addEventListener('click', function () { try { localStorage.removeItem(draftKey); } catch (e) { /* bỏ qua */ } banner.hidden = true; });
    }
    form.addEventListener('input', saveDraft);
    form.addEventListener('change', saveDraft);
  }

  // ---------------- Gửi form ----------------
  form.addEventListener('submit', function (e) {
    // Kiểm tra lại mọi bước; nếu có lỗi thì quay về bước lỗi đầu tiên
    for (var n = 1; n <= TOTAL; n++) {
      if (!validateStep(n, false)) { e.preventDefault(); show(n); validateStep(n, true); return; }
    }
    submit.disabled = true; // khóa nút khi đang gửi, tránh bấm hai lần
    if (submit.dataset.loadingText) submit.textContent = submit.dataset.loadingText;
    try { localStorage.removeItem(draftKey); } catch (err) { /* bỏ qua */ }
  });
  window.addEventListener('pageshow', function () { submit.disabled = false; });

  // ---------------- Khởi tạo ----------------
  syncPurpose();
  updatePkgHint();
  show(current);
  window.scrollTo(0, 0);
})();
