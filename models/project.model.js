// Model dự án bất động sản. Xem CLAUDE.md mục 8.
const mongoose = require('mongoose');
const slugUpdater = require('mongoose-slug-updater');

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, slug: 'name', unique: true },
    status: { type: String, enum: ['selling', 'upcoming', 'handed_over'], default: 'selling' },
    type: { type: String, enum: ['apartment', 'urban', 'complex'], default: 'apartment' },
    developer: String, // chủ đầu tư
    address: { province: String, district: String, ward: String, street: String },
    areaRange: String, // ví dụ "45 – 120 m²"
    priceRange: String, // ví dụ "Từ 3,2 tỷ"
    images: [String],
    description: String,
    featured: { type: Boolean, default: false },
    tag: String, // nhãn trên ảnh: "Nổi bật", "Mới"
    views: { type: Number, default: 0 },
    deleted: { type: Boolean, default: false },
    deletedBy: { account_id: String, deletedAt: Date },
    createdBy: { account_id: String, createdAt: { type: Date, default: Date.now } },
    updatedBy: [{ account_id: String, updatedAt: Date }],
  },
  { timestamps: true }
);

projectSchema.index({ deleted: 1, status: 1, 'address.province': 1 });
projectSchema.index({ name: 'text' });

// Plugin slug gắn trực tiếp vào schema (không dùng mongoose.plugin toàn cục) để không phụ thuộc thứ tự nạp file
projectSchema.plugin(slugUpdater);

module.exports = mongoose.model('Project', projectSchema, 'projects');
