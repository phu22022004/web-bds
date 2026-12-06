// Geocode tất cả tin chưa có tọa độ, dùng Nominatim (OSM), 1 req/giây.
// Chạy: node scripts/geocode-listings.js
// Có thể chạy lại nhiều lần (chỉ xử lý tin chưa có location).
require('dotenv').config();
const mongoose = require('mongoose');
const https = require('https');

async function nominatim(query) {
  return new Promise((resolve) => {
    const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(query);
    const req = https.get(url, { headers: { 'User-Agent': 'NhaViet-Portfolio/1.0' } }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json && json[0]) resolve({ lat: parseFloat(json[0].lat), lng: parseFloat(json[0].lon) });
          else resolve(null);
        } catch { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
  });
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

// Bỏ prefix hành chính (Phường, Quận...) để Nominatim tìm đúng hơn
function stripAdmin(s) { return (s || '').replace(/^(phường|xã|thị trấn|quận|huyện|thị xã|thành phố)\s+/i, '').trim(); }
function stripNumber(s) { return (s || '').replace(/^\d[\d\s\/\-]*/, '').trim(); }

async function geocodeListing(listing) {
  const { street, ward, district, province } = listing.address || {};
  const st = stripNumber(street || '');
  const wa = stripAdmin(ward || '');
  const di = stripAdmin(district || '');
  const pr = stripAdmin(province || '');

  // 4 mức fallback: chi tiết → bớt dần
  const queries = [
    [st, wa, di, pr].filter(Boolean).join(', '),
    [st, di, pr].filter(Boolean).join(', '),
    [wa, di, pr].filter(Boolean).join(', '),
    [di, pr].filter(Boolean).join(', '),
  ].filter(Boolean);

  for (const q of queries) {
    if (!q) continue;
    const result = await nominatim(q);
    await sleep(1100); // tuân thủ rate limit Nominatim
    if (result) return result;
  }
  return null;
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URL);
  const Listing = require('../models/listing.model');

  const listings = await Listing.find({ location: { $exists: false } }).select('_id address title code');
  console.log(`Tìm thấy ${listings.length} tin chưa có tọa độ.`);

  let ok = 0, fail = 0;
  for (const l of listings) {
    const coords = await geocodeListing(l);
    if (coords) {
      await Listing.updateOne({ _id: l._id }, { $set: { location: coords } });
      console.log(`✓ ${l.code} "${l.title.slice(0, 40)}" → ${coords.lat}, ${coords.lng}`);
      ok++;
    } else {
      console.log(`✗ ${l.code} "${l.title.slice(0, 40)}" — không tìm được tọa độ`);
      fail++;
    }
  }

  console.log(`\nXong: ${ok} thành công, ${fail} thất bại.`);
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
