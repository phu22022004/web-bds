// Controller mỏng: đọc request, gọi service, render view. Dùng chung cho tin bán và tin cho thuê.
const listingService = require('../../services/listing.service');
const sellerService = require('../../services/seller.service');
const validate = require('../../validates/client/user.validate');

const renderList = (purpose) => async (req, res) => {
  const data = await listingService.getListingPage(purpose, req.query);
  res.render('client/pages/listing/index', data);
};

const renderDetail = (purpose) => async (req, res, next) => {
  // Debounce: chỉ tăng views 1 lần mỗi 24h mỗi tin/IP bằng cookie
  const cookieKey = 'nv_view_' + req.params.slug;
  const alreadyCounted = !!req.cookies[cookieKey];
  const data = await listingService.getListingDetail(purpose, req.params.slug, !alreadyCounted);
  if (!data) return next(); // không có tin hoặc chưa duyệt -> trang 404
  if (!alreadyCounted) res.cookie(cookieKey, '1', { maxAge: 86400000, httpOnly: true, sameSite: 'lax' });
  const l = data.listing;
  res.render('client/pages/listing/detail', {
    pageTitle: `${l.title} | Nhà Việt`,
    metaDescription: `${l.priceText} · ${l.areaText} · ${l.address}`,
    purpose,
    basePath: purpose === 'sale' ? '/nha-dat-ban' : '/nha-dat-cho-thue',
    breadcrumbLabel: purpose === 'sale' ? 'Nhà đất bán' : 'Nhà đất cho thuê',
    ...data,
  });
};

const sendPhone = (purpose) => async (req, res) => {
  const phone = await listingService.getListingPhone(purpose, req.params.slug);
  if (!phone) return res.status(404).json({ message: 'Không tìm thấy tin đăng.' });
  res.json({ phone });
};

// [GET] /nha-dat-ban
module.exports.sale = renderList('sale');
// [GET] /nha-dat-cho-thue
module.exports.rent = renderList('rent');
// [GET] /nha-dat-ban/:slug
module.exports.saleDetail = renderDetail('sale');
// [GET] /nha-dat-cho-thue/:slug
module.exports.rentDetail = renderDetail('rent');
// [GET] /nha-dat-ban/:slug/so-dien-thoai
module.exports.salePhone = sendPhone('sale');
// [GET] /nha-dat-cho-thue/:slug/so-dien-thoai
module.exports.rentPhone = sendPhone('rent');

// Khách gửi yêu cầu liên hệ tới người đăng tin. Hỗ trợ cả form thường (chuyển trang + thông báo) và fetch (JSON).
const sendLead = (purpose) => async (req, res, next) => {
  const wantsJson = req.get('accept') && req.get('accept').includes('application/json');
  const { values, errors } = validate.lead(req.body);
  const base = purpose === 'sale' ? '/nha-dat-ban' : '/nha-dat-cho-thue';
  if (Object.keys(errors).length) {
    if (wantsJson) return res.status(400).json({ errors });
    req.flash('error', Object.values(errors)[0]);
    return res.redirect(`${base}/${encodeURIComponent(req.params.slug)}`);
  }
  const r = await sellerService.createLead(purpose, req.params.slug, values);
  if (!r) return wantsJson ? res.status(404).json({ message: 'Không tìm thấy tin đăng.' }) : next();
  if (wantsJson) return res.json({ ok: true, message: 'Đã gửi yêu cầu. Người đăng tin sẽ liên hệ với bạn sớm.' });
  req.flash('success', 'Đã gửi yêu cầu. Người đăng tin sẽ liên hệ với bạn sớm.');
  res.redirect(`${base}/${encodeURIComponent(req.params.slug)}`);
};

// [POST] /nha-dat-ban/:slug/lien-he
module.exports.saleLead = sendLead('sale');
// [POST] /nha-dat-cho-thue/:slug/lien-he
module.exports.rentLead = sendLead('rent');
