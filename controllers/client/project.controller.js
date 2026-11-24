const projectService = require('../../services/project.service');

// [GET] /du-an
module.exports.index = async (req, res) => {
  const data = await projectService.getProjectPage(req.query);
  res.render('client/pages/project/index', {
    pageTitle: 'Dự án bất động sản | Nhà Việt',
    metaDescription: 'Danh sách dự án bất động sản nổi bật trên toàn quốc.',
    ...data,
  });
};

// [GET] /du-an/:slug
module.exports.detail = async (req, res, next) => {
  const data = await projectService.getProjectDetail(req.params.slug);
  if (!data) return next();
  res.render('client/pages/project/detail', {
    pageTitle: `${data.project.name} | Nhà Việt`,
    metaDescription: data.project.description,
    ...data,
  });
};
