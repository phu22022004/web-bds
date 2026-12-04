// Kiểm tra dữ liệu đầu vào từ form admin: trả { errors: {field: message}, values: {...} }
const Account = require('../../models/account.model');

// Đăng nhập admin
module.exports.validateLogin = (body) => {
  const errors = {};
  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';
  if (!email) errors.email = 'Vui lòng nhập email.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Email không hợp lệ.';
  if (!password) errors.password = 'Vui lòng nhập mật khẩu.';
  return { errors, values: { email, password } };
};

// Tạo/sửa dự án
module.exports.validateProject = (body) => {
  const errors = {};
  const name = (body.name || '').trim();
  if (!name) errors.name = 'Tên dự án không được để trống.';
  else if (name.length > 200) errors.name = 'Tên tối đa 200 ký tự.';
  const status = body.status || 'selling';
  if (!['selling', 'upcoming', 'handed_over'].includes(status)) errors.status = 'Trạng thái không hợp lệ.';
  return {
    errors,
    values: {
      name,
      developer: (body.developer || '').trim(),
      status,
      type: ['apartment', 'urban', 'complex'].includes(body.type) ? body.type : 'apartment',
      address: {
        province: (body.province || '').trim(),
        district: (body.district || '').trim(),
        ward: (body.ward || '').trim(),
        street: (body.street || '').trim(),
      },
      areaRange: (body.areaRange || '').trim(),
      priceRange: (body.priceRange || '').trim(),
      description: (body.description || '').trim(),
      featured: body.featured === '1',
      tag: (body.tag || '').trim(),
    },
  };
};

// Tạo/sửa tin tức
module.exports.validateNews = (body) => {
  const errors = {};
  const title = (body.title || '').trim();
  if (!title) errors.title = 'Tiêu đề không được để trống.';
  else if (title.length > 300) errors.title = 'Tiêu đề tối đa 300 ký tự.';
  if (!body.content || body.content.trim() === '' || body.content.trim() === '<p></p>') {
    errors.content = 'Nội dung không được để trống.';
  }
  return {
    errors,
    values: {
      title,
      summary: (body.summary || '').trim(),
      content: body.content || '',
      category: (body.category || 'TIN THỊ TRƯỜNG').trim().toUpperCase(),
      status: body.status === 'draft' ? 'draft' : 'published',
      featured: body.featured === '1',
      readMinutes: Math.max(1, Math.min(60, parseInt(body.readMinutes) || 5)),
      publishAt: body.publishAt ? new Date(body.publishAt) : new Date(),
    },
  };
};

// Tạo/sửa tài khoản admin
module.exports.validateAccount = async (body, isCreate = false) => {
  const errors = {};
  const fullName = (body.fullName || '').trim();
  if (!fullName) errors.fullName = 'Họ tên không được để trống.';
  const email = (body.email || '').trim().toLowerCase();
  if (!email) errors.email = 'Email không được để trống.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Email không hợp lệ.';
  if (isCreate) {
    if (!body.password) errors.password = 'Mật khẩu không được để trống.';
    else if (body.password.length < 8) errors.password = 'Mật khẩu tối thiểu 8 ký tự.';
    else if (!/[a-zA-Z]/.test(body.password) || !/\d/.test(body.password))
      errors.password = 'Mật khẩu phải có cả chữ và số.';
    // Kiểm tra email trùng (chỉ khi tạo mới)
    if (!errors.email) {
      const exist = await Account.findOne({ email, deleted: { $ne: true } }).lean();
      if (exist) errors.email = 'Email này đã được sử dụng.';
    }
  } else if (body.password && body.password.length > 0) {
    if (body.password.length < 8) errors.password = 'Mật khẩu tối thiểu 8 ký tự.';
    else if (!/[a-zA-Z]/.test(body.password) || !/\d/.test(body.password))
      errors.password = 'Mật khẩu phải có cả chữ và số.';
  }
  return {
    errors,
    values: { fullName, email, password: body.password || '', roleId: body.roleId || null, status: body.status || 'active' },
  };
};

// Tạo/sửa vai trò
module.exports.validateRole = (body) => {
  const errors = {};
  const title = (body.title || '').trim();
  if (!title) errors.title = 'Tên vai trò không được để trống.';
  const permissions = Array.isArray(body.permissions)
    ? body.permissions
    : body.permissions ? [body.permissions] : [];
  return { errors, values: { title, permissions } };
};
