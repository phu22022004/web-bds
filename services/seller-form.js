// Chuyển giữa dữ liệu tin trong DB và giá trị các ô của form đăng / sửa tin (và ngược lại: danh sách lựa chọn cho form).
const format = require('../helper/format');
const { PROPERTY_TYPES, TYPES_BY_PURPOSE, PROVINCES, provinceByName, DIRECTIONS, PACKAGES } = require('../helper/constants');
const { LEGALS, MAX_IMAGES } = require('../validates/seller/listing.validate');

// Giá trị ban đầu của form khi sửa tin
function toFormValues(l) {
  const negotiable = l.priceUnit === 'negotiable';
  let priceValue = '';
  let priceScale = 'billion';
  if (!negotiable && l.price) {
    if (l.purpose === 'rent') { priceScale = 'million'; priceValue = String(l.price / 1e6); }
    else if (l.price >= 1e9) { priceScale = 'billion'; priceValue = String(l.price / 1e9); }
    else { priceScale = 'million'; priceValue = String(l.price / 1e6); }
  }
  const a = l.address || {};
  const future = l.publishAt && new Date(l.publishAt) > new Date();
  return {
    purpose: l.purpose,
    propertyType: l.propertyType,
    province: (provinceByName[a.province] || {}).slug || '',
    district: a.district || '', ward: a.ward || '', street: a.street || '',
    title: l.title, description: l.description || '',
    priceValue: priceValue.replace('.', ','), priceScale, negotiable,
    area: l.area ? String(l.area).replace('.', ',') : '',
    bedrooms: l.bedrooms == null ? '' : String(l.bedrooms),
    bathrooms: l.bathrooms == null ? '' : String(l.bathrooms),
    floors: l.floors ? String(l.floors) : '',
    direction: l.direction || '', legal: l.legal || '',
    publishAt: future ? new Date(l.publishAt).toISOString().slice(0, 10) : '',
    contactName: (l.contact && l.contact.name) || '', contactPhone: (l.contact && l.contact.phone) || '',
    images: l.images || [],
    packageType: l.packageType || 'thuong',
    lat: l.location && l.location.lat ? String(l.location.lat) : '',
    lng: l.location && l.location.lng ? String(l.location.lng) : '',
  };
}

// Danh sách lựa chọn cho form (view và JavaScript dùng chung)
function formOptions() {
  const types = Object.fromEntries(
    Object.entries(TYPES_BY_PURPOSE).map(([p, list]) => [p, list.map((k) => ({ value: k, label: PROPERTY_TYPES[k] }))])
  );
  return {
    types,
    provinces: PROVINCES.map((p) => ({ value: p.slug, label: p.name })),
    directions: DIRECTIONS,
    legals: LEGALS,
    maxImages: MAX_IMAGES,
    imgSized: format.imgSized,
    packages: PACKAGES,
    packageKeys: ['thuong', 'bac', 'vang', 'kim-cuong'],
  };
}

module.exports = { toFormValues, formOptions };
