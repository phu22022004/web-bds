// Gom route khu vực client. Các trang khác (listing, project, news, user) thêm ở các bước sau.
const express = require('express');
const controller = require('../../controllers/client/home.controller');

const router = express.Router();

router.get('/', controller.index);

module.exports = router;
