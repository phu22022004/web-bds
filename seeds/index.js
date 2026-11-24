// Nạp dữ liệu mẫu vào MongoDB:  npm run seed
// CHỈ dùng dữ liệu tự tạo (tên dự án, tiêu đề, SĐT đều hư cấu). Ảnh lấy từ Unsplash (giấy phép tự do), ghi nguồn trong README.
// Script XÓA dữ liệu cũ của 3 collection listings / projects / news rồi nạp lại; KHÔNG đụng tới users hay collection khác.
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const database = require('../config/database');
const Listing = require('../models/listing.model');
const Project = require('../models/project.model');
const News = require('../models/news.model');

const img = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=85`;
const proj = (id) => `https://images.unsplash.com/${id}?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=1200&h=820`;
const HOUR = 3600 * 1000;
const now = Date.now();

// ------------------------------------------------------------------ DỰ ÁN
const PROJECT_IMGS = ['photo-1768364635394-a3832eb6b815', 'photo-1768364635456-b2b6f11e8013', 'photo-1768364635906-074df30f5b4c', 'photo-1774516793216-ac0cf37ae405'];
const projectData = [
  ['Sông Xanh Residence', 'apartment', 'selling', 'Hồ Chí Minh', 'TP. Thủ Đức', 'Phường An Phú', 'Công ty CP Địa ốc Bình Minh', '45 – 120 m²', 'Từ 3,2 tỷ', 'Nổi bật', true, 'Khu căn hộ cao cấp ven sông sở hữu không gian sống riêng tư, hệ tiện ích khép kín và kết nối thuận tiện đến trung tâm thành phố.'],
  ['Hồ Sen Urban City', 'urban', 'selling', 'Hà Nam', 'TP. Phủ Lý', 'Phường Lam Hạ', 'Tập đoàn An Cư Land', '75 – 200 m²', 'Từ 2,1 tỷ', 'Mới', true, 'Đại đô thị nghỉ dưỡng quy mô lớn với công viên trung tâm, quảng trường và hệ sinh thái tiện ích đa dạng cho mọi thế hệ.'],
  ['Thung Lũng Xanh Green City', 'urban', 'upcoming', 'Long An', 'Đức Hòa', 'Thị trấn Hậu Nghĩa', 'Công ty TNHH Phát triển Đô thị Hoa Sen', '60 – 180 m²', 'Từ 1,8 tỷ', null, true, 'Thành phố xanh phía Tây với quy hoạch đồng bộ, kiến tạo chuẩn sống hiện đại trong không gian thiên nhiên rộng mở.'],
  ['Kênh Đào Global Park', 'complex', 'selling', 'Hồ Chí Minh', 'TP. Thủ Đức', 'Phường An Phú', 'Công ty CP Bất động sản Thịnh Vượng Việt', '50 – 250 m²', 'Từ 4,5 tỷ', null, true, 'Khu đô thị phức hợp với kênh đào cảnh quan, dãy nhà phố thương mại và chuỗi tiện ích sôi động.'],
  ['Ánh Dương Tower', 'apartment', 'selling', 'Hà Nội', 'Cầu Giấy', 'Phường Dịch Vọng', 'Công ty CP Địa ốc Bình Minh', '55 – 110 m²', 'Từ 3,8 tỷ', null, false, 'Tòa tháp căn hộ giữa trung tâm, thiết kế nhiều ánh sáng tự nhiên, gần trường học, bệnh viện và tuyến metro.'],
  ['Cát Vàng Beach Villas', 'complex', 'upcoming', 'Đà Nẵng', 'Ngũ Hành Sơn', 'Phường Hòa Hải', 'Tập đoàn An Cư Land', '200 – 450 m²', 'Từ 14 tỷ', 'Mới', false, 'Quần thể biệt thự biển với hồ bơi riêng, phù hợp ở và khai thác du lịch lưu trú.'],
  ['Bình An Garden', 'apartment', 'selling', 'Bình Dương', 'Thuận An', 'Phường Bình Chuẩn', 'Công ty CP Bất động sản Thịnh Vượng Việt', '48 – 85 m²', 'Từ 1,6 tỷ', null, false, 'Tổ hợp căn hộ vườn dành cho gia đình trẻ, gần khu công nghiệp và trung tâm hành chính.'],
  ['Đông Phương Complex', 'complex', 'selling', 'Đồng Nai', 'Biên Hòa', 'Phường Tân Hiệp', 'Công ty TNHH Phát triển Đô thị Hoa Sen', '60 – 160 m²', 'Từ 2,4 tỷ', null, false, 'Khu phức hợp thương mại, nhà ở và công viên nội khu, kết nối cao tốc và sân bay.'],
  ['Vịnh Ngọc Residence', 'apartment', 'handed_over', 'Hải Phòng', 'Lê Chân', 'Phường An Biên', 'Công ty CP Địa ốc Bình Minh', '52 – 130 m²', 'Từ 2,9 tỷ', null, false, 'Dự án đã bàn giao, cư dân đã vào ở, đầy đủ tiện ích hồ bơi, phòng gym và khu vui chơi trẻ em.'],
  ['Sunrise Bay Nha Trang', 'apartment', 'selling', 'Khánh Hòa', 'Nha Trang', 'Phường Vĩnh Hải', 'Tập đoàn An Cư Land', '40 – 95 m²', 'Từ 2,2 tỷ', null, false, 'Căn hộ view vịnh, thích hợp nghỉ dưỡng và cho thuê, cách bãi biển vài phút đi bộ.'],
  ['Riverside Park Long Biên', 'urban', 'upcoming', 'Hà Nội', 'Long Biên', 'Phường Phúc Lợi', 'Công ty CP Bất động sản Thịnh Vượng Việt', '70 – 190 m²', 'Từ 5,1 tỷ', null, false, 'Khu đô thị ven sông Hồng với công viên bờ kè, trường quốc tế và trung tâm thương mại.'],
  ['Sen Hồng City', 'urban', 'selling', 'Hồ Chí Minh', 'TP. Thủ Đức', 'Phường Long Thạnh Mỹ', 'Công ty TNHH Phát triển Đô thị Hoa Sen', '60 – 150 m²', 'Từ 3,0 tỷ', null, false, 'Khu đô thị xanh gần ga metro, nhiều công viên nội khu và đường đi bộ ven kênh.'],
  ['An Phát Lakeside', 'urban', 'handed_over', 'Hà Nam', 'TP. Phủ Lý', 'Phường Thanh Châu', 'Tập đoàn An Cư Land', '80 – 220 m²', 'Từ 1,9 tỷ', null, false, 'Khu nhà ở ven hồ đã hoàn thiện hạ tầng, an ninh 24/7 và nhiều tiện ích cộng đồng.'],
  ['Tây Hồ Heritage', 'complex', 'upcoming', 'Hà Nội', 'Tây Hồ', 'Phường Quảng An', 'Công ty CP Địa ốc Bình Minh', '85 – 300 m²', 'Từ 9,5 tỷ', 'Mới', false, 'Quần thể căn hộ và biệt thự cao cấp cạnh Hồ Tây, thiết kế cảm hứng kiến trúc truyền thống.'],
];

// ------------------------------------------------------------------ TIN ĐĂNG
const ID = {
  s: ['photo-1755504370627-f3bc99dcedd5', 'photo-1764426389351-c41e7d87fd45', 'photo-1643376452268-b78979edbc87', 'photo-1702902111874-8181f1e36269', 'photo-1655265173214-77882268bc64', 'photo-1655265173852-ad4a9b704490', 'photo-1586320416601-217f2be29f67', 'photo-1655265173703-84c855c4d870', 'photo-1762792013200-d474b123e1b8', 'photo-1590855639250-5e9a52395cc9'],
  r: ['photo-1522708323590-d24dbb6b0267', 'photo-1512917774080-9991f1c4c750', 'photo-1502672260266-1c1ef2d93688', 'photo-1600585154340-be6161a56a0c', 'photo-1560448204-e02f11c3d0e2', 'photo-1600607687939-ce8a6c25118c'],
};
// [loại, tiêu đề, giá (VND), diện tích, PN, WC, ảnh]
const SALE_BASES = [
  ['villa', 'Bán biệt thự ven sông, view trực diện tháp cao nhất khu đô thị', 42e9, 320, 5, 6, 0],
  ['house', 'Nhà phố thiết kế hiện đại, 2 mặt thoáng, khu dân cư yên tĩnh', 12.8e9, 96, 4, 4, 1],
  ['apartment', 'Căn hộ 3 phòng ngủ cao cấp, ban công rộng, full nội thất nhập khẩu', 8.5e9, 118, 3, 2, 2],
  ['shophouse', 'Shophouse mặt tiền đại lộ, vị trí kinh doanh sầm uất, sổ đỏ lâu dài', 25e9, 150, 4, 5, 3],
  ['apartment', 'Căn hộ cao cấp view sông, nội thất sang trọng', 6.8e9, 92, 2, 2, 4],
  ['apartment', 'Bán căn hộ trung tâm, ban công rộng thoáng', 4.2e9, 76, 2, 2, 5],
  ['house', 'Nhà phố hiện đại trong khu dân cư yên tĩnh', 12.5e9, 120, 4, 3, 6],
  ['apartment', 'Căn hộ thiết kế tinh tế, đầy đủ tiện nghi', 3.9e9, 68, 2, 2, 7],
  ['land', 'Đất nền sổ đỏ chính chủ, đường ô tô, gần trường học và chợ', 3.2e9, 100, 0, 0, 8],
  ['land', 'Lô đất nền phân lô khu dân cư mới, hạ tầng hoàn thiện', 1.9e9, 80, 0, 0, 9],
  ['house', 'Nhà ngõ nông 3 tầng, gần phố, ở ngay', 5.6e9, 64, 3, 3, 6],
  ['villa', 'Biệt thự liền kề khu đô thị mới, sân vườn, gara ô tô', 18e9, 200, 5, 5, 0],
];
const RENT_BASES = [
  ['apartment', 'Cho thuê căn hộ cao cấp full nội thất, view thoáng', 18e6, 74, 2, 2, 0],
  ['house', 'Nhà nguyên căn 4 tầng ngõ ô tô tránh, phù hợp vừa ở vừa làm văn phòng', 26e6, 85, 4, 4, 1],
  ['studio', 'Căn hộ dịch vụ Studio ban công rộng, đầy đủ đồ gia dụng', 7.5e6, 38, 1, 1, 2],
  ['commercial', 'Cho thuê mặt bằng kinh doanh mặt tiền đường lớn, vỉa hè rộng, thông sàn', 45e6, 120, 0, 2, 3],
  ['apartment', 'Căn hộ 2PN+1 sạch đẹp, view vườn, miễn phí quản lý', 9e6, 64, 2, 2, 4],
  ['apartment', 'Penthouse view sông đẳng cấp, thiết kế sang trọng, sân vườn riêng', 65e6, 210, 3, 4, 5],
  ['room', 'Phòng trọ mới xây, có gác, khép kín, gần trường đại học', 3.2e6, 25, 1, 1, 2],
  ['office', 'Văn phòng hạng B, view đẹp, sẵn bàn giao, giá hợp lý', 22e6, 90, 0, 2, 3],
];
const LOCS = [
  ['Hồ Chí Minh', 'Bình Thạnh'], ['Hồ Chí Minh', 'TP. Thủ Đức'], ['Hà Nội', 'Cầu Giấy'], ['Hà Nội', 'Nam Từ Liêm'],
  ['Hà Nội', 'Gia Lâm'], ['Đà Nẵng', 'Hải Châu'], ['Bình Dương', 'Thuận An'], ['Đồng Nai', 'Biên Hòa'],
  ['Khánh Hòa', 'Nha Trang'], ['Hải Phòng', 'Lê Chân'], ['Long An', 'Đức Hòa'], ['Hà Nội', 'Long Biên'],
];
const WARDS = ['Phường 1', 'Phường 5', 'Phường 12', 'Phường Dịch Vọng', 'Phường Tây Mỗ', 'Phường An Khánh', 'Phường Bình Chuẩn', 'Phường Tân Hiệp'];
const STREETS = ['Nguyễn Văn Linh', 'Lê Văn Việt', 'Trần Duy Hưng', 'Võ Nguyên Giáp', 'Phạm Văn Đồng', 'Nguyễn Trãi', 'Lý Thường Kiệt', 'Hoàng Quốc Việt'];
const CONTACTS = ['Nguyễn Văn An', 'Trần Thị Hạnh', 'Lê Quốc Huy', 'Phạm Minh Tuấn', 'Hoàng Thu Trang', 'Đỗ Thanh Bình'];
const DIRS = ['Đông', 'Tây', 'Nam', 'Bắc', 'Đông Nam', 'Đông Bắc', 'Tây Nam', 'Tây Bắc'];
const LEGALS = ['Sổ đỏ/Sổ hồng', 'Hợp đồng mua bán', 'Sổ đỏ chính chủ', 'Đang chờ sổ'];

const describe = (b, purpose, loc) => {
  const [type, title, price, area, bed, bath] = b;
  const lines = [
    `${title}.`,
    `Vị trí thuộc ${loc[1]}, ${loc[0]}, giao thông thuận tiện, gần trường học, chợ và các tiện ích công cộng.`,
    area ? `Diện tích ${area} m²${bed ? `, ${bed} phòng ngủ, ${bath} phòng vệ sinh` : ''}, thiết kế hợp lý, nhiều ánh sáng tự nhiên.` : '',
    purpose === 'sale' ? 'Pháp lý rõ ràng, sẵn sàng giao dịch. Giá có thương lượng cho khách thiện chí.' : 'Sẵn sàng cho thuê ngay, hợp đồng tối thiểu 6 tháng, đặt cọc 1 đến 2 tháng.',
    'Liên hệ chủ tin để xem nhà trực tiếp vào giờ hành chính.',
  ];
  return lines.filter(Boolean).join('\n\n');
};

function buildListings(purpose, bases, count, projects) {
  const pool = purpose === 'sale' ? ID.s : ID.r;
  const out = [];
  for (let i = 0; i < count; i++) {
    const b = bases[i % bases.length];
    const [type, baseTitle, basePrice, area, bed, bath, imgIdx] = b;
    const loc = LOCS[(i * 5 + (purpose === 'rent' ? 3 : 0)) % LOCS.length];
    // Biến thiên giá ±25% theo i, làm tròn cho đẹp (0,1 tỷ hoặc 0,5 triệu)
    const factor = 0.8 + ((i * 37) % 51) / 100;
    const price = i < bases.length ? basePrice : purpose === 'sale' ? Math.round((basePrice * factor) / 1e8) * 1e8 : Math.round((basePrice * factor) / 5e5) * 5e5;
    const district = loc[1];
    const featured = i % 5 === 0;
    const project = type === 'apartment' ? projects.find((p) => p.address.province === loc[0]) : undefined;
    // Tin không hiển thị công khai (để kiểm tra bộ lọc status): vài tin pending/hidden/draft
    const status = purpose === 'sale' && [7, 19, 31].includes(i) ? 'pending' : purpose === 'sale' && i === 13 ? 'hidden' : purpose === 'rent' && i === 9 ? 'draft' : 'active';
    out.push({
      purpose, propertyType: type,
      title: i < bases.length ? baseTitle : `${baseTitle} tại ${district}`,
      code: `NV${purpose === 'sale' ? 1 : 2}${String(10231 + i)}`,
      description: describe(b, purpose, loc),
      price, priceUnit: purpose === 'sale' ? 'total' : 'per_month', area,
      address: { province: loc[0], district, ward: WARDS[(i * 3) % WARDS.length], street: STREETS[(i * 5) % STREETS.length] },
      bedrooms: bed || undefined, bathrooms: bath || undefined,
      direction: DIRS[i % DIRS.length], legal: purpose === 'sale' ? LEGALS[i % LEGALS.length] : undefined,
      images: [0, 1, 2, 3].map((k) => img(pool[(imgIdx + k * 2) % pool.length])),
      project: project ? project._id : undefined,
      contact: { name: CONTACTS[i % CONTACTS.length], phone: `0900000${String(100 + i).padStart(3, '0')}` },
      status, publishAt: new Date(now - (i * 3 + 1) * HOUR),
      expiresAt: new Date(now + 30 * 24 * HOUR),
      views: 20 + ((i * 53) % 480), featured,
      badge: featured ? 'Tin nổi bật' : i % 11 === 3 ? 'VIP' : i % 7 === 2 ? 'Giá tốt' : undefined,
    });
  }
  return out;
}

// ------------------------------------------------------------------ TIN TỨC
const NEWS_IMGS = ['photo-1583417319070-4a69db38a482', 'photo-1521019795854-14e15f600980', 'photo-1535952548450-d7447587e733', 'photo-1689850312463-53e0cf7e1dfa', 'photo-1509030450996-dd1a26dda07a', 'photo-1558156827-5a746940d09f'];
const PARAS = [
  'Thị trường bất động sản đang bước vào giai đoạn sàng lọc, nhà đầu tư và người mua ở thực đều cân nhắc kỹ hơn về pháp lý, vị trí và khả năng thanh khoản.',
  'Theo các chuyên gia, yếu tố hạ tầng giao thông và tiện ích xung quanh vẫn là động lực chính giữ giá cho các khu vực vùng ven trong dài hạn.',
  'Người mua nên tìm hiểu kỹ quy hoạch, kiểm tra giấy tờ pháp lý và tham khảo nhiều nguồn thông tin trước khi quyết định xuống tiền.',
  'Với người thuê nhà, việc đọc kỹ hợp đồng, kiểm tra hiện trạng thiết bị và thống nhất rõ các khoản phí sẽ giúp tránh tranh chấp về sau.',
  'Lãi suất vay mua nhà đang có xu hướng ổn định, mở ra cơ hội cho những người có nhu cầu ở thực và nguồn tài chính tích lũy tốt.',
];
const newsData = [
  ['Thị trường nhà ở cuối năm: giao dịch chậm lại nhưng nhu cầu ở thực vẫn bền', 'TIN THỊ TRƯỜNG', 6, true, 'Giao dịch trầm lắng hơn so với đầu năm, tuy nhiên phân khúc nhà ở thực vẫn giữ được thanh khoản ổn định.'],
  ['Chuỗi tọa đàm cùng chuyên gia: đọc dữ liệu thị trường để ra quyết định mua nhà', 'TIN DỰ ÁN', 5, true, 'Các chuyên gia chia sẻ cách đọc số liệu giá, nguồn cung và tỷ lệ hấp thụ trước khi chọn dự án.'],
  ['Nhận diện cơ hội trong thị trường bất động sản phân hóa', 'PHÂN TÍCH', 5, true, 'Thị trường đang sàng lọc mạnh, mở ra cơ hội cho những nhà đầu tư có tầm nhìn dài hạn.'],
  ['Hạ tầng giao thông tạo sức bật mới cho bất động sản vùng ven', 'QUY HOẠCH', 7, true, 'Các tuyến vành đai và cao tốc mới đang rút ngắn khoảng cách, thay đổi diện mạo nhiều khu đô thị vệ tinh.'],
  ['Xu hướng chọn không gian sống xanh của người mua nhà trẻ', 'KIẾN TRÚC', 4, false, 'Người trẻ ưu tiên môi trường sống lành mạnh, tiện ích đầy đủ và kết nối giao thông thuận tiện.'],
  ['5 điều khoản quan trọng trong hợp đồng thuê nhà cần lưu ý kỹ', 'CẨM NANG', 5, false, 'Từ tiền cọc, thời hạn đến quyền sửa chữa, những điều khoản này quyết định quyền lợi của người thuê.'],
  ['Lãi suất vay mua nhà tháng này có gì thay đổi?', 'TÀI CHÍNH', 4, false, 'Mặt bằng lãi suất ưu đãi đang ổn định, người vay nên so sánh cả lãi suất thả nổi sau giai đoạn ưu đãi.'],
  ['5 lưu ý pháp lý quan trọng trước khi xuống tiền mua căn hộ', 'PHÁP LÝ', 6, false, 'Kiểm tra giấy phép xây dựng, tiến độ thanh toán và quy định bảo lãnh ngân hàng giúp hạn chế rủi ro.'],
  ['Kinh nghiệm kiểm tra hiện trạng thiết bị khi nhận nhà thuê', 'CẨM NANG', 4, false, 'Lập biên bản bàn giao có ảnh chụp từng hạng mục là cách đơn giản để tránh mất cọc oan.'],
  ['Những khu vực có tiềm năng tăng giá tốt trong 3 năm tới', 'PHÂN TÍCH', 6, false, 'Khu vực có hạ tầng đang triển khai và quy hoạch rõ ràng thường tăng giá bền vững hơn.'],
  ['Bí quyết thương lượng giá thuê và tiền đặt cọc hợp lý với chủ nhà', 'CẨM NANG', 5, false, 'Tìm hiểu mặt bằng giá khu vực và đề xuất hợp đồng dài hạn là hai lợi thế khi thương lượng.'],
  ['Thủ tục đăng ký tạm trú cho người thuê nhà nhanh và chuẩn xác', 'PHÁP LÝ', 4, false, 'Chuẩn bị đủ giấy tờ và đăng ký trực tuyến giúp rút ngắn thời gian xử lý hồ sơ.'],
  ['Căn hộ nhỏ có nên là lựa chọn đầu tiên cho người mua nhà lần đầu?', 'TIN THỊ TRƯỜNG', 5, false, 'Căn hộ diện tích vừa phải giúp giảm áp lực tài chính nhưng cần tính kỹ nhu cầu ở lâu dài.'],
  ['Mẹo trang trí căn hộ cho thuê để tăng giá trị mà không tốn nhiều chi phí', 'KIẾN TRÚC', 4, false, 'Một vài thay đổi nhỏ về ánh sáng, màu sơn và nội thất rời có thể nâng giá thuê đáng kể.'],
];
const buildContent = (n, i) => {
  const ps = [0, 1, 2].map((k) => `<p>${PARAS[(i + k) % PARAS.length]}</p>`);
  return `<p><strong>${n[4]}</strong></p>${ps[0]}<h2>Những điểm cần lưu ý</h2>${ps[1]}<ul><li>Tìm hiểu kỹ pháp lý và quy hoạch khu vực.</li><li>So sánh giá với các tin đăng tương tự gần đó.</li><li>Đi xem trực tiếp và ghi lại hiện trạng.</li></ul>${ps[2]}`;
};

// ------------------------------------------------------------------ CHẠY
(async () => {
  await database.connect();
  console.log('Xóa dữ liệu cũ của listings, projects, news...');
  await Promise.all([Listing.deleteMany({}), Project.deleteMany({}), News.deleteMany({})]);

  const projects = [];
  for (let i = 0; i < projectData.length; i++) {
    const [name, type, status, province, district, ward, developer, areaRange, priceRange, tag, featured, description] = projectData[i];
    projects.push(await Project.create({
      name, type, status, developer, areaRange, priceRange, description, featured, tag: tag || undefined,
      address: { province, district, ward },
      images: [0, 1, 2, 3].map((k) => proj(PROJECT_IMGS[(i + k) % PROJECT_IMGS.length])),
      views: 100 + i * 37,
    }));
  }

  const listings = [...buildListings('sale', SALE_BASES, 40, projects), ...buildListings('rent', RENT_BASES, 28, projects)];
  for (const l of listings) await Listing.create(l);

  for (let i = 0; i < newsData.length; i++) {
    const n = newsData[i];
    await News.create({
      title: n[0], category: n[1], readMinutes: n[2], featured: n[3], summary: n[4],
      content: buildContent(n, i), thumbnail: img(NEWS_IMGS[i % NEWS_IMGS.length], 1200),
      publishAt: new Date(now - i * 20 * HOUR), views: 200 + ((i * 97) % 900),
    });
  }

  const [lc, pc, nc] = await Promise.all([Listing.countDocuments(), Project.countDocuments(), News.countDocuments()]);
  console.log(`Seed xong: ${lc} tin đăng, ${pc} dự án, ${nc} tin tức.`);
  await mongoose.disconnect();
})().catch((e) => { console.error('Seed lỗi:', e.message); process.exit(1); });
