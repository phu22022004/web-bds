// Route kênh người bán: prefix /nguoi-ban (config/system.js). Toàn bộ cần đăng nhập.
const express = require('express');
const { requireAuth } = require('../../middlewares/client/auth.middleware');
const sellerContext = require('../../middlewares/seller/seller.middleware');
const uploadMw = require('../../middlewares/seller/upload.middleware');
const limit = require('../../middlewares/client/rate-limit.middleware');
const dashboard = require('../../controllers/seller/dashboard.controller');
const listing = require('../../controllers/seller/listing.controller');
const payment = require('../../controllers/seller/payment.controller');
const notification = require('../../controllers/seller/notification.controller');
const lead = require('../../controllers/seller/lead.controller');
const account = require('../../controllers/seller/account.controller');

const router = express.Router();

router.use(requireAuth);
router.use(sellerContext);

router.get('/', dashboard.index);

router.get('/tin-dang', listing.index);
router.get('/dang-tin', listing.create);
router.post('/dang-tin', listing.createPost);
router.get('/tin-dang/:id/sua', listing.edit);
router.patch('/tin-dang/:id', listing.editPatch);
router.patch('/tin-dang/:id/an', listing.changeStatus('hide'));
router.patch('/tin-dang/:id/hien', listing.changeStatus('show'));
router.patch('/tin-dang/:id/gia-han', listing.changeStatus('renew'));
router.delete('/tin-dang/:id', listing.deleteItem);
router.post('/anh', limit.upload, uploadMw.images, listing.uploadImages);

router.get('/thong-bao', notification.poll);

router.get('/thanh-toan/:id', payment.index);
router.post('/thanh-toan/:id/xac-nhan', payment.confirm);

router.get('/khach-hang', lead.index);
router.patch('/khach-hang/:id', lead.markContacted);

router.get('/tai-khoan', account.index);
router.patch('/tai-khoan', account.profilePatch);
router.patch('/tai-khoan/mat-khau', limit.password, account.passwordPatch);

module.exports = router;
