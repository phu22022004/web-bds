// Gom route khu vực client.
const express = require('express');
const home = require('../../controllers/client/home.controller');
const listing = require('../../controllers/client/listing.controller');
const project = require('../../controllers/client/project.controller');
const news = require('../../controllers/client/news.controller');
const userRoute = require('./user.route');
const limit = require('../../middlewares/client/rate-limit.middleware');

const router = express.Router();

router.get('/', home.index);

router.get('/nha-dat-ban', listing.sale);
router.get('/nha-dat-ban/:slug', listing.saleDetail);
router.get('/nha-dat-ban/:slug/so-dien-thoai', listing.salePhone);
router.post('/nha-dat-ban/:slug/lien-he', limit.lead, listing.saleLead);

router.get('/nha-dat-cho-thue', listing.rent);
router.get('/nha-dat-cho-thue/:slug', listing.rentDetail);
router.get('/nha-dat-cho-thue/:slug/so-dien-thoai', listing.rentPhone);
router.post('/nha-dat-cho-thue/:slug/lien-he', limit.lead, listing.rentLead);

router.get('/du-an', project.index);
router.get('/du-an/:slug', project.detail);

router.get('/tin-tuc', news.index);
router.get('/tin-tuc/:slug', news.detail);

router.use('/user', userRoute);

module.exports = router;
