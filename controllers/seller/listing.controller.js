// Quản lý tin của người bán: danh sách, đăng tin, sửa, ẩn/hiện, gia hạn, xóa mềm, upload ảnh.
// Controller mỏng: đọc request, validate, gọi service, render hoặc redirect. Mọi thao tác theo id đều kiểm tra quyền sở hữu trong service.
const system = require('../../config/system');
const sellerService = require('../../services/seller.service');
const upload = require('../../services/upload.service');
const { toFormValues, formOptions } = require('../../services/seller-form');
const validateListing = require('../../validates/seller/listing.validate');
const redirectBack = require('../../helper/redirect-back');

const P = system.prefixSeller;
const userId = (res) => res.locals.currentUser.id;

// [GET] /nguoi-ban/tin-dang
module.exports.index = async (req, res) => {
  const data = await sellerService.listListings(userId(res), req.query);
  res.render('seller/pages/listing/index', { pageTitle: 'Quản lý tin | Kênh người bán', active: 'listings', title: 'Quản lý tin', ...data });
};

function renderForm(res, { mode, values, errors = {}, listing = null, status = 200 }) {
  const stepsWithError = Object.keys(errors).map((k) => validateListing.STEP_OF[k] || 5);
  res.status(status).render('seller/pages/listing/form', {
    pageTitle: `${mode === 'edit' ? 'Sửa tin' : 'Đăng tin'} | Kênh người bán`,
    active: 'listings',
    title: mode === 'edit' ? 'Sửa tin' : 'Đăng tin',
    mode, values, errors, listing,
    startStep: stepsWithError.length ? Math.min(...stepsWithError) : 1, // mở lại đúng bước có lỗi
    opts: formOptions(),
  });
}

// [GET] /nguoi-ban/dang-tin
module.exports.create = (req, res) => {
  renderForm(res, { mode: 'create', values: { purpose: req.query.purpose === 'rent' ? 'rent' : 'sale', priceScale: 'billion', images: [], contactName: res.locals.currentUser.fullName } });
};

// [POST] /nguoi-ban/dang-tin
module.exports.createPost = async (req, res) => {
  const { values, errors, data } = validateListing(req.body, userId(res));
  if (!data) return renderForm(res, { mode: 'create', values, errors, status: 400 });
  const listing = await sellerService.create(userId(res), data);
  if (listing.status === 'awaiting_payment') {
    // Gói trả phí: chuyển sang trang thanh toán
    return res.redirect(`${P}/thanh-toan/${listing._id}`);
  }
  req.flash('success', 'Đăng tin thành công. Tin của bạn đang chờ duyệt và sẽ hiển thị ngay sau khi được duyệt.');
  res.redirect(`${P}/tin-dang?tab=pending`);
};

// [GET] /nguoi-ban/tin-dang/:id/sua
module.exports.edit = async (req, res, next) => {
  const l = await sellerService.getOwned(userId(res), req.params.id);
  if (!l) return next(); // không phải tin của bạn hoặc không tồn tại -> 404
  renderForm(res, { mode: 'edit', values: toFormValues(l), listing: { id: String(l._id), code: l.code, status: l.status, rejectReason: l.rejectReason } });
};

// [PATCH] /nguoi-ban/tin-dang/:id
module.exports.editPatch = async (req, res, next) => {
  const l = await sellerService.getOwned(userId(res), req.params.id);
  if (!l) return next();
  const { values, errors, data } = validateListing(req.body, userId(res));
  if (!data) return renderForm(res, { mode: 'edit', values, errors, listing: { id: String(l._id), code: l.code, status: l.status, rejectReason: l.rejectReason }, status: 400 });
  await sellerService.update(userId(res), req.params.id, data);
  req.flash('success', 'Đã cập nhật tin. Tin đang chờ duyệt lại trước khi hiển thị.');
  res.redirect(`${P}/tin-dang?tab=pending`);
};

// [PATCH] /nguoi-ban/tin-dang/:id/an | /hien | /gia-han
module.exports.changeStatus = (action) => async (req, res, next) => {
  const fn = { hide: sellerService.hide, show: sellerService.show, renew: sellerService.renew }[action];
  const result = await fn(userId(res), req.params.id);
  if (!result) return next();
  if (result.error) req.flash('error', result.error);
  else {
    const msg = { hide: 'Đã ẩn tin. Bạn có thể hiện lại bất cứ lúc nào.', show: 'Tin đã được hiển thị lại.', renew: `Đã gia hạn tin đến ${result.expiresAt}.` }[action];
    req.flash('success', msg);
  }
  redirectBack(req, res, `${P}/tin-dang`);
};

// [DELETE] /nguoi-ban/tin-dang/:id
module.exports.deleteItem = async (req, res, next) => {
  const result = await sellerService.remove(userId(res), req.params.id);
  if (!result) return next();
  req.flash('success', 'Đã xóa tin.');
  res.redirect(`${P}/tin-dang`);
};

// [POST] /nguoi-ban/anh  (JSON) — tải ảnh lên Cloudinary, trả về danh sách URL
module.exports.uploadImages = async (req, res) => {
  const files = req.files || [];
  if (!files.length) return res.status(400).json({ message: 'Vui lòng chọn ít nhất một ảnh (JPG, PNG hoặc WEBP).' });
  const urls = [];
  const errors = [];
  for (let i = 0; i < files.length; i++) {
    // Kiểm tra "chữ ký" thật của file, không tin đuôi file hay Content-Type do trình duyệt gửi
    if (!upload.detectImageType(files[i].buffer)) { errors.push(`Ảnh số ${i + 1} không hợp lệ (chỉ nhận JPG, PNG, WEBP).`); continue; }
    try {
      urls.push(await upload.uploadBuffer(files[i].buffer, userId(res)));
    } catch (e) {
      console.error('[Cloudinary] Tải ảnh thất bại:', e.message);
      errors.push(`Không tải được ảnh số ${i + 1}, vui lòng thử lại.`);
    }
  }
  res.json({ urls, errors });
};
