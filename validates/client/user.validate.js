// Kiểm tra dữ liệu form tài khoản ở SERVER (client cũng kiểm tra để báo sớm, nhưng không được tin client).
// Mỗi hàm trả về { values, errors }: values đã làm sạch (để điền lại form), errors = { tênTrường: 'thông báo tiếng Việt' }.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const str = (v) => (typeof v === 'string' ? v.trim() : '');

// 0912 345 678 / +84912345678 / 84912345678 -> 0912345678
function normalizePhone(raw) {
  let d = str(raw).replace(/[\s.\-()]/g, '');
  if (d.startsWith('+84')) d = '0' + d.slice(3);
  else if (d.startsWith('84') && d.length === 11) d = '0' + d.slice(2);
  return d;
}

const validPhone = (p) => /^0\d{9}$/.test(p);
const validEmail = (e) => e.length <= 120 && EMAIL_RE.test(e);

function passwordError(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự';
  if (pw.length > 72) return 'Mật khẩu không được dài quá 72 ký tự';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Mật khẩu cần có cả chữ và số';
  return '';
}

module.exports.register = (body = {}) => {
  const values = {
    fullName: str(body.fullName).replace(/\s+/g, ' '),
    email: str(body.email).toLowerCase(),
    phone: normalizePhone(body.phone),
    accountType: body.accountType === 'agent' ? 'agent' : 'finder',
    terms: body.terms === 'on' || body.terms === 'true',
  };
  const errors = {};
  if (values.fullName.length < 2) errors.fullName = 'Vui lòng nhập họ và tên (ít nhất 2 ký tự)';
  else if (values.fullName.length > 60) errors.fullName = 'Họ và tên không được dài quá 60 ký tự';
  if (!validPhone(values.phone)) errors.phone = 'Số điện thoại phải có 10 chữ số, bắt đầu bằng số 0';
  if (!validEmail(values.email)) errors.email = 'Email chưa đúng định dạng, ví dụ: ten@gmail.com';
  const pe = passwordError(body.password);
  if (pe) errors.password = pe;
  if (!values.terms) errors.terms = 'Bạn cần đồng ý với Điều khoản dịch vụ để tiếp tục';
  return { values, errors, password: typeof body.password === 'string' ? body.password : '' };
};

module.exports.login = (body = {}) => {
  const raw = str(body.account);
  const isEmail = raw.includes('@');
  const values = { account: raw.slice(0, 120), remember: body.remember === 'on' };
  const errors = {};
  const key = isEmail ? raw.toLowerCase() : normalizePhone(raw);
  if (!raw) errors.account = 'Vui lòng nhập email hoặc số điện thoại';
  else if (isEmail ? !validEmail(key) : !validPhone(key)) errors.account = 'Hãy nhập email hợp lệ hoặc số điện thoại 10 chữ số';
  if (typeof body.password !== 'string' || !body.password) errors.password = 'Vui lòng nhập mật khẩu';
  return { values, errors, key: errors.account ? '' : key, isEmail, password: typeof body.password === 'string' ? body.password : '' };
};

module.exports.forgot = (body = {}) => {
  const values = { email: str(body.email).toLowerCase() };
  const errors = {};
  if (!validEmail(values.email)) errors.email = 'Email chưa đúng định dạng, ví dụ: ten@gmail.com';
  return { values, errors };
};

module.exports.reset = (body = {}) => {
  const values = { email: str(body.email).toLowerCase(), otp: str(body.otp).replace(/\s/g, '') };
  const errors = {};
  if (!validEmail(values.email)) errors.email = 'Email chưa đúng định dạng, ví dụ: ten@gmail.com';
  if (!/^\d{6}$/.test(values.otp)) errors.otp = 'Mã OTP gồm đúng 6 chữ số';
  const pe = passwordError(body.password);
  if (pe) errors.password = pe;
  else if (body.password !== body.confirmPassword) errors.confirmPassword = 'Mật khẩu nhập lại chưa khớp';
  return { values, errors, password: typeof body.password === 'string' ? body.password : '' };
};

// Chỉ cho phép chuyển hướng tới đường dẫn nội bộ ("/nha-dat-ban"), chặn "//evil.com" và "https://..." (open redirect)
module.exports.safeNext = (next) => {
  const n = str(next);
  return n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') && n.length < 300 ? n : '';
};

// Cập nhật thông tin cá nhân (kênh người bán, trang Tài khoản)
module.exports.profile = (body = {}) => {
  const values = { fullName: str(body.fullName).replace(/\s+/g, ' '), phone: normalizePhone(body.phone) };
  const errors = {};
  if (values.fullName.length < 2) errors.fullName = 'Vui lòng nhập họ và tên (ít nhất 2 ký tự)';
  else if (values.fullName.length > 60) errors.fullName = 'Họ và tên không được dài quá 60 ký tự';
  if (!validPhone(values.phone)) errors.phone = 'Số điện thoại phải có 10 chữ số, bắt đầu bằng số 0';
  return { values, errors };
};

// Đổi mật khẩu khi đã đăng nhập: cần mật khẩu hiện tại
module.exports.changePassword = (body = {}) => {
  const errors = {};
  const current = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const next = typeof body.newPassword === 'string' ? body.newPassword : '';
  if (!current) errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại';
  const pe = passwordError(next);
  if (pe) errors.newPassword = pe;
  else if (next === current) errors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại';
  else if (next !== body.confirmPassword) errors.confirmPassword = 'Mật khẩu nhập lại chưa khớp';
  return { errors, current, next };
};

// Yêu cầu liên hệ từ khách (form ở trang chi tiết tin)
module.exports.lead = (body = {}) => {
  const values = { name: str(body.name).replace(/\s+/g, ' '), phone: normalizePhone(body.phone), message: str(body.message).slice(0, 500) };
  const errors = {};
  if (values.name.length < 2) errors.name = 'Vui lòng nhập họ tên (ít nhất 2 ký tự)';
  else if (values.name.length > 60) errors.name = 'Họ tên không được dài quá 60 ký tự';
  if (!validPhone(values.phone)) errors.phone = 'Số điện thoại phải có 10 chữ số, bắt đầu bằng số 0';
  return { values, errors };
};

module.exports.normalizePhone = normalizePhone;
