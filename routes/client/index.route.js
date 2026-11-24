// Gom route khu vực client.
const express = require('express');
const home = require('../../controllers/client/home.controller');
const listing = require('../../controllers/client/listing.controller');
const project = require('../../controllers/client/project.controller');
const news = require('../../controllers/client/news.controller');
const user = require('../../controllers/client/user.controller');

const router = express.Router();

router.get('/', home.index);

router.get('/nha-dat-ban', listing.sale);
router.get('/nha-dat-ban/:slug', listing.saleDetail);
router.get('/nha-dat-ban/:slug/so-dien-thoai', listing.salePhone);

router.get('/nha-dat-cho-thue', listing.rent);
router.get('/nha-dat-cho-thue/:slug', listing.rentDetail);
router.get('/nha-dat-cho-thue/:slug/so-dien-thoai', listing.rentPhone);

router.get('/du-an', project.index);
router.get('/du-an/:slug', project.detail);

router.get('/tin-tuc', news.index);
router.get('/tin-tuc/:slug', news.detail);

router.get('/user/login', user.login);
router.get('/user/register', user.register);

module.exports = router;
