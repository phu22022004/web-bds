const projectService = require('../../services/project.service');

// [GET] /du-an
module.exports.index = async (req, res) => {
  const data = await projectService.getProjectPage();
  res.render('client/pages/project/index', {
    pageTitle: 'Dự án bất động sản | Nhà Việt',
    metaDescription: 'Danh sách dự án bất động sản nổi bật trên toàn quốc.',
    ...data,
  });
};
