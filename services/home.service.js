// Logic cho trang chủ: tin nổi bật, thống kê, danh mục, tin tức, dự án nổi bật, theo địa điểm (truy vấn MongoDB).
const Listing = require('../models/listing.model');
const Project = require('../models/project.model');
const News = require('../models/news.model');
const format = require('../helper/format');
const { PROPERTY_TYPES, PROVINCES, provinceByName } = require('../helper/constants');
const { CARD_FIELDS, toListingCard, toProjectCard, toNewsCard } = require('./mappers');
const { FLOORS } = require('../helper/filters');

const ACTIVE = { status: 'active', deleted: { $ne: true } };
// Danh mục "Tìm theo nhu cầu": class c1..c4 quyết định ảnh nền trong homepage.css
const CATEGORIES = [
  { cls: 'c1', type: 'apartment' },
  { cls: 'c2', type: 'house' },
  { cls: 'c3', type: 'villa' },
  { cls: 'c4', type: 'land' },
];

module.exports.getHomeData = async () => {
  const [featured, byType, byProvince, projectCount, projects, news, total] = await Promise.all([
    Listing.find({ ...ACTIVE, featured: true }).sort({ publishAt: -1 }).limit(8).select(CARD_FIELDS).lean(),
    Listing.aggregate([{ $match: ACTIVE }, { $group: { _id: '$propertyType', count: { $sum: 1 } } }]),
    Listing.aggregate([
      { $match: ACTIVE },
      { $group: { _id: '$address.province', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 6 },
    ]),
    Project.countDocuments({ deleted: { $ne: true } }),
    Project.find({ deleted: { $ne: true }, featured: true }).sort({ createdAt: -1 }).limit(6).lean(),
    News.find({ status: 'published', deleted: { $ne: true } }).sort({ featured: -1, publishAt: -1 }).limit(5).lean(),
    Listing.countDocuments(ACTIVE),
  ]);

  const typeCount = Object.fromEntries(byType.map((r) => [r._id, r.count]));
  const newsCards = news.map(toNewsCard);

  return {
    stats: [
      { value: format.formatNumber(total), label: 'Tin đang hiển thị' },
      { value: '63', label: 'Tỉnh thành' },
      { value: format.formatNumber(projectCount), label: 'Dự án nổi bật' },
      { value: '15 năm', label: 'Đồng hành cùng bạn' },
    ],
    listings: featured.map(toListingCard),
    categories: CATEGORIES.map((c) => ({
      cls: c.cls,
      name: PROPERTY_TYPES[c.type],
      count: typeCount[c.type] || 0,
      url: `/nha-dat-ban?propertyType=${c.type}`,
    })),
    newsLead: newsCards[0] || null,
    newsList: newsCards.slice(1),
    projects: projects.map(toProjectCard),
    locations: byProvince
      .filter((r) => provinceByName[r._id])
      .map((r) => ({ name: r._id, count: r.count, image: provinceByName[r._id].image, url: `/nha-dat-ban?province=${provinceByName[r._id].slug}` })),
    provinceOptions: PROVINCES.map((p) => ({ value: p.slug, label: p.name })),
    floorOptions: FLOORS,
  };
};
