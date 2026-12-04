// Router cho khu vực quản trị (/admin/*). Mọi route trừ login/logout đều cần đăng nhập admin.
const express = require('express');
const { loadAdmin, requireAdmin, guestAdmin, checkPermission } = require('../../middlewares/admin/auth.middleware');
const adminContext = require('../../middlewares/admin/common.middleware');
const uploadMw = require('../../middlewares/admin/upload.middleware');
const limit = require('../../middlewares/client/rate-limit.middleware');

const auth    = require('../../controllers/admin/auth.controller');
const dash    = require('../../controllers/admin/dashboard.controller');
const listing = require('../../controllers/admin/listing.controller');
const project = require('../../controllers/admin/project.controller');
const news    = require('../../controllers/admin/news.controller');
const user    = require('../../controllers/admin/user.controller');
const account = require('../../controllers/admin/account.controller');
const role    = require('../../controllers/admin/role.controller');

const router = express.Router();

// Nạp currentAdmin cho mọi request đến /admin/*
router.use(loadAdmin);
router.use(adminContext);

// --- Đăng nhập / đăng xuất (không cần auth) ---
router.get('/dang-nhap', guestAdmin, auth.loginGet);
router.post('/dang-nhap', limit.adminLogin, auth.loginPost);
router.post('/dang-xuat', auth.logout);

// --- Mọi route sau đây cần đăng nhập ---
router.use(requireAdmin);

// Dashboard
router.get('/', dash.index);

// --- Tin đăng ---
router.get('/tin-dang', checkPermission('listing_view'), listing.index);
router.get('/tin-dang/:id', checkPermission('listing_view'), listing.detail);
router.patch('/tin-dang/:id/duyet', checkPermission('listing_approve'), listing.approve);
router.patch('/tin-dang/:id/tu-choi', checkPermission('listing_approve'), listing.reject);

// --- Dự án ---
router.get('/du-an', checkPermission('project_view'), project.index);
router.get('/du-an/them', checkPermission('project_edit'), project.create);
router.post('/du-an', checkPermission('project_edit'), uploadMw.images, project.createPost);
router.get('/du-an/:id/sua', checkPermission('project_edit'), project.edit);
router.patch('/du-an/:id', checkPermission('project_edit'), uploadMw.images, project.editPatch);
router.delete('/du-an/:id', checkPermission('project_edit'), project.deleteItem);

// --- Tin tức ---
router.get('/tin-tuc', checkPermission('news_view'), news.index);
router.get('/tin-tuc/them', checkPermission('news_edit'), news.create);
router.post('/tin-tuc', checkPermission('news_edit'), uploadMw.single, news.createPost);
router.get('/tin-tuc/:id/sua', checkPermission('news_edit'), news.edit);
router.patch('/tin-tuc/:id', checkPermission('news_edit'), uploadMw.single, news.editPatch);
router.delete('/tin-tuc/:id', checkPermission('news_edit'), news.deleteItem);
// Upload ảnh nội tuyến cho TinyMCE
router.post('/anh', checkPermission('news_edit'), uploadMw.single, news.uploadImage);

// --- Người dùng ---
router.get('/nguoi-dung', checkPermission('user_view'), user.index);
router.get('/nguoi-dung/:id', checkPermission('user_view'), user.detail);
router.patch('/nguoi-dung/:id', checkPermission('user_block'), user.toggleBlock);
router.delete('/nguoi-dung/:id', checkPermission('user_block'), user.deleteItem);

// --- Tài khoản admin ---
router.get('/tai-khoan', checkPermission('account_view'), account.index);
router.get('/tai-khoan/them', checkPermission('account_edit'), account.create);
router.post('/tai-khoan', checkPermission('account_edit'), account.createPost);
router.get('/tai-khoan/:id/sua', checkPermission('account_edit'), account.edit);
router.patch('/tai-khoan/:id', checkPermission('account_edit'), account.editPatch);
router.delete('/tai-khoan/:id', checkPermission('account_edit'), account.deleteItem);

// --- Vai trò ---
router.get('/vai-tro', checkPermission('role_view'), role.index);
router.get('/vai-tro/them', checkPermission('role_edit'), role.create);
router.post('/vai-tro', checkPermission('role_edit'), role.createPost);
router.get('/vai-tro/:id/sua', checkPermission('role_edit'), role.edit);
router.patch('/vai-tro/:id', checkPermission('role_edit'), role.editPatch);
router.delete('/vai-tro/:id', checkPermission('role_edit'), role.deleteItem);

module.exports = router;
