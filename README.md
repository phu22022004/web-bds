# Nhà Việt — Web Bất Động Sản

Web bất động sản full-stack xây bằng **Node.js · Express 5 · Pug · Mongoose**, chuyển từ 6 trang HTML tĩnh thành ứng dụng hoàn chỉnh với tìm kiếm/lọc tin, kênh người bán, và admin panel.

Dự án portfolio của sinh viên năm 4 CNTT.

---

## Ảnh chụp màn hình

| Trang chủ | Danh sách tin |
|---|---|
| ![Trang chủ](docs/images/home.png) | ![Danh sách bán](docs/images/sale.png) |

| Kênh người bán | Admin panel |
|---|---|
| ![Seller dashboard](docs/images/seller-dashboard.png) | ![Admin dashboard](docs/images/admin-dash.png) |

---

## Tính năng

### Trang công khai
- Trang chủ: hero search, thống kê, tin tức nổi bật, dự án nổi bật, wiki BĐS
- Danh sách tin bán / cho thuê: lọc theo tỉnh, loại nhà, giá, diện tích; tìm theo từ khóa; phân trang; lưu URL filter
- Chi tiết tin: gallery ảnh, thông tin chi tiết, bản đồ, tin liên quan
- Danh sách dự án & chi tiết dự án
- Danh sách tin tức & chi tiết tin tức (nội dung rich text từ TinyMCE)
- Trang 404 thân thiện, trang lỗi 500

### Tài khoản người dùng
- Đăng ký / đăng nhập / đăng xuất
- Quên mật khẩu: OTP gửi qua email (Nodemailer), xác thực 15 phút
- Đổi mật khẩu, chỉnh hồ sơ cá nhân
- Lưu tin yêu thích

### Kênh người bán (`/nguoi-ban/`)
- Dashboard tổng quan (tổng tin, đang chạy, chờ duyệt, từ chối)
- Đăng tin nhiều bước (3 bước): thông tin cơ bản → ảnh → xem trước
- Quản lý tin: xem, sửa, ẩn, xóa; hẹn giờ đăng/hủy; gia hạn tin
- Lịch sử trạng thái: lý do từ chối từ admin
- Nháp tự động lưu giữa các bước

### Admin panel (`/admin/`)
- Đăng nhập riêng (session `adminId` tách biệt user)
- Dashboard: thống kê tin chờ duyệt, dự án, tin tức, người dùng
- **Tin đăng:** duyệt / từ chối (kèm lý do), tìm kiếm, lọc theo tab trạng thái
- **Dự án:** CRUD đầy đủ, upload ảnh Cloudinary
- **Tin tức:** CRUD, editor TinyMCE self-hosted, sanitize HTML
- **Người dùng:** xem danh sách, khoá tài khoản
- **Tài khoản admin:** CRUD, gán vai trò
- **Vai trò (RBAC):** tạo vai trò với 12 permission keys, `checkPermission` middleware bảo vệ từng route

### Bảo mật
- CSRF: double-submit cookie `nhaviet.csrf` trên mọi form POST/PATCH/DELETE
- Rate limit: đăng nhập user 10 req/15 phút, admin 15 req/10 phút (memory store)
- Session regenerate khi đăng nhập (chống session fixation)
- Helmet + CSP, `sanitize-html` cho nội dung TinyMCE
- Magic-byte validation cho ảnh upload (phát hiện giả mạo Content-Type)
- Body limit 500 KB cho admin (TinyMCE), 20 KB cho public

---

## Tech Stack

| Thành phần | Công nghệ |
|---|---|
| Runtime / Framework | Node.js v18+ · Express 5 |
| View Engine | Pug (SSR, không dùng file `.html`) |
| Database | MongoDB Atlas · Mongoose 9 · `mongoose-slug-updater` |
| Auth & Session | `express-session` + `connect-mongo` · `bcrypt` |
| Upload ảnh | Multer · Cloudinary |
| Email | Nodemailer (Gmail App Password) |
| Editor | TinyMCE 8 (self-hosted từ `node_modules`) |
| Bảo mật | Helmet · CSRF cookie · `express-rate-limit` · `sanitize-html` |
| Test | Script HTTP thuần (`http` module), Playwright (screenshot) |

---

## Kiến trúc

Luồng request: **Route → Middleware (auth, CSRF, validate) → Controller (mỏng) → Service (logic + query) → Model → Pug render**

```
web-bds/
├── index.js                  # Khởi tạo app, middleware, routes, 404/500
├── config/                   # database.js, session.js, system.js
├── routes/
│   ├── client/               # Trang công khai + user
│   ├── seller/               # Kênh người bán (/nguoi-ban/)
│   └── admin/                # Admin panel (/admin/)
├── controllers/{client,seller,admin}/
├── services/                 # Logic nghiệp vụ, query Mongoose
├── models/                   # Mongoose schemas (Listing, Project, News, User, Account, Role)
├── middlewares/{client,seller,admin}/
├── validates/{client,seller,admin}/
├── helper/                   # format.js, pagination.js, search.js, filter.js
├── views/
│   ├── client/{layouts,partials,mixins,pages}
│   ├── seller/{layouts,partials,mixins,pages}
│   └── admin/{layouts,partials,mixins,pages}
├── public/{css,js,images}    # Static files
├── seeds/                    # Dữ liệu mẫu
└── scripts/                  # screenshot.js, test-*.js, create-admin.js
```

---

## Cài đặt & Chạy

### Yêu cầu
- Node.js v18 trở lên
- Tài khoản [MongoDB Atlas](https://www.mongodb.com/atlas) (free tier đủ dùng)
- Tài khoản [Cloudinary](https://cloudinary.com) (free tier)
- Gmail với **App Password** (không dùng mật khẩu Gmail thật)

### 1. Clone & cài dependency

```bash
git clone <repo-url>
cd web-bds
npm install
```

### 2. Cấu hình môi trường

```bash
cp .env.example .env
```

Điền các giá trị vào `.env`:

```env
PORT=3000
NODE_ENV=development
MONGODB_URL=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/BDS?retryWrites=true&w=majority
SESSION_SECRET=<chuỗi ngẫu nhiên 32+ ký tự>
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_KEY=...
CLOUDINARY_SECRET=...
MAIL_USER=your@gmail.com
MAIL_PASS=<gmail-app-password>
```

Tạo `SESSION_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Nạp dữ liệu mẫu

```bash
npm run seed
```

Lệnh này tạo listings, projects, news, users mẫu trong database.

### 4. Tạo tài khoản admin

```bash
npm run create:admin
```

Nhập họ tên, email, mật khẩu (tối thiểu 8 ký tự). Script tạo Role "Super Admin" với đầy đủ 12 quyền nếu chưa có.

### 5. Chạy server

```bash
npm run dev    # development (nodemon, tự reload)
npm start      # production
```

Truy cập:
- Trang công khai: `http://localhost:3000`
- Kênh người bán: `http://localhost:3000/nguoi-ban/`
- Admin panel: `http://localhost:3000/admin/`

---

## Scripts tiện ích

| Lệnh | Mục đích |
|---|---|
| `npm run seed` | Nạp dữ liệu mẫu |
| `npm run create:admin` | Tạo tài khoản admin đầu tiên |
| `npm run test:auth` | Test luồng đăng ký / đăng nhập / quên mật khẩu |
| `npm run test:seller` | Test API kênh người bán (30+ cases) |
| `npm run test:admin` | Test admin panel (30 cases) |
| `npm run shot -- --page=home --tag=gd6-after` | Chụp screenshot desktop + mobile |

---

## Điểm nổi bật cho CV / Portfolio

- **MVC + Service layer:** controller mỏng, logic nằm trong `services/`, dễ test và bảo trì
- **RBAC đầy đủ:** Role model với 12 permission keys, middleware `checkPermission` protect từng route admin
- **Session dual-channel:** `adminId` và `userId` tách biệt, session regenerate chống fixation
- **CSRF double-submit cookie:** bảo vệ mọi form thay đổi dữ liệu, không dùng thư viện ngoài
- **Pagination giữ filter trên URL:** `buildUrl()` helper tái sử dụng, link F5 vẫn giữ kết quả
- **Soft delete + audit trail:** `deleted`, `deletedBy`, `createdBy`, `updatedBy[]` trên mọi model quan trọng
- **TinyMCE self-hosted + sanitize-html:** không phụ thuộc CDN, lọc XSS trước khi lưu DB
- **Maintenance job:** `sellerService.runMaintenance()` chạy lúc khởi động và mỗi 10 phút — tự động hết hạn tin quá ngày, kích hoạt tin hẹn giờ
- **Test scripts thuần Node:** 30 HTTP test cases không dùng framework, chạy được ngay sau `npm install`
