// Logic cho trang danh sách và chi tiết tin bán / cho thuê (truy vấn MongoDB).
const Listing = require('../models/listing.model');
const News = require('../models/news.model');
const format = require('../helper/format');
const { paginate } = require('../helper/pagination');
const { buildListingQuery, PRICE_RANGES, AREA_RANGES, BEDROOMS, FLOORS } = require('../helper/filters');
const { PROPERTY_TYPES, TYPES_BY_PURPOSE, PROVINCES, provinceByName, DIRECTIONS } = require('../helper/constants');
const { BASE, CARD_FIELDS, toListingCard, toNewsCard } = require('./mappers');

const PAGE_SIZE = 10;
const ACTIVE = { status: 'active', deleted: { $ne: true } };

// Nội dung chữ riêng của từng mục đích (giữ nguyên văn bản của thiết kế gốc)
const CONFIG = {
  sale: {
    purpose: 'sale',
    pageTitle: 'Nhà đất bán trên toàn quốc | Nhà Việt',
    metaDescription: 'Nhà đất bán trên toàn quốc - Căn hộ, nhà riêng, biệt thự giá tốt cập nhật mỗi ngày.',
    css: '/css/page2.css',
    heroClass: '',
    hero: { eyebrow: 'Khám phá không gian sống lý tưởng', title: 'Nhà đất bán trên toàn quốc', sub: 'Hàng nghìn tin đăng được xác thực, cập nhật mỗi ngày giúp bạn tìm đúng ngôi nhà mong muốn.' },
    keywordPlaceholder: 'Tìm theo khu vực, dự án hoặc từ khóa...',
    typeLabel: 'Loại bất động sản',
    typeAll: 'Tất cả nhà đất',
    provinceAll: 'Trên toàn quốc',
    priceLabel: 'Mức giá',
    breadcrumbLabel: 'Nhà đất bán',
    heading: 'Mua bán nhà đất trên toàn quốc',
    totalSuffix: 'bất động sản đang được rao bán',
    sortOptions: [{ value: 'newest', label: 'Tin mới nhất' }, { value: 'price-asc', label: 'Giá thấp đến cao' }, { value: 'price-desc', label: 'Giá cao đến thấp' }, { value: 'featured', label: 'Tin nổi bật' }],
    regionTitle: 'Mua bán nhà đất theo khu vực',
    newsTitle: 'Tin tức nổi bật',
    newsLinkText: 'Xem tất cả →',
    seller: { small: 'Dành cho người bán', title: 'Tiếp cận hàng triệu khách hàng tiềm năng', text: 'Đăng tin nhanh chóng và quản lý hiệu quả ngay hôm nay.', button: 'Đăng tin miễn phí' },
    emptyText: 'Chưa có tin bán nào phù hợp với bộ lọc của bạn.',
  },
  rent: {
    purpose: 'rent',
    pageTitle: 'Nhà đất cho thuê trên toàn quốc | Nhà Việt',
    metaDescription: 'Nhà đất cho thuê trên toàn quốc - Căn hộ, nhà nguyên căn, phòng trọ, mặt bằng kinh doanh giá tốt nhất.',
    css: '/css/page3.css',
    heroClass: 'rent-hero',
    hero: { eyebrow: 'Không gian sống tiện nghi, linh hoạt', title: 'Nhà đất cho thuê trên toàn quốc', sub: 'Hàng nghìn tin đăng cho thuê căn hộ, nhà nguyên căn, phòng trọ, mặt bằng kinh doanh giá tốt cập nhật mỗi ngày.' },
    keywordPlaceholder: 'Tìm theo khu vực, đường, dự án hoặc loại hình cho thuê...',
    typeLabel: 'Loại bất động sản cho thuê',
    typeAll: 'Tất cả loại hình',
    provinceAll: 'Trên toàn quốc',
    priceLabel: 'Mức giá thuê',
    breadcrumbLabel: 'Nhà đất cho thuê',
    heading: 'Cho thuê nhà đất trên toàn quốc',
    totalSuffix: 'bất động sản đang được cho thuê',
    sortOptions: [{ value: 'newest', label: 'Tin mới nhất' }, { value: 'price-asc', label: 'Giá thuê: Thấp đến cao' }, { value: 'price-desc', label: 'Giá thuê: Cao đến thấp' }, { value: 'featured', label: 'Tin nổi bật nhất' }],
    regionTitle: 'Cho thuê nhà đất theo khu vực',
    newsTitle: 'Cẩm nang người đi thuê',
    newsLinkText: 'Xem tất cả tin tức →',
    seller: { small: 'Dành cho chủ nhà & môi giới', title: 'Tiếp cận hàng triệu khách thuê tiềm năng', text: 'Đăng tin cho thuê nhanh chóng, quản lý thông minh và chốt hợp đồng dễ dàng ngay hôm nay.', button: 'Đăng tin cho thuê miễn phí' },
    emptyText: 'Chưa có tin cho thuê nào phù hợp với bộ lọc của bạn.',
  },
};

// Số tin theo tỉnh (một aggregate, không truy vấn lặp)
async function regionCounts(purpose, limit = 6) {
  const rows = await Listing.aggregate([
    { $match: { purpose, ...ACTIVE } },
    { $group: { _id: '$address.province', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: limit },
  ]);
  return rows.map((r) => ({ name: r._id, slug: (provinceByName[r._id] || {}).slug, count: r.count })).filter((r) => r.slug);
}

// [GET] /nha-dat-ban hoặc /nha-dat-cho-thue
module.exports.getListingPage = async (purpose, query) => {
  const cfg = CONFIG[purpose];
  const { filter, sort: baseSort, params, sortKey } = buildListingQuery(purpose, query);
  // Ưu tiên tin gói cao hơn (Kim Cương > Vàng > Bạc > Thường), sau đó theo sort chính
  const sort = { packageOrder: -1, ...baseSort };

  const total = await Listing.countDocuments(filter);
  const pg = paginate({ page: query.page, limit: PAGE_SIZE, total });

  // Các truy vấn độc lập chạy song song
  const newsFilter = purpose === 'rent' ? { category: 'CẨM NANG' } : { featured: true };
  const [items, regions, news] = await Promise.all([
    Listing.find(filter).sort(sort).skip(pg.skip).limit(PAGE_SIZE).select(CARD_FIELDS).lean(),
    regionCounts(purpose),
    News.find({ status: 'published', deleted: { $ne: true }, ...newsFilter }).sort({ publishAt: -1 }).limit(4).select('title slug').lean(),
  ]);

  return {
    ...cfg,
    basePath: BASE[purpose],
    priceUnit: purpose === 'rent' ? 'per_month' : 'total',
    listings: items.map(toListingCard),
    total, pg, params, sortKey,
    // Dữ liệu cho các ô lọc
    typeOptions: TYPES_BY_PURPOSE[purpose].map((v) => ({ value: v, label: PROPERTY_TYPES[v] })),
    provinceOptions: PROVINCES.map((p) => ({ value: p.slug, label: p.name })),
    priceOptions: PRICE_RANGES[purpose],
    areaOptions: AREA_RANGES,
    bedroomOptions: BEDROOMS,
    floorOptions: FLOORS,
    directionOptions: DIRECTIONS.map((d) => ({ value: d, label: d })),
    regions: regions.map((r) => ({ ...r, url: `${BASE[purpose]}?province=${r.slug}` })),
    news: news.map((n) => ({ title: n.title, url: `/tin-tuc/${n.slug}` })),
    hasFilter: Object.keys(params).some((k) => k !== 'sort'),
  };
};

// [GET] /nha-dat-ban/:slug  (trả null nếu không có hoặc chưa được duyệt)
// incrementViews: false khi đã đếm lượt xem trong phiên này (debounce bằng cookie)
module.exports.getListingDetail = async (purpose, slug, incrementViews = true) => {
  const l = incrementViews
    ? await Listing.findOneAndUpdate(
        { slug, purpose, ...ACTIVE },
        { $inc: { views: 1 } },
        { returnDocument: 'after' }
      ).populate('project', 'name slug').lean()
    : await Listing.findOne({ slug, purpose, ...ACTIVE }).populate('project', 'name slug').lean();
  if (!l) return null;

  const similar = await Listing.find({
    purpose, ...ACTIVE, _id: { $ne: l._id }, 'address.province': l.address.province,
  }).sort({ publishAt: -1 }).limit(4).select(CARD_FIELDS).lean();

  const card = toListingCard(l);
  return {
    listing: {
      ...card,
      code: l.code,
      description: l.description,
      images: l.images || [],
      project: l.project,
      views: l.views,
      hasOwner: !!l.user,
      packageLabel: card.packageLabel,
      packageTone: card.packageTone,
      location: l.location && l.location.lat ? { lat: l.location.lat, lng: l.location.lng } : null,
      priceText: format.formatPrice(l.price, l.priceUnit),
      areaText: format.formatArea(l.area),
      fullAddress: format.formatFullAddress(l.address),
      province: l.address.province,
      direction: l.direction,
      legal: l.legal,
      bedrooms: l.bedrooms,
      bathrooms: l.bathrooms,
      floors: l.floors,
      contactName: l.contact && l.contact.name,
      phoneMasked: format.maskPhone(l.contact && l.contact.phone),
      postedAt: format.formatDate(l.publishAt),
      expiresAt: format.formatDate(l.expiresAt),
    },
    similar: similar.map(toListingCard),
  };
};

// [GET] /nha-dat-ban/:slug/so-dien-thoai  -> số điện thoại đầy đủ (chỉ trả khi người xem bấm "Hiện số")
module.exports.getListingPhone = async (purpose, slug) => {
  const l = await Listing.findOne({ slug, purpose, ...ACTIVE }).select('contact').lean();
  return l && l.contact ? format.formatPhone(l.contact.phone) : null;
};

module.exports.DIRECTIONS = DIRECTIONS;
