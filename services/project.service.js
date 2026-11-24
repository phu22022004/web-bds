// Logic cho trang danh sách và chi tiết dự án (truy vấn MongoDB).
const Project = require('../models/project.model');
const Listing = require('../models/listing.model');
const format = require('../helper/format');
const { paginate } = require('../helper/pagination');
const { buildProjectQuery } = require('../helper/filters');
const { PROVINCES, provinceByName, PROJECT_STATUS, PROJECT_TYPES } = require('../helper/constants');
const { CARD_FIELDS, toProjectCard, toListingCard } = require('./mappers');

const PAGE_SIZE = 6;
const NOT_DELETED = { deleted: { $ne: true } };

// [GET] /du-an
module.exports.getProjectPage = async (query) => {
  const { filter, sort, params, sortKey } = buildProjectQuery(query);
  const total = await Project.countDocuments(filter);
  const pg = paginate({ page: query.page, limit: PAGE_SIZE, total });

  const [items, featured, areaRows] = await Promise.all([
    Project.find(filter).sort(sort).skip(pg.skip).limit(PAGE_SIZE).lean(),
    Project.find({ ...NOT_DELETED, featured: true }).sort({ createdAt: -1 }).limit(3).lean(),
    Project.aggregate([
      { $match: NOT_DELETED },
      { $group: { _id: '$address.province', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 5 },
    ]),
  ]);

  return {
    projects: items.map(toProjectCard),
    featured: featured.map(toProjectCard),
    areas: areaRows.map((r) => ({ name: r._id, slug: (provinceByName[r._id] || {}).slug, count: r.count })).filter((r) => r.slug),
    total, pg, params, sortKey,
    provinceOptions: PROVINCES.map((p) => ({ value: p.slug, label: p.name })),
    typeOptions: Object.entries(PROJECT_TYPES).map(([value, label]) => ({ value, label })),
    statusOptions: Object.entries(PROJECT_STATUS).map(([value, v]) => ({ value, label: v[0] })),
    hasFilter: Object.keys(params).some((k) => k !== 'sort'),
  };
};

// [GET] /du-an/:slug (null nếu không có)
module.exports.getProjectDetail = async (slug) => {
  const p = await Project.findOneAndUpdate({ slug, ...NOT_DELETED }, { $inc: { views: 1 } }, { returnDocument: 'after' }).lean();
  if (!p) return null;

  const [listings, related] = await Promise.all([
    Listing.find({ project: p._id, status: 'active', ...NOT_DELETED }).sort({ publishAt: -1 }).limit(4).select(CARD_FIELDS).lean(),
    Project.find({ ...NOT_DELETED, _id: { $ne: p._id }, 'address.province': p.address.province }).sort({ createdAt: -1 }).limit(3).lean(),
  ]);

  return {
    project: {
      ...toProjectCard(p),
      images: p.images || [],
      fullAddress: format.formatFullAddress(p.address),
      views: p.views,
    },
    listings: listings.map(toListingCard),
    related: related.map(toProjectCard),
  };
};
