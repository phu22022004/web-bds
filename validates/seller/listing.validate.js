// Kiểm tra dữ liệu form đăng / sửa tin ở SERVER. Trả về { values, errors, data }.
//  - values: dữ liệu đã làm sạch, dùng điền lại form khi có lỗi.
//  - errors: { tênTrường: 'thông báo tiếng Việt' }.
//  - data: dữ liệu sẵn sàng lưu vào Mongo (chỉ có khi không lỗi).
// Mọi giá trị chọn từ danh sách đều được so với whitelist, nên người dùng không thể gửi giá trị lạ.
const { TYPES_BY_PURPOSE, PROVINCES, provinceBySlug, DIRECTIONS, PACKAGE_KEYS } = require('../../helper/constants');
const { normalizePhone } = require('../client/user.validate');
const { isOwnImageUrl } = require('../../services/upload.service');

const LEGALS = ['Sổ đỏ/Sổ hồng', 'Hợp đồng mua bán', 'Sổ đỏ chính chủ', 'Đang chờ sổ'];
const { PACKAGES: PKG_LIMITS } = require('../../helper/constants');
const MAX_IMAGES = Math.max(...Object.values(PKG_LIMITS).map((p) => p.maxImages)); // 20 (kim-cuong)
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const oneLine = (v) => str(v).replace(/\s+/g, ' ');
const num = (v) => {
  const s = str(v).replace(/\s/g, '').replace(',', '.'); // "3,5" -> 3.5
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
};
const intOrEmpty = (v) => {
  const s = str(v);
  return s === '' ? null : /^\d{1,2}$/.test(s) ? Number(s) : NaN;
};

module.exports = (body = {}, userId) => {
  const purpose = body.purpose === 'rent' ? 'rent' : body.purpose === 'sale' ? 'sale' : '';
  const images = (Array.isArray(body.images) ? body.images : body.images ? [body.images] : []).map(str).filter(Boolean);
  const values = {
    purpose,
    packageType: PACKAGE_KEYS.includes(str(body.packageType)) ? str(body.packageType) : 'thuong',
    propertyType: str(body.propertyType),
    province: str(body.province),
    district: oneLine(body.district),
    ward: oneLine(body.ward),
    street: oneLine(body.street),
    title: oneLine(body.title),
    description: str(body.description).replace(/\r\n/g, '\n'),
    priceValue: str(body.priceValue),
    priceScale: body.priceScale === 'million' ? 'million' : 'billion',
    negotiable: body.negotiable === 'on' || body.negotiable === 'true',
    area: str(body.area),
    bedrooms: str(body.bedrooms),
    bathrooms: str(body.bathrooms),
    floors: str(body.floors),
    direction: str(body.direction),
    legal: str(body.legal),
    publishAt: str(body.publishAt),
    contactName: oneLine(body.contactName),
    contactPhone: normalizePhone(body.contactPhone),
    images,
    lat: num(body.lat),
    lng: num(body.lng),
  };
  const errors = {};

  // Bước 1: loại tin
  if (!purpose) errors.purpose = 'Vui lòng chọn loại tin: bán hoặc cho thuê';
  if (purpose && !TYPES_BY_PURPOSE[purpose].includes(values.propertyType)) errors.propertyType = 'Vui lòng chọn loại nhà đất phù hợp';

  // Bước 2: địa chỉ
  const prov = provinceBySlug[values.province];
  if (!prov) errors.province = 'Vui lòng chọn tỉnh / thành phố';
  if (values.district.length < 2) errors.district = 'Vui lòng nhập quận / huyện';
  else if (values.district.length > 60) errors.district = 'Quận / huyện không được dài quá 60 ký tự';
  if (values.ward.length > 60) errors.ward = 'Phường / xã không được dài quá 60 ký tự';
  if (values.street.length > 80) errors.street = 'Tên đường không được dài quá 80 ký tự';

  // Bước 3: thông tin chính
  if (values.title.length < 10) errors.title = 'Tiêu đề cần ít nhất 10 ký tự để người xem hiểu rõ tin của bạn';
  else if (values.title.length > 120) errors.title = 'Tiêu đề không được dài quá 120 ký tự';
  if (values.description.length < 30) errors.description = 'Mô tả cần ít nhất 30 ký tự';
  else if (values.description.length > 5000) errors.description = 'Mô tả không được dài quá 5.000 ký tự';

  let price = 0;
  let priceUnit = purpose === 'rent' ? 'per_month' : 'total';
  if (values.negotiable) {
    priceUnit = 'negotiable';
  } else {
    const v = num(values.priceValue);
    const scale = values.priceScale === 'million' ? 1e6 : 1e9;
    price = Math.round(v * (purpose === 'rent' ? 1e6 : scale));
    // Giới hạn hợp lý để tránh nhập nhầm số 0
    const [min, max] = purpose === 'rent' ? [1e5, 1e10] : [1e6, 1e12];
    if (!Number.isFinite(v) || v <= 0) errors.priceValue = 'Vui lòng nhập giá, hoặc chọn "Thỏa thuận"';
    else if (price < min || price > max) errors.priceValue = purpose === 'rent' ? 'Giá thuê chưa hợp lý, hãy kiểm tra lại (đơn vị: triệu đồng/tháng)' : 'Giá bán chưa hợp lý, hãy kiểm tra lại đơn vị (tỷ hoặc triệu)';
  }

  const area = num(values.area);
  if (!Number.isFinite(area) || area < 1 || area > 100000) errors.area = 'Diện tích phải từ 1 đến 100.000 m²';
  const bedrooms = intOrEmpty(values.bedrooms);
  const bathrooms = intOrEmpty(values.bathrooms);
  const floors = intOrEmpty(values.floors);
  if (Number.isNaN(bedrooms) || (bedrooms !== null && bedrooms > 20)) errors.bedrooms = 'Số phòng ngủ phải từ 0 đến 20';
  if (Number.isNaN(bathrooms) || (bathrooms !== null && bathrooms > 20)) errors.bathrooms = 'Số phòng vệ sinh phải từ 0 đến 20';
  if (Number.isNaN(floors) || (floors !== null && (floors < 1 || floors > 99))) errors.floors = 'Số tầng phải từ 1 đến 99';
  if (values.direction && !DIRECTIONS.includes(values.direction)) errors.direction = 'Hướng không hợp lệ';
  if (values.legal && !LEGALS.includes(values.legal)) errors.legal = 'Giấy tờ pháp lý không hợp lệ';

  let publishAt = null;
  if (values.publishAt) {
    const d = new Date(values.publishAt + 'T00:00:00');
    const now = new Date();
    const max = new Date(now.getTime() + 30 * 86400000);
    if (Number.isNaN(d.getTime())) errors.publishAt = 'Ngày hẹn hiển thị không hợp lệ';
    else if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) errors.publishAt = 'Ngày hẹn hiển thị không được ở quá khứ';
    else if (d > max) errors.publishAt = 'Chỉ được hẹn hiển thị trong vòng 30 ngày tới';
    else publishAt = d;
  }

  // Bước 4: ảnh — giới hạn theo gói tin
  const pkgLimit = (PKG_LIMITS[values.packageType] || PKG_LIMITS.thuong).maxImages;
  if (images.length < 1) errors.images = 'Vui lòng tải lên ít nhất 1 ảnh';
  else if (images.length > pkgLimit) errors.images = `Gói "${(PKG_LIMITS[values.packageType] || PKG_LIMITS.thuong).label}" chỉ cho phép tối đa ${pkgLimit} ảnh. Hãy xóa bớt.`;
  else if (!images.every((u) => isOwnImageUrl(u, userId)) || new Set(images).size !== images.length) errors.images = 'Có ảnh không hợp lệ, hãy xóa ảnh đó và tải lại';

  // Bước 5: liên hệ
  if (values.contactName.length < 2) errors.contactName = 'Vui lòng nhập tên người liên hệ';
  else if (values.contactName.length > 60) errors.contactName = 'Tên không được dài quá 60 ký tự';
  if (!/^0\d{9}$/.test(values.contactPhone)) errors.contactPhone = 'Số điện thoại phải có 10 chữ số, bắt đầu bằng số 0';

  const data = Object.keys(errors).length
    ? null
    : {
        purpose,
        packageType: values.packageType,
        propertyType: values.propertyType,
        title: values.title,
        description: values.description,
        price,
        priceUnit,
        area,
        address: { province: prov.name, district: values.district, ward: values.ward || undefined, street: values.street || undefined },
        bedrooms: bedrooms === null ? undefined : bedrooms,
        bathrooms: bathrooms === null ? undefined : bathrooms,
        floors: floors === null ? 0 : floors,
        direction: values.direction || undefined,
        legal: values.legal || undefined,
        images,
        contact: { name: values.contactName, phone: values.contactPhone },
        publishAt: publishAt || undefined,
        location: (Number.isFinite(values.lat) && Number.isFinite(values.lng)) ? { lat: values.lat, lng: values.lng } : undefined,
      };
  return { values, errors, data };
};

// Bước nào chứa trường lỗi (để mở lại đúng bước khi server báo lỗi)
module.exports.STEP_OF = {
  purpose: 1, propertyType: 1, packageType: 1,
  province: 2, district: 2, ward: 2, street: 2,
  title: 3, description: 3, priceValue: 3, area: 3, bedrooms: 3, bathrooms: 3, floors: 3, direction: 3, legal: 3, publishAt: 3,
  images: 4,
  contactName: 5, contactPhone: 5,
};
module.exports.LEGALS = LEGALS;
module.exports.MAX_IMAGES = MAX_IMAGES;
module.exports.PROVINCES = PROVINCES;
