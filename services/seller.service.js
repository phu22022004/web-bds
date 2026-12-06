// Logic kênh người bán (/nguoi-ban/*): quản lý tin của chính người đăng.
// QUY TẮC AN TOÀN: mọi truy vấn theo id luôn kèm điều kiện { user: userId } (kiểm tra quyền sở hữu).
// Tin của người khác hoặc không tồn tại đều trả về null (cùng một phản hồi, không tiết lộ tin có tồn tại hay không).
const mongoose = require('mongoose');
const Listing = require('../models/listing.model');
const Lead = require('../models/lead.model');
const Counter = require('../models/counter.model');
const upload = require('./upload.service');
const format = require('../helper/format');
const { paginate } = require('../helper/pagination');
const { escapeRegex } = require('../helper/filters');
const { PACKAGES } = require('../helper/constants');

const DAY = 86400000;
const EXPIRING_DAYS = 3; // "Sắp hết hạn" = đang hiển thị và còn <= 3 ngày (tính từ expiresAt, không lưu trong DB)
const RENEW_DAYS = 30;
const PAGE_SIZE = 10;

// Các tab trạng thái (key dùng trên URL ?tab=)
const TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'awaiting_payment', label: 'Chờ thanh toán' },
  { key: 'expired', label: 'Hết hạn' },
  { key: 'expiring', label: 'Sắp hết hạn' },
  { key: 'active', label: 'Đang hiển thị' },
  { key: 'scheduled', label: 'Chờ hiển thị' },
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'rejected', label: 'Bị từ chối' },
  { key: 'hidden', label: 'Đã ẩn' },
];

// Nhãn + màu badge (CLAUDE.md mục 7A): success / warning / info / danger / neutral
const BADGES = {
  active: ['Đang hiển thị', 'success'],
  expiring: ['Sắp hết hạn', 'warning'],
  awaiting_payment: ['Chờ thanh toán', 'warning'],
  pending: ['Chờ duyệt', 'info'],
  scheduled: ['Chờ hiển thị', 'info'],
  rejected: ['Bị từ chối', 'danger'],
  expired: ['Hết hạn', 'neutral'],
  hidden: ['Đã ẩn', 'neutral'],
  draft: ['Nháp', 'neutral'],
};

const oid = (id) => (mongoose.isValidObjectId(id) ? id : null);
const mine = (userId, id) => ({ _id: id, user: userId, deleted: { $ne: true } });
const base = (userId) => ({ user: userId, deleted: { $ne: true } });
const soon = () => new Date(Date.now() + EXPIRING_DAYS * DAY);

// Điều kiện lọc theo tab
function tabFilter(tab) {
  const now = new Date();
  switch (tab) {
    case 'awaiting_payment': return { status: 'awaiting_payment' };
    case 'expired': return { status: 'expired' };
    case 'expiring': return { status: 'active', expiresAt: { $gt: now, $lte: soon() } };
    case 'active': return { status: 'active' };
    case 'scheduled': return { status: 'scheduled' };
    case 'pending': return { status: 'pending' };
    case 'rejected': return { status: 'rejected' };
    case 'hidden': return { status: 'hidden' };
    default: return {};
  }
}

// Số tin theo từng tab + tổng lượt xem (chạy song song, mỗi loại một truy vấn)
async function getCounts(userId) {
  const b = base(userId);
  const [byStatus, expiring, views] = await Promise.all([
    Listing.aggregate([{ $match: { user: new mongoose.Types.ObjectId(userId), deleted: { $ne: true } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Listing.countDocuments({ ...b, ...tabFilter('expiring') }),
    Listing.aggregate([{ $match: { user: new mongoose.Types.ObjectId(userId), deleted: { $ne: true } } }, { $group: { _id: null, v: { $sum: '$views' } } }]),
  ]);
  const s = Object.fromEntries(byStatus.map((r) => [r._id, r.n]));
  const all = byStatus.reduce((a, r) => a + r.n, 0);
  return {
    all, expiring,
    awaiting_payment: s.awaiting_payment || 0,
    expired: s.expired || 0, active: s.active || 0, scheduled: s.scheduled || 0, pending: s.pending || 0,
    rejected: s.rejected || 0, hidden: s.hidden || 0, draft: s.draft || 0,
    views: (views[0] && views[0].v) || 0,
  };
}

// Số hiển thị ở chuông thông báo (tin bị từ chối + tin sắp hết hạn) và tab Khách hàng (yêu cầu mới)
async function getBadges(userId) {
  const [rejected, expiring, newLeads] = await Promise.all([
    Listing.countDocuments({ ...base(userId), status: 'rejected' }),
    Listing.countDocuments({ ...base(userId), ...tabFilter('expiring') }),
    Lead.countDocuments({ seller: userId, deleted: { $ne: true }, status: 'new' }),
  ]);
  return { attention: rejected + expiring, rejected, expiring, newLeads };
}

// Dòng tin trong danh sách quản lý
function toRow(l) {
  const now = Date.now();
  const left = l.expiresAt ? Math.ceil((new Date(l.expiresAt) - now) / DAY) : null;
  const expiring = l.status === 'active' && left !== null && left > 0 && left <= EXPIRING_DAYS;
  const key = expiring ? 'expiring' : l.status;
  const [badgeLabel, badgeTone] = BADGES[key] || BADGES.draft;
  const publicBase = l.purpose === 'sale' ? '/nha-dat-ban' : '/nha-dat-cho-thue';
  return {
    id: String(l._id),
    title: l.title,
    code: l.code,
    image: (l.images || [])[0],
    status: l.status,
    badgeKey: key, badgeLabel, badgeTone,
    views: l.views || 0,
    expiresAt: l.expiresAt ? format.formatDate(l.expiresAt) : '',
    daysLeft: left,
    rejectReason: l.rejectReason,
    packageType: l.packageType || 'thuong',
    packageLabel: (PACKAGES[l.packageType] || PACKAGES.thuong).label,
    packageTone: (PACKAGES[l.packageType] || PACKAGES.thuong).tone,
    priceText: format.formatPrice(l.price, l.priceUnit),
    purposeLabel: l.purpose === 'sale' ? 'Bán' : 'Cho thuê',
    publicUrl: l.status === 'active' ? `${publicBase}/${l.slug}` : '',
    can: {
      pay: l.status === 'awaiting_payment',
      hide: l.status === 'active',
      show: l.status === 'hidden',
      renew: l.status === 'active' || l.status === 'expired',
    },
  };
}

// [GET] /nguoi-ban/tin-dang
async function listListings(userId, { tab, q, page }) {
  const key = TABS.some((t) => t.key === tab) ? tab : 'all';
  const filter = { ...base(userId), ...tabFilter(key) };
  const keyword = typeof q === 'string' ? q.trim().slice(0, 80) : '';
  if (keyword) {
    const re = new RegExp(escapeRegex(keyword), 'i');
    filter.$or = [{ code: re }, { title: re }];
  }
  const total = await Listing.countDocuments(filter);
  const pg = paginate({ page, limit: PAGE_SIZE, total });
  const [rows, counts] = await Promise.all([
    Listing.find(filter).sort({ createdAt: -1, _id: -1 }).skip(pg.skip).limit(PAGE_SIZE)
      .select('title code images status views expiresAt rejectReason price priceUnit purpose slug packageType').lean(),
    getCounts(userId),
  ]);
  return { rows: rows.map(toRow), counts, pg, tab: key, q: keyword, total, tabs: TABS.map((t) => ({ ...t, count: counts[t.key] })) };
}

async function dashboard(userId) {
  const [counts, recent, newLeads] = await Promise.all([
    getCounts(userId),
    Listing.find(base(userId)).sort({ createdAt: -1 }).limit(5).select('title code images status views expiresAt rejectReason price priceUnit purpose slug packageType').lean(),
    Lead.countDocuments({ seller: userId, deleted: { $ne: true }, status: 'new' }),
  ]);
  return { counts, recent: recent.map(toRow), newLeads };
}

// Lấy tin của chính mình để sửa (loại trừ awaiting_payment: sửa tin đó sẽ bypass thanh toán)
async function getOwned(userId, id) {
  if (!oid(id)) return null;
  return Listing.findOne({ ...mine(userId, id), status: { $ne: 'awaiting_payment' } }).lean();
}

// Mã tin dạng NV310001 (bộ đếm nguyên tử, không trùng dù nhiều người đăng cùng lúc)
async function nextCode() {
  const seq = await Counter.nextSeq('listingCode');
  return `NV3${String(10000 + seq)}`;
}

// Tạo tin mới: Thường → pending (miễn phí), gói trả phí → awaiting_payment
async function create(userId, data) {
  const code = await nextCode();
  const pkg = PACKAGES[data.packageType] || PACKAGES.thuong;
  const status = pkg.price > 0 ? 'awaiting_payment' : 'pending';
  const l = await Listing.create({
    ...data, code, user: userId, status,
    packageOrder: pkg.order,
    createdBy: { account_id: String(userId) },
  });
  return l.toObject();
}

// Xác nhận đã thanh toán: awaiting_payment → pending
async function confirmPayment(userId, id) {
  if (!oid(id)) return null;
  const r = await Listing.findOneAndUpdate(
    { ...mine(userId, id), status: 'awaiting_payment' },
    { $set: { status: 'pending' }, $push: { updatedBy: { account_id: String(userId), updatedAt: new Date() } } },
    { new: true }
  );
  return r ? r.toObject() : null;
}

// Lấy tin awaiting_payment của chính mình (để hiển thị trang thanh toán)
async function getForPayment(userId, id) {
  if (!oid(id)) return null;
  return Listing.findOne({ ...mine(userId, id), status: 'awaiting_payment' })
    .select('_id code title packageType')
    .lean();
}

// Sửa tin: nội dung thay đổi thì tin quay lại "pending" để duyệt lại; xóa các ảnh bị gỡ khỏi Cloudinary
async function update(userId, id, data) {
  if (!oid(id)) return null;
  const l = await Listing.findOne(mine(userId, id));
  if (!l) return null;
  const removed = (l.images || []).filter((u) => !data.images.includes(u));
  const pkg = PACKAGES[data.packageType] || PACKAGES.thuong;
  l.set({ ...data, status: 'pending', rejectReason: undefined, packageOrder: pkg.order });
  l.address = data.address;
  if (!data.publishAt) l.publishAt = l.publishAt || new Date();
  l.updatedBy.push({ account_id: String(userId), updatedAt: new Date() });
  await l.save();
  if (removed.length) upload.removeImages(removed); // không chờ: xóa ảnh là việc dọn dẹp, lỗi chỉ ghi log
  return l.toObject();
}

// Ẩn tin (chỉ tin đang hiển thị)
async function hide(userId, id) {
  if (!oid(id)) return null;
  const r = await Listing.updateOne({ ...mine(userId, id), status: 'active' }, { $set: { status: 'hidden' }, $push: { updatedBy: { account_id: String(userId), updatedAt: new Date() } } });
  return r.matchedCount ? { ok: true } : (await Listing.exists(mine(userId, id))) ? { error: 'Chỉ ẩn được tin đang hiển thị.' } : null;
}

// Hiện lại tin đã ẩn (tin hết hạn thì chuyển sang "hết hạn" và cần gia hạn)
async function show(userId, id) {
  if (!oid(id)) return null;
  const l = await Listing.findOne({ ...mine(userId, id), status: 'hidden' });
  if (!l) return (await Listing.exists(mine(userId, id))) ? { error: 'Chỉ hiện lại được tin đang ẩn.' } : null;
  if (l.expiresAt && l.expiresAt < new Date()) {
    l.status = 'expired';
    await l.save();
    return { error: 'Tin đã hết hạn. Hãy gia hạn để hiển thị lại.' };
  }
  l.status = 'active';
  await l.save();
  return { ok: true };
}

// Gia hạn thêm 30 ngày (miễn phí). Tin hết hạn sẽ hiển thị lại.
async function renew(userId, id) {
  if (!oid(id)) return null;
  const l = await Listing.findOne({ ...mine(userId, id), status: { $in: ['active', 'expired'] } });
  if (!l) return (await Listing.exists(mine(userId, id))) ? { error: 'Chỉ gia hạn được tin đang hiển thị hoặc đã hết hạn.' } : null;
  const now = Date.now();
  const current = l.expiresAt ? l.expiresAt.getTime() : now;
  if (current - now > RENEW_DAYS * DAY) return { error: `Tin còn hạn trên ${RENEW_DAYS} ngày, chưa cần gia hạn.` };
  l.expiresAt = new Date(Math.max(now, current) + RENEW_DAYS * DAY);
  l.status = 'active';
  await l.save();
  return { ok: true, expiresAt: format.formatDate(l.expiresAt) };
}

// Xóa mềm: đánh dấu deleted, không xóa hẳn khỏi DB
async function remove(userId, id) {
  if (!oid(id)) return null;
  const r = await Listing.updateOne(mine(userId, id), { $set: { deleted: true, deletedBy: { account_id: String(userId), deletedAt: new Date() } } });
  return r.matchedCount ? { ok: true } : null;
}

// ---------------------------------------------------------------- Khách hàng (Lead)
// Khách gửi yêu cầu liên hệ từ trang chi tiết (công khai)
async function createLead(purpose, slug, { name, phone, message }) {
  const l = await Listing.findOne({ slug, purpose, status: 'active', deleted: { $ne: true } }).select('user title code').lean();
  if (!l || !l.user) return null;
  await Lead.create({ listing: l._id, seller: l.user, name, phone, message });
  // SSE: thông báo real-time nếu người bán đang online
  try { require('./sse.service').send(String(l.user), 'new_lead', { listingCode: l.code, listingTitle: l.title }); } catch (e) {}
  return { ok: true };
}

async function listLeads(userId, page) {
  const filter = { seller: userId, deleted: { $ne: true } };
  const total = await Lead.countDocuments(filter);
  const pg = paginate({ page, limit: PAGE_SIZE, total });
  const rows = await Lead.find(filter).sort({ createdAt: -1, _id: -1 }).skip(pg.skip).limit(PAGE_SIZE)
    .populate('listing', 'title code slug purpose').lean(); // populate: lấy tin liên quan trong 1 truy vấn, không lặp N+1
  return {
    pg, total,
    rows: rows.map((r) => ({
      id: String(r._id), name: r.name, phone: format.formatPhone(r.phone), message: r.message, status: r.status,
      when: format.formatTimeAgo(r.createdAt),
      listingTitle: r.listing ? r.listing.title : '(tin đã bị xóa)', listingCode: r.listing && r.listing.code,
    })),
  };
}

async function markLeadContacted(userId, id) {
  if (!oid(id)) return null;
  const r = await Lead.updateOne({ _id: id, seller: userId, deleted: { $ne: true } }, { $set: { status: 'contacted' } });
  return r.matchedCount ? { ok: true } : null;
}

// ---------------------------------------------------------------- Bảo trì định kỳ
// Chuyển tin hết hạn -> expired, tin hẹn giờ đã đến giờ -> active. Chạy lúc khởi động và mỗi 10 phút.
async function runMaintenance() {
  const now = new Date();
  const [exp, sch] = await Promise.all([
    Listing.updateMany({ status: 'active', expiresAt: { $lt: now } }, { $set: { status: 'expired' } }),
    Listing.updateMany({ status: 'scheduled', publishAt: { $lte: now } }, { $set: { status: 'active' } }),
  ]);
  return { expired: exp.modifiedCount, published: sch.modifiedCount };
}

module.exports = {
  TABS, BADGES, getCounts, getBadges, listListings, dashboard, getOwned, create, update, hide, show, renew, remove,
  confirmPayment, getForPayment,
  createLead, listLeads, markLeadContacted, runMaintenance, toRow,
};
