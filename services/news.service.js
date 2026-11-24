// Logic cho trang tin tức (truy vấn MongoDB). content là HTML nên luôn sanitize trước khi đưa ra view.
const sanitizeHtml = require('sanitize-html');
const News = require('../models/news.model');
const format = require('../helper/format');
const { paginate } = require('../helper/pagination');
const { buildNewsQuery } = require('../helper/filters');
const { PROVINCES } = require('../helper/constants');
const { toNewsCard } = require('./mappers');

const PAGE_SIZE = 6;
const PUBLISHED = { status: 'published', deleted: { $ne: true } };

// Chỉ cho phép các thẻ nội dung bài viết thông thường; loại script, style, sự kiện onclick...
const cleanHtml = (html) =>
  sanitizeHtml(html || '', {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'h2', 'h3', 'figure', 'figcaption'],
    allowedAttributes: { a: ['href', 'title', 'target', 'rel'], img: ['src', 'alt', 'width', 'height', 'loading'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
  });

const locations = PROVINCES.slice(0, 6).map((p) => ({ name: p.name, url: `/nha-dat-ban?province=${p.slug}`, image: p.image }));

// [GET] /tin-tuc
module.exports.getNewsPage = async (query) => {
  const { filter, params } = buildNewsQuery(query);
  const total = await News.countDocuments(filter);
  const pg = paginate({ page: query.page, limit: PAGE_SIZE, total });
  const showHighlights = pg.page === 1 && !params.keyword;

  const [articles, highlights, popular] = await Promise.all([
    News.find(filter).sort({ publishAt: -1, _id: -1 }).skip(pg.skip).limit(PAGE_SIZE).lean(),
    showHighlights ? News.find({ ...PUBLISHED, featured: true }).sort({ publishAt: -1 }).limit(4).lean() : [],
    News.find(PUBLISHED).sort({ views: -1, _id: 1 }).limit(4).lean(),
  ]);

  const cards = highlights.map(toNewsCard);
  return {
    lead: cards[0] || null,
    minis: cards.slice(1),
    articles: articles.map(toNewsCard),
    popular: popular.map(toNewsCard),
    locations,
    total, pg, params,
  };
};

// [GET] /tin-tuc/:slug (null nếu không có)
module.exports.getNewsDetail = async (slug) => {
  const n = await News.findOneAndUpdate({ slug, ...PUBLISHED }, { $inc: { views: 1 } }, { returnDocument: 'after' }).lean();
  if (!n) return null;
  const [related, popular] = await Promise.all([
    News.find({ ...PUBLISHED, _id: { $ne: n._id }, category: n.category }).sort({ publishAt: -1 }).limit(3).lean(),
    News.find({ ...PUBLISHED, _id: { $ne: n._id } }).sort({ views: -1 }).limit(4).lean(),
  ]);
  return {
    article: { ...toNewsCard(n), content: cleanHtml(n.content), date: format.formatDate(n.publishAt) },
    related: related.map(toNewsCard),
    popular: popular.map(toNewsCard),
  };
};
