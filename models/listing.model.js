// Model tin đăng (bán / cho thuê). Xem CLAUDE.md mục 8.
const mongoose = require('mongoose');
const slugUpdater = require('mongoose-slug-updater');
const { PROPERTY_TYPES } = require('../helper/constants');

const listingSchema = new mongoose.Schema(
  {
    purpose: { type: String, enum: ['sale', 'rent'], required: true },
    propertyType: { type: String, enum: Object.keys(PROPERTY_TYPES), required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    // slug tự sinh từ title bởi mongoose-slug-updater; unique để dùng làm URL
    slug: { type: String, slug: 'title', unique: true },
    code: { type: String, unique: true }, // mã tin, ví dụ "NV100231"
    description: { type: String, default: '' },
    price: { type: Number, default: 0 }, // VND; 0 + priceUnit "negotiable" = Thỏa thuận
    priceUnit: { type: String, enum: ['total', 'per_m2', 'per_month', 'negotiable'], default: 'total' },
    area: { type: Number, default: 0 }, // m²
    address: {
      province: String, // tỉnh / thành phố
      ward: String,     // xã / phường / đặc khu
      street: String,   // số nhà, đường/ngõ/thôn/tổ
    },
    bedrooms: Number,
    bathrooms: Number,
    floors: { type: Number, default: 0 },
    direction: String,
    legal: String,
    images: [String],
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    contact: { name: String, phone: String },
    // "Sắp hết hạn" không lưu ở đây: tính từ status = active và expiresAt còn <= 3 ngày
    status: {
      type: String,
      enum: ['draft', 'awaiting_payment', 'pending', 'scheduled', 'active', 'hidden', 'expired', 'rejected'],
      default: 'pending',
    },
    rejectReason: String,
    publishAt: { type: Date, default: Date.now },
    expiresAt: Date,
    views: { type: Number, default: 0 },
    packageType:  { type: String, enum: ['thuong', 'bac', 'vang', 'kim-cuong'], default: 'thuong' },
    packageOrder: { type: Number, default: 0 }, // 0–3, dùng để sắp xếp ưu tiên (không dùng $switch trong sort)
    location: { lat: Number, lng: Number }, // tọa độ bản đồ Leaflet (tùy chọn)
    featured: { type: Boolean, default: false },
    badge: String, // nhãn nhỏ trên ảnh: "Tin nổi bật", "VIP", "Giá tốt"
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // người đăng (GĐ3)
    deleted: { type: Boolean, default: false },
    deletedBy: { account_id: String, deletedAt: Date },
    createdBy: { account_id: String, createdAt: { type: Date, default: Date.now } },
    updatedBy: [{ account_id: String, updatedAt: Date }],
  },
  { timestamps: true }
);

// Index cho truy vấn danh sách: lọc theo trạng thái, mục đích, tỉnh, giá
listingSchema.index({ status: 1, purpose: 1, 'address.province': 1, price: 1 });
listingSchema.index({ status: 1, purpose: 1, publishAt: -1 });
listingSchema.index({ title: 'text' });
// Index cho seller dashboard: lọc theo chủ sở hữu
listingSchema.index({ user: 1, status: 1, createdAt: -1 });

// Plugin slug gắn trực tiếp vào schema (không dùng mongoose.plugin toàn cục) để không phụ thuộc thứ tự nạp file
listingSchema.plugin(slugUpdater);

module.exports = mongoose.model('Listing', listingSchema, 'listings');
