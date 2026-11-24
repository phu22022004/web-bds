// Logic cho trang danh sách tin bán / cho thuê. GĐ1: dữ liệu mẫu tĩnh (lấy từ HTML gốc page2, page3).
// GĐ2 sẽ thay bằng truy vấn Mongoose + lọc/sắp xếp/phân trang theo query string.

const unsplash = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=85`;

const regionOf = (name, slug, count) => ({ name, slug, count });

const SALE = {
  purpose: 'sale',
  pageTitle: 'Nhà đất bán trên toàn quốc | Nhà Việt',
  metaDescription: 'Nhà đất bán trên toàn quốc - Căn hộ, nhà riêng, biệt thự giá tốt cập nhật mỗi ngày.',
  css: '/css/page2.css',
  heroClass: '',
  hero: {
    eyebrow: 'Khám phá không gian sống lý tưởng',
    title: 'Nhà đất bán trên toàn quốc',
    sub: 'Hàng nghìn tin đăng được xác thực, cập nhật mỗi ngày giúp bạn tìm đúng ngôi nhà mong muốn.',
  },
  searchAction: '/nha-dat-ban',
  keywordPlaceholder: 'Tìm theo khu vực, dự án hoặc từ khóa...',
  typeLabel: 'Loại bất động sản',
  types: ['Tất cả nhà đất', 'Căn hộ chung cư', 'Nhà riêng', 'Biệt thự'],
  filters: [
    { name: 'province', label: 'Khu vực', options: ['Trên toàn quốc', 'Hồ Chí Minh', 'Hà Nội'] },
    { name: 'price', label: 'Mức giá', options: ['Mức giá', 'Dưới 3 tỷ', '3 – 10 tỷ'] },
    { name: 'area', label: 'Diện tích', options: ['Diện tích', 'Dưới 100 m²', '100 – 300 m²'] },
    { name: 'bedrooms', label: 'Số phòng ngủ', options: ['Số phòng ngủ', '2 phòng', '3+ phòng'] },
  ],
  breadcrumbLabel: 'Nhà đất bán',
  heading: 'Mua bán nhà đất trên toàn quốc',
  total: 68239,
  totalSuffix: 'bất động sản đang được rao bán',
  sortOptions: ['Tin mới nhất', 'Giá thấp đến cao', 'Tin nổi bật'],
  loadMoreText: 'Xem thêm bất động sản',
  loadMoreHref: '/nha-dat-ban?page=2',
  regionTitle: 'Mua bán nhà đất theo khu vực',
  regionBase: '/nha-dat-ban',
  regions: [
    regionOf('Hồ Chí Minh', 'ho-chi-minh', 24893), regionOf('Hà Nội', 'ha-noi', 19246),
    regionOf('Đà Nẵng', 'da-nang', 4812), regionOf('Bình Dương', 'binh-duong', 3997),
    regionOf('Đồng Nai', 'dong-nai', 3245), regionOf('Khánh Hòa', 'khanh-hoa', 2138),
  ],
  newsTitle: 'Tin tức nổi bật',
  newsLinkText: 'Xem tất cả →',
  news: [
    'Thị trường bất động sản bước vào chu kỳ mới: Cơ hội nào cho người mua nhà?',
    'Lãi suất vay mua nhà tháng này tại các ngân hàng có gì thay đổi?',
    '5 lưu ý pháp lý quan trọng trước khi xuống tiền mua căn hộ',
    'Những khu vực có tiềm năng tăng giá tốt trong 3 năm tới',
  ],
  seller: {
    small: 'Dành cho người bán',
    title: 'Tiếp cận hàng triệu khách hàng tiềm năng',
    text: 'Đăng tin nhanh chóng và quản lý hiệu quả ngay hôm nay.',
    button: 'Đăng tin miễn phí',
  },
  listings: [
    { image: unsplash('photo-1755504370627-f3bc99dcedd5'), alt: 'Biệt thự ven sông hiện đại', label: 'Tin nổi bật', photos: '1 / 8', title: 'Bán biệt thự ven sông Vinhomes Central Park, view trực diện Landmark 81', price: 42e9, area: 320, ppm: '131,25 tr/m²', bedLabel: '5 PN', bathLabel: '6 WC', address: 'Bình Thạnh, Hồ Chí Minh', posted: 'Đăng hôm nay' },
    { image: unsplash('photo-1764426389351-c41e7d87fd45'), alt: 'Nhà phố thiết kế hiện đại', photos: '1 / 12', title: 'Nhà phố thiết kế hiện đại, 2 mặt thoáng, khu dân cư yên tĩnh', price: 12.8e9, area: 96, ppm: '133,3 tr/m²', bedLabel: '4 PN', bathLabel: '4 WC', address: 'Thủ Đức, Hồ Chí Minh', posted: 'Đăng 2 giờ trước' },
    { image: unsplash('photo-1643376452268-b78979edbc87'), alt: 'Căn hộ cao cấp', label: 'Tin nổi bật', photos: '1 / 10', title: 'Căn hộ 3 phòng ngủ cao cấp, ban công rộng, full nội thất nhập khẩu', price: 8.5e9, area: 118, ppm: '72 tr/m²', bedLabel: '3 PN', bathLabel: '2 WC', address: 'Nam Từ Liêm, Hà Nội', posted: 'Đăng hôm qua' },
    { image: unsplash('photo-1702902111874-8181f1e36269'), alt: 'Shophouse mặt tiền đại lộ', photos: '1 / 8', title: 'Shophouse mặt tiền đại lộ, vị trí kinh doanh sầm uất, sổ đỏ lâu dài', price: 25e9, area: 150, ppm: '166,7 tr/m²', bedLabel: '4 PN', bathLabel: '5 WC', address: 'Gia Lâm, Hà Nội', posted: 'Đăng 2 ngày trước' },
  ],
};

const RENT = {
  purpose: 'rent',
  pageTitle: 'Nhà đất cho thuê trên toàn quốc | Nhà Việt',
  metaDescription: 'Nhà đất cho thuê trên toàn quốc - Căn hộ, nhà nguyên căn, phòng trọ, mặt bằng kinh doanh giá tốt nhất.',
  css: '/css/page3.css',
  heroClass: 'rent-hero',
  hero: {
    eyebrow: 'Không gian sống tiện nghi, linh hoạt',
    title: 'Nhà đất cho thuê trên toàn quốc',
    sub: 'Hàng nghìn tin đăng cho thuê căn hộ, nhà nguyên căn, phòng trọ, mặt bằng kinh doanh giá tốt cập nhật mỗi ngày.',
  },
  searchAction: '/nha-dat-cho-thue',
  keywordPlaceholder: 'Tìm theo khu vực, đường, dự án hoặc loại hình cho thuê...',
  typeLabel: 'Loại bất động sản cho thuê',
  types: ['Tất cả loại hình', 'Căn hộ chung cư', 'Nhà riêng / Nhà nguyên căn', 'Phòng trọ, nhà trọ', 'Mặt bằng kinh doanh', 'Văn phòng', 'Căn hộ dịch vụ, Studio'],
  filters: [
    { name: 'province', label: 'Khu vực', options: ['Trên toàn quốc', 'TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Bình Dương'] },
    { name: 'price', label: 'Mức giá thuê', options: ['Mức giá thuê', 'Dưới 5 triệu/tháng', '5 – 10 triệu/tháng', '10 – 20 triệu/tháng', '20 – 40 triệu/tháng', 'Trên 40 triệu/tháng'] },
    { name: 'area', label: 'Diện tích', options: ['Diện tích', 'Dưới 30 m²', '30 – 50 m²', '50 – 80 m²', '80 – 120 m²', 'Trên 120 m²'] },
    { name: 'bedrooms', label: 'Số phòng ngủ', options: ['Số phòng ngủ', '1 phòng (Studio)', '2 phòng', '3+ phòng'] },
  ],
  breadcrumbLabel: 'Nhà đất cho thuê',
  heading: 'Cho thuê nhà đất trên toàn quốc',
  total: 42180,
  totalSuffix: 'bất động sản đang được cho thuê',
  sortOptions: ['Tin mới nhất', 'Giá thuê: Thấp đến cao', 'Giá thuê: Cao đến thấp', 'Tin nổi bật nhất'],
  loadMoreText: 'Xem thêm bất động sản cho thuê',
  loadMoreHref: '/nha-dat-cho-thue?page=2',
  regionTitle: 'Cho thuê nhà đất theo khu vực',
  regionBase: '/nha-dat-cho-thue',
  regions: [
    regionOf('Hồ Chí Minh', 'ho-chi-minh', 18520), regionOf('Hà Nội', 'ha-noi', 14190),
    regionOf('Đà Nẵng', 'da-nang', 3420), regionOf('Bình Dương', 'binh-duong', 2870),
    regionOf('Đồng Nai', 'dong-nai', 1650), regionOf('Khánh Hòa', 'khanh-hoa', 1230),
  ],
  newsTitle: 'Cẩm nang người đi thuê',
  newsLinkText: 'Xem tất cả tin tức →',
  news: [
    '5 điều khoản quan trọng trong hợp đồng thuê nhà cần lưu ý kỹ',
    'Kinh nghiệm kiểm tra hiện trạng thiết bị và công tơ điện nước khi nhận nhà',
    'Bí quyết thương lượng giá thuê và tiền đặt cọc hợp lý với chủ nhà',
    'Thủ tục đăng ký tạm trú cho người thuê nhà chuẩn xác và nhanh nhất',
  ],
  seller: {
    small: 'Dành cho chủ nhà & môi giới',
    title: 'Tiếp cận hàng triệu khách thuê tiềm năng',
    text: 'Đăng tin cho thuê nhanh chóng, quản lý thông minh và chốt hợp đồng dễ dàng ngay hôm nay.',
    button: 'Đăng tin cho thuê miễn phí',
  },
  listings: [
    { image: unsplash('photo-1522708323590-d24dbb6b0267'), alt: 'Căn hộ Masteri Thảo Điền view hồ bơi', label: 'Tin nổi bật', photos: '1 / 10', title: 'Cho thuê căn hộ cao cấp Masteri Thảo Điền, full nội thất xịn, view thoáng', price: 18e6, area: 74, ppm: '243.000 đ/m²', bedLabel: '2 PN', bathLabel: '2 WC', address: 'Thảo Điền, TP. Thủ Đức, Hồ Chí Minh', posted: 'Đăng 15 phút trước' },
    { image: unsplash('photo-1512917774080-9991f1c4c750'), alt: 'Nhà nguyên căn mặt tiền ngõ ô tô', photos: '1 / 14', title: 'Nhà nguyên căn 4 tầng ngõ ô tô tránh, phù hợp vừa ở gia đình vừa làm công ty', price: 26e6, area: 85, ppm: '305.000 đ/m²', bedLabel: '4 PN', bathLabel: '4 WC', address: 'Dịch Vọng Hậu, Cầu Giấy, Hà Nội', posted: 'Đăng 1 giờ trước' },
    { image: unsplash('photo-1502672260266-1c1ef2d93688'), alt: 'Studio cao cấp ban công thoáng', label: 'Giá tốt', photos: '1 / 8', title: 'Căn hộ dịch vụ Studio ban công rộng, đầy đủ đồ gia dụng, gần ngã tư Hàng Xanh', price: 7.5e6, area: 38, ppm: '197.000 đ/m²', bedLabel: '1 PN', bathLabel: '1 WC', address: 'Phường 25, Bình Thạnh, Hồ Chí Minh', posted: 'Đăng 3 giờ trước' },
    { image: unsplash('photo-1600585154340-be6161a56a0c'), alt: 'Mặt bằng kinh doanh mặt tiền đường lớn', label: 'Tin nổi bật', photos: '1 / 12', title: 'Cho thuê mặt bằng kinh doanh mặt tiền đường lớn, vỉa hè 6m, thông sàn tiện mở showroom', price: 45e6, area: 120, ppm: '375.000 đ/m²', bedLabel: 'Mặt bằng', bathLabel: '2 WC', address: 'Hải Châu, Đà Nẵng', posted: 'Đăng hôm nay' },
    { image: unsplash('photo-1560448204-e02f11c3d0e2'), alt: 'Căn hộ Vinhomes Smart City 2PN', photos: '1 / 9', title: 'Căn hộ Vinhomes Smart City 2PN+1 sạch đẹp, view vườn Nhật, miễn phí quản lý', price: 9e6, area: 64, ppm: '140.000 đ/m²', bedLabel: '2 PN', bathLabel: '2 WC', address: 'Tây Mỗ, Nam Từ Liêm, Hà Nội', posted: 'Đăng hôm nay' },
    { image: unsplash('photo-1600607687939-ce8a6c25118c'), alt: 'Penthouse view sông sang trọng', label: 'VIP', photos: '1 / 16', title: 'Penthouse view sông Sài Gòn đẳng cấp, thiết kế Indochine sang trọng, sân vườn riêng', price: 65e6, area: 210, ppm: '309.000 đ/m²', bedLabel: '3 PN', bathLabel: '4 WC', address: 'An Khánh, TP. Thủ Đức, Hồ Chí Minh', posted: 'Đăng hôm qua' },
  ],
};

const PAGES = { sale: SALE, rent: RENT };

// purpose: 'sale' | 'rent'
module.exports.getListingPage = async (purpose) => {
  const page = PAGES[purpose];
  return { ...page, priceUnit: purpose === 'rent' ? 'per_month' : 'total' };
};
