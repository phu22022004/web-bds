// CRUD dự án
const contentService = require('../../services/admin-content.service');
const { validateProject } = require('../../validates/admin/index.validate');
const { detectImageType } = require('../../services/upload.service');

const PROJECT_TYPES = { apartment: 'Căn hộ', urban: 'Khu đô thị', complex: 'Khu phức hợp' };
const PROJECT_STATUS = { selling: 'Đang mở bán', upcoming: 'Sắp mở bán', handed_over: 'Đã bàn giao' };

function formOptions() {
  return {
    typeOptions: Object.entries(PROJECT_TYPES).map(([v, l]) => ({ value: v, label: l })),
    statusOptions: Object.entries(PROJECT_STATUS).map(([v, l]) => ({ value: v, label: l })),
  };
}

// [GET] /admin/du-an
module.exports.index = async (req, res) => {
  const { rows, pg } = await contentService.listProjects(req.query);
  res.render('admin/pages/project/index', {
    pageTitle: 'Dự án | Nhà Việt Admin',
    rows, pg,
    q: req.query.q || '',
    statusFilter: req.query.status || 'all',
    PROJECT_STATUS,
  });
};

// [GET] /admin/du-an/them
module.exports.create = (req, res) => {
  res.render('admin/pages/project/form', {
    pageTitle: 'Thêm dự án | Nhà Việt Admin',
    isCreate: true,
    project: {},
    errors: {},
    ...formOptions(),
  });
};

// [POST] /admin/du-an
module.exports.createPost = async (req, res) => {
  const { errors, values } = validateProject(req.body);
  if (Object.keys(errors).length) {
    return res.render('admin/pages/project/form', {
      pageTitle: 'Thêm dự án | Nhà Việt Admin',
      isCreate: true,
      project: req.body,
      errors,
      ...formOptions(),
    });
  }
  const imageBuffers = (req.files || []).filter((f) => detectImageType(f.buffer)).map((f) => f.buffer);
  await contentService.createProject(values, imageBuffers, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Thêm dự án thành công.');
  res.redirect('/admin/du-an');
};

// [GET] /admin/du-an/:id/sua
module.exports.edit = async (req, res) => {
  const project = await contentService.getProject(req.params.id);
  if (!project) return res.redirect('/admin/du-an');
  res.render('admin/pages/project/form', {
    pageTitle: `Sửa dự án | Nhà Việt Admin`,
    isCreate: false,
    project,
    errors: {},
    ...formOptions(),
  });
};

// [PATCH] /admin/du-an/:id
module.exports.editPatch = async (req, res) => {
  const { errors, values } = validateProject(req.body);
  if (Object.keys(errors).length) {
    const project = await contentService.getProject(req.params.id) || {};
    return res.render('admin/pages/project/form', {
      pageTitle: 'Sửa dự án | Nhà Việt Admin',
      isCreate: false,
      project: { ...project, ...req.body },
      errors,
      ...formOptions(),
    });
  }
  const newBuffers = (req.files || []).filter((f) => detectImageType(f.buffer)).map((f) => f.buffer);
  const keptImages = JSON.parse(req.body.keptImages || '[]');
  const removedImages = JSON.parse(req.body.removedImages || '[]');
  const result = await contentService.updateProject(
    req.params.id, values, newBuffers, keptImages, removedImages,
    res.locals.currentAdmin._id.toString()
  );
  if (!result) return res.redirect('/admin/du-an');
  req.flash('success', 'Đã cập nhật dự án.');
  res.redirect('/admin/du-an');
};

// [DELETE] /admin/du-an/:id
module.exports.deleteItem = async (req, res) => {
  await contentService.deleteProject(req.params.id, res.locals.currentAdmin._id.toString());
  req.flash('success', 'Đã xóa dự án.');
  res.redirect('/admin/du-an');
};
