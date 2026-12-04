// [GET] /admin/tin-dang  [GET] /admin/tin-dang/:id  [PATCH] duyệt/từ chối
const adminService = require('../../services/admin.service');

const TABS = [
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'active', label: 'Đang hiển thị' },
  { key: 'rejected', label: 'Bị từ chối' },
  { key: 'all', label: 'Tất cả' },
];

// [GET] /admin/tin-dang
module.exports.index = async (req, res) => {
  const tab = TABS.find((t) => t.key === req.query.tab) ? req.query.tab : 'pending';
  const { rows, pg } = await adminService.listListings({ ...req.query, tab });
  res.render('admin/pages/listing/index', {
    pageTitle: 'Tin đăng | Nhà Việt Admin',
    rows,
    pg,
    tabs: TABS,
    tab,
    q: req.query.q || '',
  });
};

// [GET] /admin/tin-dang/:id
module.exports.detail = async (req, res) => {
  const listing = await adminService.getListingDetail(req.params.id);
  if (!listing) return res.redirect('/admin/tin-dang');
  res.render('admin/pages/listing/detail', {
    pageTitle: `Chi tiết tin #${listing.code} | Nhà Việt Admin`,
    listing,
  });
};

// [PATCH] /admin/tin-dang/:id/duyet  → JSON
module.exports.approve = async (req, res) => {
  const result = await adminService.approveListing(
    req.params.id,
    res.locals.currentAdmin._id.toString(),
    req.body.publishAt
  );
  if (!result) return res.status(404).json({ message: 'Không tìm thấy tin.' });
  res.json({ message: 'Đã duyệt tin.', status: result.status });
};

// [PATCH] /admin/tin-dang/:id/tu-choi  → JSON
module.exports.reject = async (req, res) => {
  const reason = (req.body.reason || '').trim();
  if (!reason) return res.status(400).json({ message: 'Vui lòng nhập lý do từ chối.' });
  const result = await adminService.rejectListing(
    req.params.id,
    res.locals.currentAdmin._id.toString(),
    reason
  );
  if (!result) return res.status(404).json({ message: 'Không tìm thấy tin.' });
  res.json({ message: 'Đã từ chối tin.', status: result.status });
};
