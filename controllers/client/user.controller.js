// Trang đăng nhập / đăng ký. GĐ1: chỉ render giao diện; xử lý thật (bcrypt, session) làm ở GĐ3.

// [GET] /user/login
module.exports.login = (req, res) => {
  res.render('client/pages/user/login', {
    pageTitle: 'Đăng nhập | Nhà Việt',
    metaDescription: 'Đăng nhập tài khoản Nhà Việt - Nền tảng tìm kiếm và đăng tin bất động sản toàn quốc.',
    activeTab: 'login',
  });
};

// [GET] /user/register
module.exports.register = (req, res) => {
  res.render('client/pages/user/register', {
    pageTitle: 'Đăng ký | Nhà Việt',
    metaDescription: 'Đăng ký tài khoản Nhà Việt để đăng tin và khám phá bất động sản.',
    activeTab: 'register',
  });
};
