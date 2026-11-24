// Controller mỏng: đọc request, gọi service, render view. Dùng chung cho tin bán và tin cho thuê.
const listingService = require('../../services/listing.service');

// [GET] /nha-dat-ban
module.exports.sale = async (req, res) => {
  const data = await listingService.getListingPage('sale');
  res.render('client/pages/listing/index', data);
};

// [GET] /nha-dat-cho-thue
module.exports.rent = async (req, res) => {
  const data = await listingService.getListingPage('rent');
  res.render('client/pages/listing/index', data);
};
