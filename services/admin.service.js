// Logic quản trị: dashboard, duyệt/từ chối tin đăng.
const Listing = require('../models/listing.model');
const User = require('../models/user.model');
const { paginate } = require('../helper/pagination');
const { escapeRegex } = require('../helper/filters');
const format = require('../helper/format');
const { PROPERTY_TYPES } = require('../helper/constants');

const PAGE_SIZE = 15;
const ACTIVE = { deleted: { $ne: true } };

// ----- Dashboard -----

module.exports.getDashboardCounts = async () => {
  const Project = require('../models/project.model');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const week = new Date(today); week.setDate(week.getDate() - 6);

  const [pending, totalListings, totalUsers, totalProjects, activeListings, rejectedListings, newUsersWeek, newListingsWeek, listingsByPkg] = await Promise.all([
    Listing.countDocuments({ status: 'pending', ...ACTIVE }),
    Listing.countDocuments(ACTIVE),
    User.countDocuments(ACTIVE),
    Project.countDocuments(ACTIVE),
    Listing.countDocuments({ status: 'active', ...ACTIVE }),
    Listing.countDocuments({ status: 'rejected', ...ACTIVE }),
    User.countDocuments({ ...ACTIVE, createdAt: { $gte: week } }),
    Listing.countDocuments({ ...ACTIVE, createdAt: { $gte: week } }),
    Listing.aggregate([
      { $match: { ...ACTIVE } },
      { $group: { _id: '$packageType', count: { $sum: 1 } } },
    ]),
  ]);

  const pkgMap = Object.fromEntries(listingsByPkg.map((r) => [r._id, r.count]));

  return {
    pending, totalListings, totalUsers, totalProjects,
    activeListings, rejectedListings, newUsersWeek, newListingsWeek,
    pkgMap,
  };
};

// ----- Tin đăng -----

// Danh sách tin (có lọc theo trạng thái, tìm theo mã/tiêu đề)
module.exports.listListings = async (query) => {
  const { tab = 'pending', q = '', page } = query;

  const filter = { ...ACTIVE };
  if (tab && tab !== 'all') filter.status = tab;
  if (q.trim()) {
    const re = escapeRegex(q.trim());
    filter.$or = [{ title: { $regex: re, $options: 'i' } }, { code: { $regex: re, $options: 'i' } }];
  }

  const total = await Listing.countDocuments(filter);
  const pg = paginate({ page, limit: PAGE_SIZE, total });

  const items = await Listing.find(filter)
    .sort({ createdAt: -1 })
    .skip(pg.skip)
    .limit(PAGE_SIZE)
    .select('title code status purpose propertyType price priceUnit area address images contact publishAt expiresAt user rejectReason createdAt')
    .populate('user', 'fullName email')
    .lean();

  const { PACKAGES } = require('../helper/constants');
  return {
    rows: items.map((l) => {
      const pkg = PACKAGES[l.packageType] || PACKAGES.thuong;
      return {
        id: l._id.toString(),
        title: l.title,
        code: l.code,
        status: l.status,
        purpose: l.purpose,
        type: l.propertyType,
        price: format.formatPrice(l.price, l.priceUnit),
        area: format.formatArea(l.area),
        province: l.address && l.address.province,
        thumbnail: l.images && l.images[0],
        contact: l.contact,
        seller: l.user,
        sellerName: l.user ? l.user.fullName : '—',
        packageLabel: pkg.label,
        packageTone: pkg.tone,
        rejectReason: l.rejectReason,
        createdAt: format.formatDate(l.createdAt),
        publishAt: format.formatDate(l.publishAt),
        expiresAt: format.formatDate(l.expiresAt),
        url: `/${l.purpose === 'sale' ? 'nha-dat-ban' : 'nha-dat-cho-thue'}/${l.slug}`,
      };
    }),
    pg,
  };
};

// Chi tiết 1 tin để admin xem trước khi duyệt
module.exports.getListingDetail = async (id) => {
  const l = await Listing.findOne({ _id: id, ...ACTIVE })
    .populate('user', 'fullName email phone')
    .populate('project', 'name slug')
    .lean();
  if (!l) return null;
  return {
    id: l._id.toString(),
    title: l.title,
    code: l.code,
    status: l.status,
    purpose: l.purpose,
    propertyType: PROPERTY_TYPES[l.propertyType] || l.propertyType,
    price: format.formatPrice(l.price, l.priceUnit),
    area: format.formatArea(l.area),
    address: format.formatFullAddress(l.address),
    bedrooms: l.bedrooms,
    bathrooms: l.bathrooms,
    direction: l.direction,
    legal: l.legal,
    description: l.description,
    images: l.images || [],
    contact: l.contact,
    seller: l.user,
    project: l.project,
    rejectReason: l.rejectReason,
    publishAt: l.publishAt,
    expiresAt: l.expiresAt,
    createdAt: l.createdAt,
    slug: l.slug,
  };
};

// Duyệt tin: cho phép admin đặt publishAt (mặc định = ngay bây giờ)
module.exports.approveListing = async (id, adminId, publishAt) => {
  const { PACKAGES } = require('../helper/constants');
  const l = await Listing.findOne({ _id: id, ...ACTIVE, status: { $in: ['pending', 'scheduled'] } });
  if (!l) return null;
  const now = new Date();
  const pub = publishAt ? new Date(publishAt) : now;
  l.status = pub > now ? 'scheduled' : 'active';
  l.publishAt = pub;
  // Tính hạn hiển thị theo gói tin (Thường 30, Bạc 45, Vàng 60, Kim Cương 90 ngày)
  const days = (PACKAGES[l.packageType] || PACKAGES.thuong).days;
  l.expiresAt = new Date(pub.getTime() + days * 86400000);
  l.rejectReason = undefined;
  l.updatedBy.push({ account_id: adminId, updatedAt: now });
  await l.save();
  return { status: l.status, expiresAt: l.expiresAt };
};

// Từ chối tin
module.exports.rejectListing = async (id, adminId, reason) => {
  const l = await Listing.findOne({ _id: id, ...ACTIVE, status: { $in: ['pending', 'active', 'scheduled'] } });
  if (!l) return null;
  l.status = 'rejected';
  l.rejectReason = reason;
  l.updatedBy.push({ account_id: adminId, updatedAt: new Date() });
  await l.save();
  return { status: l.status };
};
