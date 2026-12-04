// Upload ảnh lên Cloudinary + kiểm tra file thật sự là ảnh (không tin phần đuôi file hay Content-Type do client gửi).
const cloudinary = require('../config/cloudinary');

// Nhận dạng ảnh bằng "chữ ký" (magic bytes) ở đầu file
function detectImageType(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

const cloudName = () => process.env.CLOUDINARY_CLOUD_NAME;

// Chỉ chấp nhận URL ảnh do chính Cloudinary của dự án trả về (chặn người dùng nhét URL tùy ý vào tin đăng)
// Nếu truyền userId: ảnh còn phải nằm trong thư mục nhaviet/listings/<userId>/ (không dùng được ảnh của người khác;
// nếu không, A gắn ảnh của B vào tin rồi bỏ ra sẽ làm xóa mất ảnh của B trên Cloudinary).
function isOwnImageUrl(url, userId) {
  if (typeof url !== 'string' || url.length >= 400) return false;
  if (!url.startsWith(`https://res.cloudinary.com/${cloudName()}/image/upload/`)) return false;
  return userId ? url.includes(`/nhaviet/listings/${userId}/`) : true;
}

// Lấy public_id từ URL: https://res.cloudinary.com/<cloud>/image/upload/v123/nhaviet/listings/abc.jpg -> nhaviet/listings/abc
function publicIdFromUrl(url) {
  if (!isOwnImageUrl(url)) return null;
  const m = url.match(/\/image\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?((?:nhaviet)\/.+?)(?:\.[a-z0-9]+)?$/i);
  return m ? m[1] : null;
}

// Upload 1 buffer lên Cloudinary vào thư mục bất kỳ, trả về secure_url
function uploadToFolder(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ width: 1800, height: 1800, crop: 'limit' }],
      },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(buffer);
  });
}

// Upload ảnh tin đăng (nhaviet/listings/<userId>/)
function uploadBuffer(buffer, userId) {
  return uploadToFolder(buffer, `nhaviet/listings/${userId}`);
}

// Xóa ảnh khỏi Cloudinary (không báo lỗi nếu thất bại: chỉ ghi log phía server)
async function removeImages(urls) {
  const ids = (urls || []).map(publicIdFromUrl).filter(Boolean);
  await Promise.all(
    ids.map((id) =>
      cloudinary.uploader.destroy(id, { resource_type: 'image' }).catch((e) => console.error('[Cloudinary] Xóa ảnh thất bại:', e.message))
    )
  );
}

module.exports = { detectImageType, isOwnImageUrl, publicIdFromUrl, uploadBuffer, uploadToFolder, removeImages };
