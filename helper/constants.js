// Hằng số dùng chung: loại nhà đất, tỉnh thành, trạng thái dự án.

// Loại bất động sản: key lưu trong DB -> nhãn hiển thị
const PROPERTY_TYPES = {
  apartment: 'Căn hộ chung cư',
  house: 'Nhà riêng',
  villa: 'Biệt thự, liền kề',
  land: 'Đất nền',
  shophouse: 'Shophouse, nhà phố thương mại',
  room: 'Phòng trọ, nhà trọ',
  office: 'Văn phòng',
  commercial: 'Mặt bằng kinh doanh',
  studio: 'Căn hộ dịch vụ, Studio',
};

// Loại hình hiển thị trong ô lọc theo từng mục đích
const TYPES_BY_PURPOSE = {
  sale: ['apartment', 'house', 'villa', 'land', 'shophouse'],
  rent: ['apartment', 'house', 'room', 'commercial', 'office', 'studio'],
};

// Tỉnh thành (slug dùng trên URL, name lưu trong DB). image: ảnh ô "theo địa điểm" ở trang chủ.
const unsplash = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=80`;
// Ảnh minh họa dùng lại theo vòng cho mọi tỉnh/thành (các id ảnh có sẵn từ Unsplash)
const PROVINCE_IMAGES = [
  'photo-1583417319070-4a69db38a482', 'photo-1521019795854-14e15f600980', 'photo-1558156827-5a746940d09f',
  'photo-1535952548450-d7447587e733', 'photo-1509030450996-dd1a26dda07a', 'photo-1590855639250-5e9a52395cc9',
  'photo-1586320416601-217f2be29f67', 'photo-1762792013200-d474b123e1b8', 'photo-1689850312463-53e0cf7e1dfa',
];
// 34 đơn vị hành chính cấp tỉnh từ 1/7/2025 (6 thành phố trực thuộc TW + 28 tỉnh).
// Địa chỉ còn 3 cấp: [số nhà/đường] - [xã/phường/đặc khu] - [tỉnh/thành phố], bỏ cấp quận/huyện.
const PROVINCE_LIST = [
  ['ha-noi', 'Hà Nội'], ['ho-chi-minh', 'Hồ Chí Minh'], ['hai-phong', 'Hải Phòng'],
  ['da-nang', 'Đà Nẵng'], ['can-tho', 'Cần Thơ'], ['hue', 'Huế'],
  ['lai-chau', 'Lai Châu'], ['dien-bien', 'Điện Biên'], ['son-la', 'Sơn La'],
  ['lang-son', 'Lạng Sơn'], ['cao-bang', 'Cao Bằng'], ['tuyen-quang', 'Tuyên Quang'],
  ['lao-cai', 'Lào Cai'], ['thai-nguyen', 'Thái Nguyên'], ['phu-tho', 'Phú Thọ'],
  ['bac-ninh', 'Bắc Ninh'], ['hung-yen', 'Hưng Yên'], ['ninh-binh', 'Ninh Bình'],
  ['quang-ninh', 'Quảng Ninh'], ['thanh-hoa', 'Thanh Hóa'], ['nghe-an', 'Nghệ An'],
  ['ha-tinh', 'Hà Tĩnh'], ['quang-tri', 'Quảng Trị'], ['quang-ngai', 'Quảng Ngãi'],
  ['gia-lai', 'Gia Lai'], ['khanh-hoa', 'Khánh Hòa'], ['lam-dong', 'Lâm Đồng'],
  ['dak-lak', 'Đắk Lắk'], ['dong-nai', 'Đồng Nai'], ['tay-ninh', 'Tây Ninh'],
  ['dong-thap', 'Đồng Tháp'], ['an-giang', 'An Giang'], ['vinh-long', 'Vĩnh Long'],
  ['ca-mau', 'Cà Mau'],
];
const PROVINCES = PROVINCE_LIST.map(([slug, name], i) => ({
  slug, name, image: unsplash(PROVINCE_IMAGES[i % PROVINCE_IMAGES.length]),
}));
const provinceBySlug = Object.fromEntries(PROVINCES.map((p) => [p.slug, p]));
const provinceByName = Object.fromEntries(PROVINCES.map((p) => [p.name, p]));

// Trạng thái dự án: key -> [nhãn, class CSS thêm vào .status]
const PROJECT_STATUS = {
  selling: ['Đang mở bán', ''],
  upcoming: ['Sắp mở bán', 'upcoming'],
  handed_over: ['Đã bàn giao', 'handed-over'],
};

const PROJECT_TYPES = {
  apartment: 'Căn hộ chung cư',
  urban: 'Khu đô thị mới',
  complex: 'Khu phức hợp',
};

const DIRECTIONS = ['Đông', 'Tây', 'Nam', 'Bắc', 'Đông Nam', 'Đông Bắc', 'Tây Nam', 'Tây Bắc'];

// Gói tin: key lưu DB -> { label, days, tone CSS, order ưu tiên (0=thấp) }
const PACKAGES = {
  thuong:      { label: 'Tin Thường',        days:  30, tone: 'neutral', order: 0, maxImages:  5, price:       0, desc: 'Miễn phí · 30 ngày · 5 ảnh' },
  bac:         { label: 'Tin Bạc',           days:  60, tone: 'info',    order: 1, maxImages: 10, price:  200000, desc: '200.000đ · 60 ngày · 10 ảnh' },
  vang:        { label: 'Tin Vàng',          days:  90, tone: 'gold',    order: 2, maxImages: 15, price:  500000, desc: '500.000đ · 90 ngày · 15 ảnh · Nổi bật' },
  'kim-cuong': { label: 'Tin VIP Kim Cương', days: 180, tone: 'diamond', order: 3, maxImages: 20, price: 1000000, desc: '1.000.000đ · 180 ngày · 20 ảnh · Ưu tiên đầu' },
};
const PACKAGE_KEYS = Object.keys(PACKAGES);

module.exports = {
  PROPERTY_TYPES, TYPES_BY_PURPOSE, PROVINCES, provinceBySlug, provinceByName,
  PROJECT_STATUS, PROJECT_TYPES, DIRECTIONS, PACKAGES, PACKAGE_KEYS,
};
