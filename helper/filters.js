// Đọc và kiểm tra tham số lọc từ query string, đổi sang điều kiện truy vấn Mongo.
// Mọi giá trị đều được so với danh sách cho phép (whitelist) nên không thể chèn toán tử Mongo từ URL.
const { PROPERTY_TYPES, TYPES_BY_PURPOSE, provinceBySlug, DIRECTIONS } = require('./constants');

const TY = 1e9;
const TR = 1e6;

// Khoảng giá theo mục đích. Giá lưu trong DB theo VND.
const PRICE_RANGES = {
  sale: [
    { value: 'lt3', label: 'Dưới 3 tỷ', max: 3 * TY },
    { value: '3-10', label: '3 – 10 tỷ', min: 3 * TY, max: 10 * TY },
    { value: '10-30', label: '10 – 30 tỷ', min: 10 * TY, max: 30 * TY },
    { value: 'gt30', label: 'Trên 30 tỷ', min: 30 * TY },
  ],
  rent: [
    { value: 'lt5', label: 'Dưới 5 triệu/tháng', max: 5 * TR },
    { value: '5-10', label: '5 – 10 triệu/tháng', min: 5 * TR, max: 10 * TR },
    { value: '10-20', label: '10 – 20 triệu/tháng', min: 10 * TR, max: 20 * TR },
    { value: '20-40', label: '20 – 40 triệu/tháng', min: 20 * TR, max: 40 * TR },
    { value: 'gt40', label: 'Trên 40 triệu/tháng', min: 40 * TR },
  ],
};

const AREA_RANGES = [
  { value: 'lt30', label: 'Dưới 30 m²', max: 30 },
  { value: '30-50', label: '30 – 50 m²', min: 30, max: 50 },
  { value: '50-80', label: '50 – 80 m²', min: 50, max: 80 },
  { value: '80-120', label: '80 – 120 m²', min: 80, max: 120 },
  { value: '120-300', label: '120 – 300 m²', min: 120, max: 300 },
  { value: 'gt300', label: 'Trên 300 m²', min: 300 },
];

const BEDROOMS = [
  { value: '1', label: '1 phòng', min: 1 },
  { value: '2', label: '2 phòng', min: 2 },
  { value: '3', label: '3 phòng', min: 3 },
  { value: '4', label: '4+ phòng', min: 4 },
];

const FLOORS = [
  { value: '1', label: '1 tầng', min: 1, max: 1 },
  { value: '2', label: '2 tầng', min: 2, max: 2 },
  { value: '3', label: '3 tầng', min: 3, max: 3 },
  { value: '4', label: '4 tầng', min: 4, max: 4 },
  { value: '5+', label: '5+ tầng', min: 5 },
];

// Sắp xếp. Luôn thêm _id để thứ tự ổn định khi trùng giá trị (tránh trùng/mất bản ghi khi phân trang).
const SORTS = {
  newest: { publishAt: -1, _id: -1 },
  'price-asc': { price: 1, _id: 1 },
  'price-desc': { price: -1, _id: -1 },
  featured: { featured: -1, publishAt: -1, _id: -1 },
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pick = (list, value) => list.find((x) => x.value === value);
const str = (v) => (typeof v === 'string' ? v.trim() : '');

const rangeCond = (r) => {
  const c = {};
  if (r.min !== undefined) c.$gte = r.min;
  if (r.max !== undefined) c.$lt = r.max;
  return c;
};

// Dựng điều kiện lọc tin đăng. Trả về { filter, sort, params } (params: giá trị đã chuẩn hóa để điền lại vào form và URL)
function buildListingQuery(purpose, query = {}) {
  const params = {};
  const filter = { purpose, status: 'active', deleted: { $ne: true } };

  const keyword = str(query.keyword).slice(0, 80);
  if (keyword) {
    params.keyword = keyword;
    const re = new RegExp(escapeRegex(keyword), 'i');
    filter.$or = [{ title: re }, { 'address.province': re }, { 'address.ward': re }, { 'address.street': re }];
  }

  const type = str(query.propertyType);
  if (TYPES_BY_PURPOSE[purpose].includes(type)) { params.propertyType = type; filter.propertyType = type; }

  const prov = provinceBySlug[str(query.province)];
  if (prov) { params.province = prov.slug; filter['address.province'] = prov.name; }

  const price = pick(PRICE_RANGES[purpose], str(query.price));
  if (price) { params.price = price.value; filter.price = rangeCond(price); }

  const area = pick(AREA_RANGES, str(query.area));
  if (area) { params.area = area.value; filter.area = rangeCond(area); }

  const bed = pick(BEDROOMS, str(query.bedrooms));
  if (bed) { params.bedrooms = bed.value; filter.bedrooms = { $gte: bed.min }; }

  const floor = pick(FLOORS, str(query.floors));
  if (floor) {
    params.floors = floor.value;
    filter.floors = floor.max !== undefined ? { $gte: floor.min, $lte: floor.max } : { $gte: floor.min };
  }

  const direction = str(query.direction);
  if (DIRECTIONS.includes(direction)) { params.direction = direction; filter.direction = direction; }

  const sortKey = SORTS[str(query.sort)] ? str(query.sort) : 'newest';
  if (sortKey !== 'newest') params.sort = sortKey;

  return { filter, sort: SORTS[sortKey], params, sortKey };
}

// Dự án: keyword, province, type, status, sort (newest | name-asc)
const PROJECT_SORTS = { newest: { createdAt: -1, _id: -1 }, 'name-asc': { name: 1, _id: 1 } };
function buildProjectQuery(query = {}) {
  const { PROJECT_STATUS, PROJECT_TYPES } = require('./constants');
  const params = {};
  const filter = { deleted: { $ne: true } };
  const keyword = str(query.keyword).slice(0, 80);
  if (keyword) {
    params.keyword = keyword;
    const re = new RegExp(escapeRegex(keyword), 'i');
    filter.$or = [{ name: re }, { developer: re }, { 'address.province': re }, { 'address.ward': re }];
  }
  const prov = provinceBySlug[str(query.province)];
  if (prov) { params.province = prov.slug; filter['address.province'] = prov.name; }
  if (PROJECT_TYPES[str(query.type)]) { params.type = str(query.type); filter.type = params.type; }
  if (PROJECT_STATUS[str(query.status)]) { params.status = str(query.status); filter.status = params.status; }
  const sortKey = PROJECT_SORTS[str(query.sort)] ? str(query.sort) : 'newest';
  if (sortKey !== 'newest') params.sort = sortKey;
  return { filter, sort: PROJECT_SORTS[sortKey], params, sortKey };
}

// Tin tức: keyword, category
function buildNewsQuery(query = {}) {
  const params = {};
  const filter = { status: 'published', deleted: { $ne: true } };
  const keyword = str(query.keyword).slice(0, 80);
  if (keyword) {
    params.keyword = keyword;
    const re = new RegExp(escapeRegex(keyword), 'i');
    filter.$or = [{ title: re }, { summary: re }];
  }
  return { filter, params };
}

module.exports = {
  PRICE_RANGES, AREA_RANGES, BEDROOMS, FLOORS, DIRECTIONS, PROPERTY_TYPES, escapeRegex,
  buildListingQuery, buildProjectQuery, buildNewsQuery,
};
