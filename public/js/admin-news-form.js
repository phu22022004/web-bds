(function () {
  'use strict';
  var csrfMeta = document.querySelector('meta[name="csrf-token"]');
  var csrf = csrfMeta ? csrfMeta.content : '';

  // TinyMCE được load sync (không defer) nên window.tinymce đã sẵn sàng ở đây
  if (window.tinymce) {
    tinymce.init({
      selector: '#content',
      language: 'vi',
      plugins: 'lists link image table code wordcount',
      toolbar: 'undo redo | styles | bold italic underline | alignleft aligncenter alignright | bullist numlist | link image | code',
      height: 400,
      license_key: 'gpl',
      images_upload_url: '/admin/anh',
      images_upload_credentials: false,
      images_upload_handler: function (blobInfo, progress) {
        return new Promise(function (resolve, reject) {
          var fd = new FormData();
          fd.append('image', blobInfo.blob(), blobInfo.filename());
          fetch('/admin/anh', {
            method: 'POST', headers: { 'X-CSRF-Token': csrf }, body: fd,
          })
            .then(function (r) { return r.json(); })
            .then(function (d) { return d.location ? resolve(d.location) : reject('Upload thất bại'); })
            .catch(function () { reject('Upload thất bại'); });
        });
      },
      setup: function (editor) {
        editor.on('change', function () { editor.save(); });
      },
    });
  }

  // Preview ảnh đại diện
  var thumbInput = document.getElementById('thumbInput');
  if (thumbInput) {
    thumbInput.addEventListener('change', function (e) {
      var f = e.target.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        document.getElementById('thumbPreview').innerHTML =
          '<img src="' + ev.target.result + '" width="160" height="110" alt="Preview" style="margin-top:8px;border-radius:4px;">';
      };
      reader.readAsDataURL(f);
    });
  }
}());
