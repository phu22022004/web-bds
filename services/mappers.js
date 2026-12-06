// Đổi document Mongo (lean) sang dữ liệu sẵn sàng cho view. Dùng chung cho nhiều trang.
const format = require('../helper/format');
const { PROPERTY_TYPES, PROJECT_STATUS, PROJECT_TYPES, provinceByName, PACKAGES } = require('../helper/constants');

const BASE = { sale: '/nha-dat-ban', rent: '/nha-dat-cho-thue' };
const lcfirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

// Các trường cần cho card tin đăng (select khi truy vấn danh sách để giảm dữ liệu tải về)
const CARD_FIELDS = 'purpose propertyType title slug price priceUnit area bedrooms bathrooms address images featured badge publishAt contact.name packageType packageOrder';

function bedLabel(l) {
  if (l.bedrooms) return `${l.bedrooms} PN`;
  if (l.propertyType === 'commercial') return 'Mặt bằng';
  if (l.propertyType === 'office') return 'Văn phòng';
  if (l.propertyType === 'land') return 'Đất nền';
  return '';
}

// Card tin đăng (trang chủ, danh sách, tin tương tự)
function toListingCard(l) {
  const photos = (l.images || []).length;
  return {
    id: String(l._id),
    title: l.title,
    url: `${BASE[l.purpose]}/${l.slug}`,
    price: l.price,
    priceUnit: l.priceUnit,
    area: l.area,
    ppm: l.priceUnit === 'total' ? format.formatPricePerM2(l.price, l.area) : l.priceUnit === 'per_month' ? format.formatPricePerM2(l.price, l.area) : '',
    bedrooms: l.bedrooms,
    bedLabel: bedLabel(l),
    bathLabel: l.bathrooms ? `${l.bathrooms} WC` : '',
    address: format.formatAddress(l.address),
    image: (l.images || [])[0],
    alt: l.title,
    photos: photos ? `1 / ${photos}` : '',
    label: l.badge || (l.featured ? 'Tin nổi bật' : ''),
    featured: !!l.featured,
    posted: `Đăng ${lcfirst(format.formatTimeAgo(l.publishAt))}`,
    sellerInitials: format.initials(l.contact && l.contact.name),
    typeLabel: PROPERTY_TYPES[l.propertyType],
    packageType: l.packageType || 'thuong',
    packageLabel: (PACKAGES[l.packageType] || PACKAGES.thuong).label,
    packageTone: (PACKAGES[l.packageType] || PACKAGES.thuong).tone,
  };
}

function toProjectCard(p) {
  const [statusLabel, statusClass] = PROJECT_STATUS[p.status] || PROJECT_STATUS.selling;
  return {
    name: p.name,
    url: `/du-an/${p.slug}`,
    tag: p.tag,
    typeLabel: PROJECT_TYPES[p.type],
    statusLabel, statusClass,
    address: format.formatAddress(p.address, ['ward', 'district', 'province']),
    province: p.address && p.address.province,
    provinceSlug: ((p.address && provinceByName[p.address.province]) || {}).slug,
    image: (p.images || [])[0],
    description: p.description,
    areaRange: p.areaRange,
    priceRange: p.priceRange,
    developer: p.developer,
  };
}

function toNewsCard(n) {
  return {
    title: n.title,
    url: `/tin-tuc/${n.slug}`,
    image: n.thumbnail,
    category: n.category,
    summary: n.summary,
    meta: `${format.formatTimeAgo(n.publishAt)} · ${n.readMinutes} phút đọc`,
    when: format.formatTimeAgo(n.publishAt),
    views: n.views,
  };
}

module.exports = { BASE, CARD_FIELDS, toListingCard, toProjectCard, toNewsCard };
