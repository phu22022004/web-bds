// Logic cho trang chủ. GĐ1: dữ liệu mẫu tĩnh (lấy từ HTML gốc).
// GĐ2 sẽ thay bằng truy vấn Mongoose (Listing nổi bật, thống kê...), controller không phải đổi.

const unsplash = (id, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=85`;

module.exports.getHomeData = async () => ({
  stats: [
    { value: '120.000+', label: 'Tin đang hiển thị' },
    { value: '63', label: 'Tỉnh thành' },
    { value: '2.500+', label: 'Dự án nổi bật' },
    { value: '15 năm', label: 'Đồng hành cùng bạn' },
  ],
  listings: [
    { title: 'Căn hộ cao cấp view sông, nội thất sang trọng', price: 6.8e9, area: 92, bedrooms: 2, address: 'Thủ Đức, TP. Hồ Chí Minh', image: unsplash('photo-1655265173214-77882268bc64'), alt: 'Căn hộ hiện đại với cửa kính lớn', featured: true, postedLabel: 'Đăng hôm nay', sellerInitials: 'NV' },
    { title: 'Bán căn hộ trung tâm, ban công rộng thoáng', price: 4.2e9, area: 76, bedrooms: 2, address: 'Cầu Giấy, Hà Nội', image: unsplash('photo-1655265173852-ad4a9b704490'), alt: 'Phòng ngủ căn hộ nhìn ra thành phố', featured: true, postedLabel: 'Đăng hôm nay', sellerInitials: 'NV' },
    { title: 'Nhà phố hiện đại trong khu dân cư yên tĩnh', price: 12.5e9, area: 120, bedrooms: 4, address: 'Hải Châu, Đà Nẵng', image: unsplash('photo-1586320416601-217f2be29f67'), alt: 'Nhà phố hiện đại màu trắng', featured: true, postedLabel: 'Đăng hôm nay', sellerInitials: 'NV' },
    { title: 'Căn hộ thiết kế tinh tế, đầy đủ tiện nghi', price: 3.9e9, area: 68, bedrooms: 2, address: 'Nam Từ Liêm, Hà Nội', image: unsplash('photo-1655265173703-84c855c4d870'), alt: 'Phòng ăn căn hộ hiện đại', featured: true, postedLabel: 'Đăng hôm nay', sellerInitials: 'NV' },
  ],
  // cls (c1..c4) quyết định ảnh nền trong homepage.css
  categories: [
    { cls: 'c1', name: 'Căn hộ chung cư', count: 12480 },
    { cls: 'c2', name: 'Nhà riêng', count: 8250 },
    { cls: 'c3', name: 'Biệt thự, liền kề', count: 3120 },
    { cls: 'c4', name: 'Đất nền', count: 9840 },
  ],
});
