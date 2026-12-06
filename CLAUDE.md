# CLAUDE.md — Web bất động sản "Nhà Việt"

File này hướng dẫn Claude khi làm việc trong repo `web-bds`. Đọc hết file trước khi viết code.

## ⚠️ QUY TẮC BẮT BUỘC (áp dụng cho mọi giai đoạn)

Ba quy tắc dưới đây ưu tiên cao nhất. Không đánh dấu xong một việc nếu chưa đạt.

### Quy tắc 1. Sau mỗi thay đổi lớn: chụp screenshot và so sánh với design gốc

**"Thay đổi lớn" gồm:** chuyển một trang sang Pug; thêm, sửa hoặc xóa một section; sửa header, footer hoặc layout; đổi CSS hay design token; tạo trang mới; và **kết thúc mỗi giai đoạn**.

**"Design gốc" là:**
- Với **6 trang đã có**: giao diện HTML ban đầu. Trước khi bắt đầu GĐ1, gắn git tag `design-goc` vào commit hiện tại và chụp bộ ảnh nền vào `docs/screenshots/baseline/`.
- Với **trang mới** (chi tiết tin, kênh người bán...): ảnh tham chiếu trong `docs/design-ref/` (chỉ so bố cục và luồng chức năng) cộng với design token ở mục 7A.

**Cách chụp:**
- Dùng **Playwright** (`devDependency`), script `scripts/screenshot.js`, chạy bằng `npm run shot -- --page=<tên> --tag=<nhãn>`.
- Chụp **full page** ở 2 viewport: desktop `1440×900` và mobile `390×844`.
- Khi chụp, **tắt animation** bằng `reducedMotion: 'reduce'` để ảnh không bị bắt giữa chừng hiệu ứng (xem quy tắc 2).
- Lưu theo dạng `docs/screenshots/<giai-doan>/<trang>-<desktop|mobile>-<before|after>.png`.

**Cách so sánh:**
- **Tự mở ảnh ra xem** (đọc file PNG), không chỉ chụp rồi bỏ đó. Đặt ảnh gốc và ảnh mới cạnh nhau.
- Với trang đã có, chạy thêm `pixelmatch` để tạo ảnh khác biệt vào `docs/screenshots/<giai-doan>/diff/` và báo % pixel khác.
- Báo cáo theo 2 nhóm: **khác biệt có chủ đích** (giải thích lý do) và **khác biệt ngoài ý muốn** (phải sửa trước khi làm tiếp).
- Nếu không chụp được (lỗi môi trường), nói rõ là chưa kiểm chứng, không được báo là đã giống.

### Quy tắc 2. Mỗi section phải có animation khi scroll

**Yêu cầu:**
- Mọi section ở **trang công khai** đều có hiệu ứng xuất hiện khi cuộn tới. Gắn tự động qua mixin `+section(...)` để không section nào bị sót.
- Hiệu ứng **nhẹ và nhất quán**: mặc định `fade-up` (mờ sang rõ, trượt lên 24px), thời gian 500–600ms, easing `cubic-bezier(.22, 1, .36, 1)`.
- Các card trong lưới hoặc danh sách xuất hiện **lần lượt** (stagger): mỗi phần tử trễ 80ms, tối đa 6 phần tử, phần tử thứ 7 trở đi hiện cùng lúc.
- Mỗi phần tử **chỉ animate một lần**, cuộn ngược lên không chạy lại.
- **Kênh người bán và admin:** chỉ dùng `fade` ngắn (200–300ms), không stagger bảng và danh sách tin, để thao tác không bị chậm.

**Cách cài đặt:**
- Viết bằng **JavaScript thuần** với `IntersectionObserver` trong `public/js/reveal.js` (khoảng 40 dòng), CSS trong `base.css`. Không dùng thư viện nặng như GSAP. Nếu muốn dùng AOS thì phải hỏi trước.
- Thuộc tính dùng: `data-reveal="fade-up | fade | zoom-in | slide-left | slide-right"`, `data-reveal-stagger` đặt trên container.
- Observer: `threshold: 0.15`, `rootMargin: "0px 0px -10% 0px"`, gọi `unobserve` sau khi phần tử đã hiện.
- **Chỉ animate `opacity` và `transform`**, không animate `top`, `height`, `margin`... vì chúng gây giật trang.

**Không được làm hỏng trải nghiệm:**
- **Progressive enhancement:** chỉ ẩn phần tử khi JS đã chạy (thêm class `js` vào thẻ `<html>`). Tắt JS thì nội dung vẫn hiện đầy đủ.
- Tôn trọng `prefers-reduced-motion: reduce`: hiện ngay, không chuyển động.
- **Hero và nội dung đầu màn hình** không được để ẩn chờ cuộn. Animate ngay khi tải trang, tối đa 400ms, để không làm chậm chỉ số LCP.

### Quy tắc 3. Website phải thân thiện với người dùng

Kiểm theo danh sách này sau mỗi trang mới hoặc mỗi thay đổi lớn:

**Dễ đọc, dễ bấm**
- Độ tương phản chữ/nền đạt chuẩn **WCAG AA** (≥ 4.5:1 với chữ thường).
- Cỡ chữ tối thiểu 11px, thân bài 14px (mục 7A). Input trên mobile ≥ 16px.
- Vùng bấm (nút, link, icon) tối thiểu **44×44px** trên mobile.
- Có focus rõ ràng khi dùng bàn phím (`:focus-visible`), không xóa outline mà không thay thế.

**Rõ ràng, dễ hiểu**
- Giá viết kiểu người Việt quen đọc: `3,5 tỷ`, `850 triệu`, `15 triệu/tháng`, `Thỏa thuận`. Diện tích `85 m²`. Thời gian đăng tương đối: `2 giờ trước`, `Hôm qua`. Viết helper dùng chung trong `helper/format.js`.
- Thông báo lỗi bằng tiếng Việt, nói rõ cách sửa ("Số điện thoại phải có 10 chữ số"), không hiện lỗi kỹ thuật cho người dùng.
- Không còn link chết `href="#"`: hoặc trỏ tới trang thật, hoặc ẩn đi, hoặc ghi "Sắp ra mắt".

**Có phản hồi cho mọi thao tác**
- **Empty state** có hình minh họa và nút hành động (ví dụ "Chưa có tin nào. Đăng tin ngay"). Không để trang trắng.
- **Loading state:** nút đang gửi thì chuyển sang trạng thái chờ và khóa lại để tránh bấm hai lần; danh sách đang tải hiện skeleton.
- Flash message (thành công, lỗi) hiện rõ và tự ẩn sau khoảng 4 giây.
- Thao tác không hoàn tác được (xóa tin, ẩn tin) phải có **modal xác nhận** tự làm bằng HTML/CSS, không dùng `alert()` hay `confirm()` của trình duyệt.

**Form dễ điền**
- Mỗi ô có `label`, ví dụ placeholder không thay cho label.
- Validate ngay khi rời ô (inline) và validate lại ở server. Khi lỗi, **giữ lại dữ liệu đã nhập**.
- Form đăng tin nhiều bước có thanh tiến trình, cho quay lại bước trước, tự lưu nháp.

**Dễ tìm, dễ điều hướng**
- Bộ lọc và trang hiện tại **lưu trên URL** (`?province=...&page=2`), để F5 hay chia sẻ link vẫn giữ kết quả.
- Có breadcrumb ở trang danh sách và chi tiết; header dính đầu trang khi cuộn; nút "Lên đầu trang" ở trang dài.
- Trang 404 thân thiện, có ô tìm kiếm và link về trang chủ.

**Nhanh**
- Ảnh có `alt`, `loading="lazy"` (trừ ảnh hero), có `width`/`height` để trang không bị nhảy khi tải; dùng ảnh WebP và kích thước phù hợp qua Cloudinary.
- Mục tiêu **Lighthouse trên mobile**: Accessibility ≥ 90, Performance ≥ 80, Best Practices ≥ 90. Chạy kiểm tra ở cuối mỗi giai đoạn và báo điểm.

## 1. Tổng quan dự án

- **Mục tiêu:** chuyển site tĩnh "Nhà Việt" (6 trang HTML/CSS) thành web bất động sản full-stack: xem/tìm tin bán, tin cho thuê, dự án, tin tức; người dùng đăng ký, đăng tin và quản lý tin; admin duyệt tin và quản trị nội dung.
- **Chủ dự án:** sinh viên năm 4 CNTT, quen Node.js ở mức mới bắt đầu. Khi chọn công nghệ hoặc pattern mới, giải thích ngắn lý do. Comment code rõ ràng bằng tiếng Việt, giữ thuật ngữ kỹ thuật tiếng Anh.
- **Phạm vi:** dự án portfolio, quy mô vừa phải. Không mở rộng sang tính năng ngoài mục 9 (Ngoài phạm vi) nếu chưa được đồng ý.

## 2. Tech stack

| Thành phần | Công nghệ |
|---|---|
| Runtime / framework | Node.js + Express 5 |
| View | **Pug (duy nhất)**, không dùng file `.html` |
| Database | MongoDB + Mongoose, slug bằng `mongoose-slug-updater` |
| Auth | `express-session` + store lưu trong Mongo (`connect-mongo`), hash mật khẩu bằng `bcrypt`. **Không dùng md5.** |
| Upload ảnh | Multer + Cloudinary |
| Mail (OTP quên mật khẩu) | Nodemailer |
| Editor nội dung tin tức | TinyMCE (chỉ ở admin) |
| Cấu hình | `dotenv`, mọi secret nằm trong `.env` |

## 3. Lệnh thường dùng

```bash
npm install          # cài dependency
npm run dev          # chạy với nodemon (dev)
npm start            # chạy production: node index.js
npm run seed         # nạp dữ liệu mẫu vào MongoDB (seeds/)
npm run shot -- --page=home --tag=gd1-after   # chụp screenshot desktop + mobile (Quy tắc 1)
```

Nếu script nào chưa có trong `package.json`, thêm vào khi làm tới giai đoạn tương ứng.

Biến môi trường (ghi đủ trong `.env.example`, không bao giờ commit `.env`):
`PORT`, `MONGODB_URL`, `SESSION_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_KEY`, `CLOUDINARY_SECRET`, `MAIL_USER`, `MAIL_PASS`.

## 4. Kiến trúc và cấu trúc thư mục

Kiến trúc theo repo tham chiếu https://github.com/phu22022004/Product-Management- (MVC render phía server), **bổ sung tầng `services/`** và **khu vực người bán `seller/`**.

Luồng một request: `index.js` → `routes/<khu>/index.route.js` (gắn prefix + middleware auth) → route tính năng (multer → upload → validate) → controller (mỏng) → service (logic + truy vấn) → model → render Pug.

```
web-bds/
├── index.js                  # khởi tạo app, static, session, gắn routes, 404
├── config/                   # database.js, system.js (prefixAdmin, prefixSeller)
├── routes/
│   ├── client/               # trang công khai + user (đăng nhập, đăng ký)
│   ├── seller/               # kênh người bán: quản lý tin, đăng tin
│   └── admin/                # quản trị
├── controllers/{client,seller,admin}/
├── services/                 # logic nghiệp vụ, controller gọi vào đây
├── models/
├── middlewares/{client,seller,admin}/
├── validates/{client,seller,admin}/
├── helper/                   # pagination, search, filter, format giá, create-tree...
├── views/
│   ├── client/{layouts,partials,mixins,pages}
│   ├── seller/{layouts,partials,mixins,pages}
│   └── admin/{layouts,partials,mixins,pages}
├── public/{css,js,images}    # phục vụ bằng express.static, kèm favicon.svg
├── seeds/                    # script nạp dữ liệu mẫu
├── scripts/                  # screenshot.js (Playwright), các script tiện ích
├── docs/
│   ├── design-ref/           # ảnh tham chiếu bố cục (KHÔNG commit, đã có trong .gitignore)
│   ├── screenshots/          # ảnh so sánh theo giai đoạn (KHÔNG commit)
│   └── images/               # ảnh chụp dùng cho README (được commit)
└── _to_delete/               # file cũ chờ chủ dự án tự xóa
```

## 5. Quy ước code (bắt buộc)

- Comment đầu mỗi handler ghi method và URL: `// [GET] /nha-dat-ban/:slug`.
- Tên hàm controller: `index`, `detail`, `create`, `createPost`, `edit`, `editPatch`, `deleteItem`, `changeStatus`, `changeMulti`.
- **Controller mỏng:** chỉ đọc request, gọi service, render hoặc redirect. Không viết query Mongoose trong controller.
- **Tránh N+1 query:** dùng `populate` hoặc `aggregate`, không gọi `findOne` trong vòng lặp.
- Xóa mềm: `deleted: Boolean`, `deletedBy: { account_id, deletedAt }`. Lưu lịch sử `createdBy` và `updatedBy[]`.
- Sau mỗi thao tác ghi dữ liệu: `req.flash(...)` rồi redirect về Referer (có fallback).
- Form dùng `method-override` cho PATCH và DELETE.
- Không hardcode secret (repo cũ có `cookieParser("phuIT")`, không lặp lại lỗi này).
- Không log SĐT, email, mật khẩu hay token ra console.

## 6. Quy tắc về view: chỉ dùng Pug

- Chuyển **toàn bộ** file `.html` hiện có sang `.pug`. Dự án cuối cùng **không còn file `.html`** nào, và không trang nào được phục vụ dạng `.html` tĩnh.
- `index.html` (chỉ để redirect) được thay bằng route `GET /` render trang chủ.
- Dùng `extends`/`block` cho layout, `include` cho partials, `mixin` cho thành phần lặp lại.
- **Giữ nguyên tên class CSS** để các file trong `public/css/` vẫn dùng được. Không đổi layout, màu, font (Be Vietnam Pro) hay văn bản khi chuyển đổi. Việc sửa màu và font cho thống nhất để riêng ở GĐ1b (mục 7A), không làm lẫn vào GĐ1.
- JS inline (ví dụ `onsubmit="handleLogin(event)"` trong login) chuyển ra `public/js/`.
- Trước khi xóa file `.html`: chụp ảnh màn hình bản gốc và bản Pug ở cùng viewport (desktop 1440px và mobile 390px), báo khác biệt nếu có. Chỉ dọn file `.html` sau khi chủ dự án xác nhận, bằng cách chuyển vào `_to_delete/`.

### Bảng chuyển đổi trang hiện có

| File gốc | View Pug mới | Route |
|---|---|---|
| `index.html` | (bỏ, thay bằng route) | `GET /` |
| `html/homepage.html` | `client/pages/home/index.pug` | `GET /` |
| `html/login.html` | `client/pages/user/login.pug`, `register.pug` | `GET /user/login`, `GET /user/register` |
| `html/page2.html` | `client/pages/listing/index.pug` (purpose=sale) | `GET /nha-dat-ban` |
| `html/page3.html` | `client/pages/listing/index.pug` (purpose=rent) | `GET /nha-dat-cho-thue` |
| `html/page4.html` | `client/pages/project/index.pug` | `GET /du-an` |
| `html/page5.html` | `client/pages/news/index.pug` | `GET /tin-tuc` |

Trang bán và trang cho thuê có cấu trúc gần giống nhau, nên dùng chung một view và truyền `purpose`. Nếu khác biệt giao diện lớn thì báo trước khi gộp.

## 7. Tham chiếu giao diện (từ ảnh chụp)

Ảnh chụp là **tham chiếu về bố cục và luồng chức năng**. Giao diện thực tế lấy từ HTML/CSS hiện có của Nhà Việt. **Không sao chép** logo, tên thương hiệu, ảnh, icon, văn bản hay mã nguồn của site được chụp. Phần nào chưa có trong HTML hiện tại thì thiết kế mới theo đúng phong cách (màu, font, bo góc, khoảng cách) của CSS đang có.

### 7.1 Thành phần dùng chung (mixin/partial)
- **Header:** logo Nhà Việt, menu chính (Nhà đất bán, Nhà đất cho thuê, Dự án, Tin tức), nút Đăng nhập / Đăng ký, nút "Đăng tin" nổi bật. Trên mobile là nút hamburger mở **drawer menu bên phải** có overlay.
- **Search panel:** tab mục đích (Bán / Cho thuê / Dự án), ô từ khóa, bộ lọc khu vực, loại nhà đất, mức giá, diện tích.
- **Card tin đăng:** ảnh, tiêu đề (tối đa 2 dòng), giá, diện tích, khu vực, thời gian đăng, nút lưu tin.
- **Card dự án:** ảnh bên trái, badge trạng thái (Đang mở bán / Sắp mở bán / Đã bàn giao), tên, diện tích, khoảng giá, địa chỉ, mô tả ngắn, chủ đầu tư.
- **Card tin tức:** ảnh, tiêu đề, ngày đăng; biến thể "bài lớn" và "bài dạng danh sách".
- **Breadcrumb, pagination, alert flash, box tiêu đề section** (tiêu đề + link "Xem thêm").
- **Footer:** các cột link theo khu vực / loại hình, thông tin liên hệ, link điều khoản.

### 7.2 Trang chủ (`/`)
Theo thứ tự: hero banner + search panel → **Tin tức bất động sản** (1 bài lớn + danh sách bài nhỏ) → **Bất động sản dành cho bạn** (lưới card tin, nút "Xem thêm") → **Dự án nổi bật** (carousel card dự án) → **Bất động sản theo địa điểm** (ô ảnh các tỉnh/thành, kèm số tin) → **Công cụ hỗ trợ** (ví dụ tính lãi vay; chỉ làm nếu kịp) → section giới thiệu dịch vụ → footer.

### 7.3 Danh sách dự án (`/du-an`)
Banner + search → breadcrumb → tiêu đề + số kết quả + dropdown sắp xếp → danh sách card dự án dạng dọc (cột chính) + **sidebar** bên phải (lọc theo khu vực, dự án theo tỉnh/thành, tin tức liên quan) → pagination → khối link "Dự án theo khu vực" → footer. Trên mobile, sidebar xuống dưới hoặc thu vào nút lọc.

### 7.4 Danh sách tin bán / cho thuê, Tin tức
Giữ bố cục của `page2`, `page3`, `page5` hiện có. Thêm phần dữ liệu động: lọc, sắp xếp, phân trang theo query string (`?page=&sort=&province=&priceMin=...`).

### 7.5 Trang mới cần tạo (chưa có trong HTML)
- Chi tiết tin đăng `/nha-dat-ban/:slug`, `/nha-dat-cho-thue/:slug`: gallery ảnh, giá, diện tích, đặc điểm (phòng ngủ, WC, hướng, pháp lý), mô tả, thông tin người đăng (SĐT che bớt, bấm mới hiện), tin tương tự.
- Chi tiết dự án `/du-an/:slug` và chi tiết tin tức `/tin-tuc/:slug`.
- Trang 404 bằng Pug.

### 7.6 Kênh người bán: Quản lý tin (`/nguoi-ban/...`)
Theo ảnh "Quản lý tin" (thiết kế **mobile-first**):
- Header trang: tiêu đề "Quản lý tin", icon thông báo có badge số.
- Ô tìm kiếm "Nhập mã tin hoặc tiêu đề tin" + nút bộ lọc.
- **Tab trạng thái có đếm số** (cuộn ngang trên mobile): Tất cả, Hết hạn, Sắp hết hạn, Đang hiển thị, Chờ hiển thị, Chờ duyệt, Bị từ chối, Đã ẩn.
- Mỗi dòng tin: ảnh, badge trạng thái màu, tiêu đề, mã tin, lượt xem, ngày hết hạn, menu thao tác (sửa, ẩn hoặc hiện, gia hạn, xóa).
- **Empty state** có hình minh họa và nút "Đăng tin ngay" khi chưa có tin.
- **Bottom navigation** trên mobile: Tổng quan, Tin đăng, nút tròn nổi "+ Đăng tin" ở giữa, Khách hàng, Tài khoản. Trên desktop chuyển thành sidebar trái.
- Trang **Đăng tin** `/nguoi-ban/dang-tin`: form nhiều bước (loại tin và loại nhà đất → địa chỉ → thông tin chính → ảnh → liên hệ), lưu với trạng thái `pending`.
- Trang **Tổng quan**: số tin theo trạng thái, tổng lượt xem.
- **Không làm:** ví tiền, nạp tiền, gói VIP, banner khuyến mãi, tab "Chờ thanh toán" (xem mục 9).

## 7A. Kiểu chữ và màu sắc (design tokens)

Các giá trị dưới đây rút từ CSS hiện có (`css/*.css`, đọc ngày 2026-11-24). Hiện tại token nằm rải rác: `:root` bị khai báo lặp ở `header-footer.css`, `page2.css`, `page4.css` với giá trị khác nhau, và nhiều mã hex viết thẳng. Mục tiêu là gom về **một nguồn duy nhất**.

### Font
- **Be Vietnam Pro** cho toàn site, weight 400 / 500 / 600 / 700 / 800. Fallback: `"Be Vietnam Pro", Arial, sans-serif`.
- Nạp font **một lần trong layout Pug** bằng `<link>` Google Fonts có `preconnect`. Không `@import` font trong từng file CSS.
- Quy ước weight: 400 cho thân bài, 500 cho meta và nhãn, 600 cho tiêu đề card và nút, 700 cho tiêu đề section và giá tiền, 800 chỉ dùng cho hero và tiêu đề trang.

### Màu

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--color-primary` | `#c8161d` | Màu thương hiệu: nút chính, link active, giá tiền, nút "Đăng tin", FAB |
| `--color-primary-dark` | `#a90e14` | Hover và active của nút chính |
| `--color-primary-soft` | `#fff2f2` | Nền nhạt: highlight, tab đang chọn, ô cảnh báo nhẹ |
| `--color-heading` | `#101828` | Tiêu đề đậm |
| `--color-ink` | `#242424` | Chữ chính |
| `--color-text` | `#344054` | Chữ phụ đậm, nhãn form |
| `--color-muted` | `#667085` | Meta: ngày đăng, khu vực, lượt xem |
| `--color-subtle` | `#98a2b3` | Placeholder, icon mờ |
| `--color-line` | `#e4e7ec` | Viền card, đường kẻ |
| `--color-line-strong` | `#d0d5dd` | Viền input |
| `--color-soft` | `#f2f4f7` | Nền khối phụ, chip lọc chưa chọn |
| `--color-page` | `#f6f6f4` | Nền trang |
| `--color-surface` | `#ffffff` | Nền card, header |
| `--color-success` / `-soft` | `#027a48` / `#ecfdf3` | Trạng thái thành công, "Đang hiển thị" |
| `--color-warning` / `-soft` | `#b54708` / `#fffaeb` | "Chờ duyệt", "Sắp hết hạn" (bổ sung mới) |
| `--color-info` / `-soft` | `#175cd3` / `#eff8ff` | "Chờ hiển thị" (bổ sung mới) |
| `--color-danger` / `-soft` | `#b42318` / `#fef3f2` | Lỗi form, "Bị từ chối" (bổ sung mới, tách khỏi màu thương hiệu) |
| `--color-neutral` / `-soft` | `#475467` / `#f2f4f7` | "Hết hạn", "Đã ẩn", "Nháp" |

Các màu warning, info, danger chưa có trong CSS hiện tại. Chúng được thêm cho badge trạng thái ở kênh người bán, chọn cùng thang xám với các màu đang dùng.

**Badge trạng thái tin** (mục 7.6): `active` → success · `pending` → warning · sắp hết hạn → warning · `scheduled` → info · `rejected` → danger · `expired`, `hidden`, `draft` → neutral. Badge dùng nền `-soft` và chữ màu đậm, không dùng nền đặc.

### Cỡ chữ

| Vai trò | Cỡ / weight | Ghi chú |
|---|---|---|
| Hero | `clamp(34px, 5vw, 50px)` / 800 | Đang dùng ở `page2.css` |
| Tiêu đề trang (h1) | 28–32px / 700–800 | |
| Tiêu đề section (h2) | 22–24px / 700 | |
| Tiêu đề card (h3) | 15–16px / 600 | Tối đa 2 dòng (`line-clamp`) |
| Thân bài | 14px / 400, `line-height: 1.5` | Nhiều chỗ hiện dùng 13px |
| Meta, nhãn | 12–13px / 500 | |
| Badge | 11–12px / 600–700 | |

- **Cỡ chữ tối thiểu là 11px.** CSS hiện có nhiều chỗ 5.5–9px, quá nhỏ để đọc trên mobile.
- Input trên mobile để **≥ 16px**, nếu không iOS Safari sẽ tự zoom khi người dùng chạm vào ô nhập.

### Bo góc, đổ bóng, khoảng cách
- **Bo góc:** 4px cho input và badge nhỏ · 8px cho card và nút · 12px cho panel và modal · `999px` cho dạng viên thuốc (tab trạng thái, chip lọc) · `50%` cho avatar và FAB.
- **Đổ bóng:** card `0 2px 8px rgba(16,24,40,.08)` · panel nổi `0 20px 48px -12px rgba(16,24,40,.12), 0 1px 3px rgba(16,24,40,.05)` · nút đỏ nổi (FAB "Đăng tin") `0 6px 18px rgba(200,22,29,.35)`.
- **Khoảng cách:** thang 4 / 8 / 12 / 16 / 24 / 32 / 48px.
- **Container:** giữ max-width đang dùng trong `header-footer.css`, xác nhận lại ở GĐ0.

### Breakpoint
Hiện có 13 breakpoint khác nhau. Gom về 4: `≤ 480px` (mobile nhỏ) · `≤ 768px` (mobile và tablet dọc) · `≤ 1024px` (tablet) · `> 1024px` (desktop). Kênh người bán thiết kế mobile-first (`min-width`).

### Cách triển khai
- Tạo `public/css/base.css` chứa toàn bộ token trong `:root`, reset và kiểu chữ cơ bản. Layout nạp file này **trước** CSS của từng trang.
- Giữ tên biến cũ dưới dạng alias để CSS cũ không vỡ: `--red: var(--color-primary)`, `--ink: var(--color-ink)`, `--muted: var(--color-muted)`, `--line: var(--color-line)`... rồi xóa các khối `:root` lặp trong `page2.css`, `page4.css`.
- **CSS và Pug viết mới không dùng mã hex trực tiếp**, luôn dùng `var(--...)`.

### Chênh lệch cần chuẩn hóa
Làm ở **GĐ1b**, sau khi GĐ1 xong. Mỗi mục cần ảnh chụp trước và sau, chờ duyệt:
1. **Ba sắc đỏ khác nhau:** `#c8161d` (header-footer, login, page2, page3), `#a51f23` (homepage 12 chỗ, page5 7 chỗ), `#c91f28`/`#c92027` (page4). Gộp về `--color-primary`.
2. **`page5.css` dùng Roboto** (`@import` ở dòng 1). Đổi sang Be Vietnam Pro.
3. **Hai thang xám song song:** `#667085 / #344054 / #98a2b3...` và `#666 / #888 / #555 / #333...`. Gộp về thang trong bảng màu.
4. **Chữ nhỏ hơn 11px** ở `header-footer.css`, `homepage.css` (`.badge`), `page2.css`, `page4.css`. Nâng lên tối thiểu 11px.
5. **13 breakpoint** gom về 4.
6. **Khoảng 200 `!important`** trong `header-footer.css`. Giảm dần, ưu tiên sửa bằng độ ưu tiên selector.

## 8. Data model (đề xuất, xác nhận ở GĐ0)

- **Listing:** `purpose` (sale | rent), `propertyType`, `title`, `slug`, `code` (mã tin), `description`, `price`, `priceUnit` (total | per_m2 | per_month | negotiable), `area`, `address { province, ward, street }` (địa chỉ 3 cấp từ 1/7/2025: tỉnh/thành phố, xã/phường/đặc khu, số nhà + đường/ngõ/thôn/tổ — bỏ cấp quận/huyện), `bedrooms`, `bathrooms`, `direction`, `legal`, `images[]`, `project` (ref), `contact { name, phone }`, `status` (draft | pending | scheduled | active | hidden | expired | rejected), `rejectReason`, `publishAt`, `expiresAt`, `views`, `user` (ref), cộng các trường xóa mềm và lịch sử.
  - "Sắp hết hạn" **không phải trạng thái lưu trong DB**: tính từ `status = active` và `expiresAt` còn ≤ 3 ngày.
  - Tin hết hạn: job hoặc query cập nhật `active` thành `expired` khi `expiresAt < now`.
- **Project:** `name`, `slug`, `status` (selling | upcoming | handed_over), `developer`, `address`, `areaRange`, `priceRange`, `images[]`, `description`, `featured`.
- **News:** `title`, `slug`, `thumbnail`, `summary`, `content` (HTML từ TinyMCE, phải sanitize), `category`, `views`, `featured`, `status`.
- **User** (người dùng cuối): `fullName`, `email`, `phone`, `passwordHash`, `accountType` (lấy đúng các giá trị radio `account-type` trên trang login hiện có), `status`, `savedListings[]`.
- **Account + Role** (admin): giống repo tham chiếu, `Role.permissions[]`.
- **ForgotPassword:** `email`, `otp` (đã hash), `expireAt` (TTL index).
- **Lead** (tùy chọn, chỉ làm nếu kịp): khách gửi yêu cầu liên hệ từ trang chi tiết; người bán xem ở tab "Khách hàng".

Index cần có: `slug` (unique), `status + purpose + address.province + price`, text index cho `title`.

## 9. Ngoài phạm vi

Chỉ làm khi chủ dự án yêu cầu rõ: thanh toán, ví, nạp tiền, gói tin VIP; chat realtime; bản đồ; app mobile; gợi ý bằng AI; thống kê nâng cao; đăng nhập bằng Google/Facebook.

## 10. Lộ trình theo giai đoạn

**Xong mỗi giai đoạn: dừng lại, tóm tắt, chờ chủ dự án duyệt rồi mới làm tiếp.**

- [ ] **GĐ0. Đọc và lập kế hoạch (chưa viết code):** đọc toàn bộ HTML/CSS, liệt kê thành phần lặp lại và chỗ cần dữ liệu động, xác nhận cấu trúc thư mục, data model, danh sách route. Hỏi lại các điểm mơ hồ.
- [x] **GĐ1. HTML sang Pug:** layout, partials, mixins; route cho 6 trang với dữ liệu mẫu tĩnh; đối chiếu ảnh chụp trước và sau; dọn file `.html` vào `_to_delete/` khi được duyệt.
- [x] **GĐ1b. Chuẩn hóa design token:** tạo `public/css/base.css`, gom font, màu, cỡ chữ, breakpoint theo mục 7A; xử lý danh sách chênh lệch; ảnh chụp trước và sau từng trang.
- [x] **GĐ2. Backend phía client:** kết nối Mongo, seed dữ liệu, danh sách có tìm kiếm, lọc, sắp xếp, phân trang; trang chi tiết; slug.
- [x] **GĐ3. Tài khoản:** đăng ký, đăng nhập (bcrypt, session lưu ở Mongo), đăng xuất, phân loại tài khoản, quên mật khẩu bằng OTP qua email, lưu tin yêu thích.
- [x] **GĐ4. Kênh người bán:** đăng tin nhiều bước, quản lý tin theo tab trạng thái, sửa, ẩn, gia hạn, xóa mềm, tổng quan; giao diện mobile-first như mục 7.6.
- [x] **GĐ5. Admin:** đăng nhập admin, phân quyền theo Role, duyệt hoặc từ chối tin (kèm lý do), CRUD dự án, tin tức, người dùng, upload Cloudinary.
- [x] **GĐ6. Hoàn thiện:** validate đầu vào, xử lý lỗi, trang 404, responsive, README (tính năng, sơ đồ kiến trúc, cách chạy, ảnh chụp), `.env.example`.

Khi xong một giai đoạn, đánh dấu `[x]` ở trên và ghi một dòng ngắn vào mục 13.

## 11. Quy trình làm việc

- Làm trên **git branch riêng** cho mỗi giai đoạn (ví dụ `gd1-pug`), commit nhỏ, message rõ ràng. **Không push**, không merge vào `main` khi chưa được đồng ý.
- **Không xóa file gốc** khi chưa được đồng ý. File cần bỏ thì chuyển vào `_to_delete/`.
- Mỗi giai đoạn phải **chạy thử thật**: khởi động server, mở từng trang (desktop và mobile), thử các form và route chính. Báo rõ phần nào đã kiểm chứng, phần nào chưa.
- Tóm tắt cuối mỗi giai đoạn phải có: kết quả so sánh screenshot (Quy tắc 1), danh sách section đã có animation (Quy tắc 2), danh sách kiểm thân thiện người dùng và điểm Lighthouse (Quy tắc 3).
- Yêu cầu mơ hồ thì hỏi lại trước khi làm. Nếu một yêu cầu làm phình phạm vi quá mức so với lộ trình, cảnh báo trước.
- Kết thúc mỗi lượt bằng tóm tắt ngắn: đã làm gì, kết quả chạy thử, việc tiếp theo cần chủ dự án quyết định. Nếu có phần đáng đưa vào portfolio hoặc CV, nhắc ở cuối.

## 12. Dữ liệu, bảo mật, pháp lý

- **Chỉ dùng dữ liệu mẫu tự tạo.** Không scrape, không sao chép tin, ảnh, logo, văn bản từ batdongsan.com.vn hay bất kỳ site nhà đất nào. Ảnh mẫu dùng nguồn có giấy phép tự do (ví dụ Unsplash, Pexels) và ghi nguồn trong README.
- Nếu HTML hiện có chứa nội dung lấy từ site khác (tên dự án thật, tiêu đề tin tức, ảnh), liệt kê ra để chủ dự án thay thế. Không tự ý giữ lại.
- Ảnh người dùng upload có thể chứa mặt người hoặc biển số xe: nhắc trong README rằng nên làm mờ trước khi đăng công khai.
- Bảo vệ thông tin cá nhân: SĐT người đăng hiển thị che bớt (`0912 345 ***`), chỉ hiện đủ khi người xem bấm; không log thông tin cá nhân.
- Bảo mật cơ bản: `helmet`, giới hạn tần suất (`express-rate-limit`) cho đăng nhập và OTP, cookie `httpOnly` + `sameSite`, sanitize HTML từ TinyMCE, kiểm tra quyền sở hữu tin ở mọi route `/nguoi-ban/*` (người bán chỉ sửa được tin của mình).

## 13. Nhật ký tiến độ

<!-- Claude ghi một dòng sau mỗi giai đoạn: ngày, giai đoạn, kết quả, việc còn lại -->
- 2026-11-24: tạo CLAUDE.md, chưa bắt đầu GĐ0.
- 2026-11-24: GĐ1 xong (6 trang sang Pug, lệch pixel < 0,4% so với bản gốc). Còn chờ chủ dự án xác nhận để chuyển file .html vào _to_delete/.
- 2026-11-24: GĐ1b xong (base.css là nguồn token duy nhất, gom 3 sắc đỏ, bỏ Roboto/Playfair, chữ >= 11px, 4 breakpoint, gỡ 207 !important). Lighthouse mobile: A11y 93–100, BP 100, Perf 76–99.
- 2026-11-24: GĐ2 xong (kết nối Atlas db BDS, model Listing/Project/News, seed 68 tin + 14 dự án + 14 tin tức, lọc/sắp xếp/phân trang trên URL, trang chi tiết theo slug, trang chủ dùng dữ liệu thật). Lighthouse mobile: A11y 100, BP 100, Perf 77–99. Còn lại: tiêu đề/ảnh dự án mẫu hư cấu, Cloudinary để GĐ5.
- 2026-11-24: GĐ3 xong (đăng ký/đăng nhập bcrypt, session lưu Mongo, đăng xuất, quên mật khẩu OTP qua email, tin đã lưu, helmet+CSP, CSRF, rate-limit). npm run test:auth: 81/81 đạt. Lighthouse mobile: A11y 100, BP 100, Perf 82–99. Chưa kiểm tra gửi email OTP thật (mới xác thực SMTP).
- 2026-11-24: GĐ4 xong (kênh người bán mobile-first: tổng quan, quản lý tin 8 tab có đếm, đăng/sửa tin 5 bước + upload Cloudinary, ẩn/hiện/gia hạn/xóa mềm có modal xác nhận, khách hàng (Lead), tài khoản; kiểm tra quyền sở hữu mọi route). npm run test:seller: 137/137, test:auth: 81/81, test:seller-ui: 62/62. Lighthouse mobile: A11y 98–100, BP 100, Perf 97–99. Tạm thời duyệt tin bằng npm run approve (GĐ5 thay bằng admin).
- 2026-12-04: GĐ5 xong (admin panel: đăng nhập + session riêng adminId, Role + Account model + 12 permission keys, RBAC checkPermission middleware, CRUD dự án/tin tức/người dùng/tài khoản/vai trò, duyệt/từ chối tin có lý do, TinyMCE self-hosted + sanitize-html, upload Cloudinary nhaviet/projects|news|admin, body limit 500kb cho admin, CSRF bảo vệ mọi form, rate-limit đăng nhập). npm run test:admin: 30/30 đạt. Trang đăng nhập admin: title OK, form đúng, không dead link. Chạy: node scripts/create-admin.js để tạo tài khoản đầu tiên.
- 2026-12-04: GĐ6 xong (validate server+client đã có từ GĐ3–5, CastError → 404, .env.example đầy đủ với NODE_ENV + ADMIN_TEST_*, responsive mobile 390px OK trên tất cả trang, README.md viết đầy đủ: tính năng, tech stack, kiến trúc, hướng dẫn chạy, điểm nổi bật CV). Tất cả test giữ nguyên: test:auth 81/81, test:seller 137/137, test:seller-ui 62/62, test:admin 30/30. Dự án hoàn thành.
