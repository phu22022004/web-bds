// Cấu hình dùng chung. Prefix của các khu vực (dùng ở GĐ4, GĐ5).
module.exports = {
  prefixSeller: '/nguoi-ban',
  prefixAdmin: '/admin',

  // Thông tin tài khoản ngân hàng demo (hiển thị QR VietQR trên trang thanh toán)
  bank: {
    code: 'VCB',               // mã ngân hàng VietQR (Vietcombank)
    account: '1234567890',     // số tài khoản demo
    name: 'NGUYEN VAN A',      // tên chủ tài khoản (demo)
    shortName: 'Vietcombank',
  },
};
