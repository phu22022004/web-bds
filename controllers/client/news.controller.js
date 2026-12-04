const newsService = require('../../services/news.service');

// [GET] /tin-tuc
module.exports.index = async (req, res) => {
  const data = await newsService.getNewsPage(req.query);
  res.render('client/pages/news/index', {
    pageTitle: 'Tin tức bất động sản mới nhất | Nhà Việt',
    metaDescription: 'Tin tức bất động sản Việt Nam mới nhất',
    ...data,
  });
};

// [GET] /tin-tuc/:slug
module.exports.detail = async (req, res, next) => {
  const data = await newsService.getNewsDetail(req.params.slug);
  if (!data) return next();
  res.render('client/pages/news/detail', {
    pageTitle: `${data.article.title} | Nhà Việt`,
    metaDescription: data.article.summary,
    ...data,
  });
};
