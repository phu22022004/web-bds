// Logic cho trang tin tức. GĐ1: dữ liệu mẫu tĩnh (lấy từ HTML gốc page5).
// GĐ2 sẽ thay bằng truy vấn Mongoose (News). Thời gian đăng sẽ dùng format.formatTimeAgo.

const img = (id, w) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=${w >= 1200 ? 85 : w >= 800 ? 85 : 80}`;

const A = { id: 'photo-1583417319070-4a69db38a482' };
const B = { id: 'photo-1521019795854-14e15f600980' };
const C = { id: 'photo-1535952548450-d7447587e733' };
const D = { id: 'photo-1689850312463-53e0cf7e1dfa' };
const E = { id: 'photo-1509030450996-dd1a26dda07a' };
const F = { id: 'photo-1558156827-5a746940d09f' };

module.exports.getNewsPage = async () => ({
  lead: { image: img(A.id, 1200), alt: 'Toàn cảnh thành phố hiện đại về đêm', category: 'TIN THỊ TRƯỜNG', title: 'VIP Coffee Talk: Khi Dữ Liệu Thị Trường Gặp Góc Nhìn Thực Chiến Từ Những Người Trong Nghề', meta: 'Hôm nay · 6 phút đọc' },
  minis: [
    { image: img(B.id, 800), category: 'TIN DỰ ÁN', title: 'T&A Trở Thành Đại Lý Phân Phối Dự Án Happy One Elite', meta: 'Hôm nay' },
    { image: img(C.id, 800), category: 'PHÂN TÍCH', title: 'Nhận Diện Cơ Hội Trong Thị Trường Bất Động Sản Phân Hóa', meta: 'Hôm qua' },
    { image: img(D.id, 800), category: 'TIN THỊ TRƯỜNG', title: 'Thị Trường Bất Động Sản Cuối 2026: Giao Dịch Chậm Lại', meta: 'Hôm qua' },
  ],
  articles: [
    { image: img(B.id, 800), category: 'TIN DỰ ÁN', title: 'T&A Trở Thành Đại Lý Phân Phối Dự Án Happy One Elite Của Vạn Xuân Group', meta: 'Hôm nay · 5 phút đọc', description: 'Sự kiện đánh dấu bước phát triển mới trong chiến lược phân phối các sản phẩm căn hộ chất lượng tại thị trường phía Nam.' },
    { image: img(C.id, 800), category: 'PHÂN TÍCH', title: 'Nhận Diện Cơ Hội Trong Thị Trường Bất Động Sản Phân Hóa', meta: 'Hôm qua · 5 phút đọc', description: 'Thị trường đang bước vào giai đoạn sàng lọc mạnh, mở ra cơ hội cho những nhà đầu tư có tầm nhìn dài hạn.' },
    { image: img(E.id, 800), category: 'QUY HOẠCH', title: 'Hạ Tầng Giao Thông Tạo Sức Bật Mới Cho Bất Động Sản Vùng Ven', meta: '2 ngày trước · 7 phút đọc', description: 'Các tuyến vành đai và cao tốc mới đang rút ngắn khoảng cách, thay đổi diện mạo nhiều khu đô thị vệ tinh.' },
    { image: img(F.id, 800), category: 'KIẾN TRÚC', title: 'Xu Hướng Chọn Không Gian Sống Xanh Của Người Mua Nhà Trẻ', meta: '3 ngày trước · 4 phút đọc', description: 'Người trẻ ưu tiên môi trường sống lành mạnh, tiện ích đầy đủ và kết nối giao thông thuận tiện.' },
  ],
  popular: [
    { title: 'Nhận Diện Cơ Hội Trong Thị Trường Bất Động Sản Phân Hóa', meta: 'Hôm nay' },
    { title: 'Hạ Tầng Giao Thông Tạo Sức Bật Mới Cho Bất Động Sản Vùng Ven', meta: 'Hôm qua' },
    { title: 'Thị Trường Bất Động Sản Cuối 2026: Giao Dịch Chậm Lại', meta: 'Hôm qua' },
    { title: 'Xu Hướng Chọn Không Gian Sống Xanh Của Người Mua Nhà Trẻ', meta: '2 ngày trước' },
  ],
  locations: [
    { name: 'Hà Nội', slug: 'ha-noi', image: img(A.id, 600) },
    { name: 'TP. Hồ Chí Minh', slug: 'ho-chi-minh', image: img(B.id, 600) },
    { name: 'Đà Nẵng', slug: 'da-nang', image: img(C.id, 600) },
    { name: 'Bình Dương', slug: 'binh-duong', image: img(D.id, 600) },
    { name: 'Đồng Nai', slug: 'dong-nai', image: img(E.id, 600) },
    { name: 'Hải Phòng', slug: 'hai-phong', image: img(F.id, 600) },
  ],
});
