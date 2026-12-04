// CRUD dự án và tin tức dành cho admin.
// Lưu ý: nội dung tin tức (content) từ TinyMCE PHẢI qua sanitize-html trước khi lưu.
const Project = require('../models/project.model');
const News = require('../models/news.model');
const sanitizeHtml = require('sanitize-html');
const upload = require('./upload.service');
const { paginate } = require('../helper/pagination');
const { escapeRegex } = require('../helper/filters');

const PAGE_SIZE = 15;
const ACTIVE = { deleted: { $ne: true } };

// Cấu hình sanitize-html cho nội dung bài viết từ TinyMCE:
// cho phép các tag thông dụng trong bài viết, loại bỏ script, inline event handlers.
const SANITIZE_CFG = {
  allowedTags: [
    'p', 'br', 'h2', 'h3', 'h4', 'strong', 'em', 'u', 's',
    'ul', 'ol', 'li', 'a', 'img', 'blockquote',
    'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'div', 'span',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'width', 'height', 'loading', 'style'],
    table: ['class', 'style'],
    td: ['colspan', 'rowspan', 'style'],
    th: ['colspan', 'rowspan', 'style'],
    '*': ['class', 'style'],
  },
  allowedSchemes: ['https', 'http'],
  allowedSchemesByTag: { img: ['https'] }, // ảnh chỉ HTTPS (Cloudinary)
};

function sanitize(html) {
  return sanitizeHtml(html || '', SANITIZE_CFG);
}

// ===== DỰ ÁN =====

module.exports.listProjects = async (query) => {
  const { q = '', status, page } = query;
  const filter = { ...ACTIVE };
  if (status && status !== 'all') filter.status = status;
  if (q.trim()) {
    const re = escapeRegex(q.trim());
    filter.$or = [{ name: { $regex: re, $options: 'i' } }, { developer: { $regex: re, $options: 'i' } }];
  }
  const total = await Project.countDocuments(filter);
  const pg = paginate({ page, limit: PAGE_SIZE, total });
  const items = await Project.find(filter)
    .sort({ createdAt: -1 })
    .skip(pg.skip)
    .limit(PAGE_SIZE)
    .select('name slug status developer address images featured tag createdAt')
    .lean();
  return {
    rows: items.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      slug: p.slug,
      status: p.status,
      developer: p.developer,
      province: p.address && p.address.province,
      thumbnail: p.images && p.images[0],
      featured: p.featured,
      createdAt: p.createdAt,
    })),
    pg,
  };
};

module.exports.getProject = async (id) => Project.findOne({ _id: id, ...ACTIVE }).lean();

module.exports.createProject = async (data, imageBuffers, adminId) => {
  const imageUrls = await Promise.all(imageBuffers.map((b) => upload.uploadToFolder(b, 'nhaviet/projects')));
  const project = new Project({
    ...data,
    images: imageUrls,
    createdBy: { account_id: adminId, createdAt: new Date() },
  });
  await project.save();
  return project;
};

module.exports.updateProject = async (id, data, newImageBuffers, keptImages, removedImages, adminId) => {
  const project = await Project.findOne({ _id: id, ...ACTIVE });
  if (!project) return null;
  // Xóa ảnh đã bỏ khỏi Cloudinary
  if (removedImages && removedImages.length) await upload.removeImages(removedImages);
  // Tải ảnh mới
  const newUrls = newImageBuffers && newImageBuffers.length
    ? await Promise.all(newImageBuffers.map((b) => upload.uploadToFolder(b, 'nhaviet/projects')))
    : [];
  Object.assign(project, data);
  project.images = [...(keptImages || []), ...newUrls];
  project.updatedBy.push({ account_id: adminId, updatedAt: new Date() });
  await project.save();
  return project;
};

module.exports.deleteProject = async (id, adminId) => {
  const project = await Project.findOne({ _id: id, ...ACTIVE });
  if (!project) return null;
  project.deleted = true;
  project.deletedBy = { account_id: adminId, deletedAt: new Date() };
  await project.save();
  return project;
};

// ===== TIN TỨC =====

module.exports.listNews = async (query) => {
  const { q = '', status, page } = query;
  const filter = { ...ACTIVE };
  if (status && status !== 'all') filter.status = status;
  if (q.trim()) {
    const re = escapeRegex(q.trim());
    filter.$or = [{ title: { $regex: re, $options: 'i' } }, { category: { $regex: re, $options: 'i' } }];
  }
  const total = await News.countDocuments(filter);
  const pg = paginate({ page, limit: PAGE_SIZE, total });
  const items = await News.find(filter)
    .sort({ createdAt: -1 })
    .skip(pg.skip)
    .limit(PAGE_SIZE)
    .select('title slug status category thumbnail featured publishAt createdAt')
    .lean();
  return {
    rows: items.map((n) => ({
      id: n._id.toString(),
      title: n.title,
      slug: n.slug,
      status: n.status,
      category: n.category,
      thumbnail: n.thumbnail,
      featured: n.featured,
      publishAt: n.publishAt,
      createdAt: n.createdAt,
    })),
    pg,
  };
};

module.exports.getNews = async (id) => News.findOne({ _id: id, ...ACTIVE }).lean();

module.exports.createNews = async (data, thumbnailBuffer, adminId) => {
  let thumbnailUrl = data.thumbnail || '';
  if (thumbnailBuffer) thumbnailUrl = await upload.uploadToFolder(thumbnailBuffer, 'nhaviet/news');
  const news = new News({
    ...data,
    thumbnail: thumbnailUrl,
    content: sanitize(data.content),
    createdBy: { account_id: adminId, createdAt: new Date() },
  });
  await news.save();
  return news;
};

module.exports.updateNews = async (id, data, thumbnailBuffer, adminId) => {
  const news = await News.findOne({ _id: id, ...ACTIVE });
  if (!news) return null;
  if (thumbnailBuffer) {
    // Xóa thumbnail cũ nếu có
    if (news.thumbnail) await upload.removeImages([news.thumbnail]);
    data.thumbnail = await upload.uploadToFolder(thumbnailBuffer, 'nhaviet/news');
  }
  Object.assign(news, { ...data, content: sanitize(data.content !== undefined ? data.content : news.content) });
  news.updatedBy.push({ account_id: adminId, updatedAt: new Date() });
  await news.save();
  return news;
};

module.exports.deleteNews = async (id, adminId) => {
  const news = await News.findOne({ _id: id, ...ACTIVE });
  if (!news) return null;
  news.deleted = true;
  news.deletedBy = { account_id: adminId, deletedAt: new Date() };
  await news.save();
  return news;
};
