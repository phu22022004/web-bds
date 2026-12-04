// CRUD tin tức + upload ảnh cho TinyMCE
const contentService = require('../../services/admin-content.service');
const { validateNews } = require('../../validates/admin/index.validate');
const { detectImageType, uploadToFolder } = require('../../services/upload.service');

const CATEGORIES = ['TIN THỊ TRƯỜNG', 'CẨM NANG', 'PHÂN TÍCH', 'PHÁP LÝ', 'DỰ ÁN'];

// [GET] /admin/tin-tuc
module.exports.index = async (req, res) => {
  const { rows, pg } = await contentService.listNews(req.query);
  res.render('admin/pages/news/index', {
    pageTitle: 'Tin tức | Nhà Việt Admin',
    rows, pg,
    q: req.query.q || '',
    statusFilter: req.query.status || 'all',
  });
};

// [GET] /admin/tin-tuc/them
module.exports.create = (req, res) => {
  res.render('admin/pages/news/form', {
    pageTitle: 'Thêm tin tức | Nhà Việt Admin',
    isCreate: true,
    news: {},
    errors: {},
    categories: CATEGORIES,
  });
};

// [POST] /admin/tin-tuc
module.exports.createPost = async (req, res) => {
  const { errors, values } = validateNews(req.body);
  if (Object.keys(errors).length) {
    return res.render('admin/pages/news/form', {
      pageTitle: 'Thêm tin tức | Nhà Việt Admin',
      isCreate: true,
      news: req.body,
      errors,
      categories: CATEGORIES,
    });
  }
  const thumbBuf = req.file && detectImageType(req.file.buffer) ? req.file.buffer : null;
  await contentService.createNews(values, thumbBuf, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Thêm tin tức thành công.');
  res.redirect('/admin/tin-tuc');
};

// [GET] /admin/tin-tuc/:id/sua
module.exports.edit = async (req, res) => {
  const news = await contentService.getNews(req.params.id);
  if (!news) return res.redirect('/admin/tin-tuc');
  res.render('admin/pages/news/form', {
    pageTitle: 'Sửa tin tức | Nhà Việt Admin',
    isCreate: false,
    news,
    errors: {},
    categories: CATEGORIES,
  });
};

// [PATCH] /admin/tin-tuc/:id
module.exports.editPatch = async (req, res) => {
  const { errors, values } = validateNews(req.body);
  if (Object.keys(errors).length) {
    const news = await contentService.getNews(req.params.id) || {};
    return res.render('admin/pages/news/form', {
      pageTitle: 'Sửa tin tức | Nhà Việt Admin',
      isCreate: false,
      news: { ...news, ...req.body },
      errors,
      categories: CATEGORIES,
    });
  }
  const thumbBuf = req.file && detectImageType(req.file.buffer) ? req.file.buffer : null;
  await contentService.updateNews(req.params.id, values, thumbBuf, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Đã cập nhật tin tức.');
  res.redirect('/admin/tin-tuc');
};

// [DELETE] /admin/tin-tuc/:id
module.exports.deleteItem = async (req, res) => {
  await contentService.deleteNews(req.params.id, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Đã xóa tin tức.');
  res.redirect('/admin/tin-tuc');
};

// [POST] /admin/anh  — upload ảnh cho TinyMCE (trả { location: url })
module.exports.uploadImage = async (req, res) => {
  const buf = req.file && req.file.buffer;
  if (!buf || !detectImageType(buf)) return res.status(400).json({ error: 'File không hợp lệ.' });
  const url = await uploadToFolder(buf, 'nhaviet/admin');
  res.json({ location: url }); // TinyMCE yêu cầu key "location"
};
