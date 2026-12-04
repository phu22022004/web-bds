// Controller mỏng: đọc request, gọi service, render view.
const homeService = require('../../services/home.service');

// [GET] /
module.exports.index = async (req, res) => {
  const data = await homeService.getHomeData();
  res.render('client/pages/home/index', {
    pageTitle: 'Nhà Việt | Bất động sản dành cho bạn',
    metaDescription: 'Nhà Việt - Nền tảng tìm kiếm bất động sản trên toàn quốc',
    ...data,
  });
};
