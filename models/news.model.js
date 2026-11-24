// Model tin tức. content là HTML (TinyMCE ở admin) nên PHẢI sanitize trước khi hiển thị (xem services/news.service.js).
const mongoose = require('mongoose');
const slugUpdater = require('mongoose-slug-updater');

const newsSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, slug: 'title', unique: true },
    thumbnail: String,
    summary: String,
    content: { type: String, default: '' },
    category: { type: String, default: 'TIN THỊ TRƯỜNG' }, // nhãn chuyên mục hiển thị
    readMinutes: { type: Number, default: 5 },
    views: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
    publishAt: { type: Date, default: Date.now },
    deleted: { type: Boolean, default: false },
    deletedBy: { account_id: String, deletedAt: Date },
    createdBy: { account_id: String, createdAt: { type: Date, default: Date.now } },
    updatedBy: [{ account_id: String, updatedAt: Date }],
  },
  { timestamps: true }
);

newsSchema.index({ status: 1, publishAt: -1 });
newsSchema.index({ title: 'text' });

// Plugin slug gắn trực tiếp vào schema (không dùng mongoose.plugin toàn cục) để không phụ thuộc thứ tự nạp file
newsSchema.plugin(slugUpdater);

module.exports = mongoose.model('News', newsSchema, 'news');
