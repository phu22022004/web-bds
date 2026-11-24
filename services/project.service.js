// Logic cho trang danh sách dự án. GĐ1: dữ liệu mẫu tĩnh (lấy từ HTML gốc page4).
// GĐ2 sẽ thay bằng truy vấn Mongoose (Project) + lọc/phân trang.

const big = (id) => `https://images.unsplash.com/${id}?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=900&h=620`;
const thumb = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=300&q=80`;

module.exports.getProjectPage = async () => ({
  total: 1286,
  // status: selling (Đang mở bán) | upcoming (Sắp mở bán) | handed_over (Đã bàn giao)
  projects: [
    { name: 'The Privé', tag: 'Nổi bật', type: 'Căn hộ chung cư', status: 'selling', address: 'Phường An Phú, TP. Thủ Đức, Hồ Chí Minh', image: big('photo-1768364635394-a3832eb6b815'), thumb: thumb('photo-1768364635394-a3832eb6b815'), province: 'Hồ Chí Minh', description: 'Khu căn hộ cao cấp ven sông sở hữu không gian sống riêng tư, hệ tiện ích khép kín và kết nối thuận tiện đến trung tâm thành phố.' },
    { name: 'Sun Urban City', tag: 'Mới', type: 'Khu đô thị mới', status: 'selling', address: 'Phường Lam Hạ, TP. Phủ Lý, Hà Nam', image: big('photo-1768364635456-b2b6f11e8013'), thumb: thumb('photo-1768364635456-b2b6f11e8013'), province: 'Hà Nam', description: 'Đại đô thị nghỉ dưỡng quy mô lớn với công viên lễ hội, quảng trường trung tâm và hệ sinh thái tiện ích đa dạng cho mọi thế hệ.' },
    { name: 'Vinhomes Green City', type: 'Khu đô thị mới', status: 'upcoming', address: 'Thị trấn Hậu Nghĩa, Đức Hòa, Long An', image: big('photo-1768364635906-074df30f5b4c'), thumb: thumb('photo-1768364635906-074df30f5b4c'), province: 'Long An', description: 'Thành phố xanh phía Tây với quy hoạch đồng bộ, kiến tạo chuẩn sống hiện đại trong không gian thiên nhiên rộng mở.' },
    { name: 'The Global City', type: 'Khu phức hợp', status: 'selling', address: 'Phường An Phú, TP. Thủ Đức, Hồ Chí Minh', image: big('photo-1774516793216-ac0cf37ae405'), province: 'Hồ Chí Minh', description: 'Khu đô thị phức hợp chuẩn quốc tế với kênh đào nhạc nước, dãy nhà phố thương mại và chuỗi tiện ích sôi động.' },
  ],
  featuredCount: 3, // 3 dự án đầu hiện ở sidebar "Dự án nổi bật"
  areas: [
    { name: 'Hồ Chí Minh', slug: 'ho-chi-minh', count: 1252 },
    { name: 'Hà Nội', slug: 'ha-noi', count: 986 },
    { name: 'Bình Dương', slug: 'binh-duong', count: 364 },
    { name: 'Đồng Nai', slug: 'dong-nai', count: 287 },
    { name: 'Đà Nẵng', slug: 'da-nang', count: 176 },
  ],
});
