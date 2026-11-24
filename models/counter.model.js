// Bộ đếm tăng dần an toàn khi nhiều người đăng tin cùng lúc (dùng cho mã tin). $inc của Mongo là thao tác nguyên tử.
const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });
const Counter = mongoose.model('Counter', counterSchema, 'counters');

// nextSeq('listingCode') -> 1, 2, 3...
Counter.nextSeq = async (name) => {
  const c = await Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  return c.seq;
};

module.exports = Counter;
