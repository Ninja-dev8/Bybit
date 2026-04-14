const connectDB = require('./db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const db = await connectDB();
    const users = db.collection('users');
    const logs  = db.collection('datas');
    const balCol = db.collection('balance');

    const { action, email, btcAmount, price } = req.body || {};

    if (action === 'buy') {
      const user = await users.findOne({ email: email.toLowerCase() });
      if (!user) return res.json({ error: 'User not found.' });
      const cost = parseFloat(btcAmount) * parseFloat(price);
      if (cost > user.balance) return res.json({ error: 'Insufficient balance.' });
      const newBal = user.balance - cost;
      const newBtc = (user.btc || 0) + parseFloat(btcAmount);
      await users.updateOne({ email: email.toLowerCase() }, { $set: { balance: newBal, btc: newBtc } });
      await logs.insertOne({ type: 'BUY_BTC', email: email.toLowerCase(), btcAmount: parseFloat(btcAmount), price: parseFloat(price), cost, time: new Date() });
      await balCol.updateOne({ email: email.toLowerCase() }, { $set: { balance: newBal, updatedAt: new Date() } }, { upsert: true });
      return res.json({ success: true, newBalance: newBal, newBtc });
    }

    if (action === 'sell') {
      const user = await users.findOne({ email: email.toLowerCase() });
      if (!user) return res.json({ error: 'User not found.' });
      if (parseFloat(btcAmount) > (user.btc || 0)) return res.json({ error: 'Insufficient BTC.' });
      const revenue = parseFloat(btcAmount) * parseFloat(price);
      const newBal  = user.balance + revenue;
      const newBtc  = (user.btc || 0) - parseFloat(btcAmount);
      await users.updateOne({ email: email.toLowerCase() }, { $set: { balance: newBal, btc: newBtc } });
      await logs.insertOne({ type: 'SELL_BTC', email: email.toLowerCase(), btcAmount: parseFloat(btcAmount), price: parseFloat(price), revenue, time: new Date() });
      await balCol.updateOne({ email: email.toLowerCase() }, { $set: { balance: newBal, updatedAt: new Date() } }, { upsert: true });
      return res.json({ success: true, newBalance: newBal, newBtc });
    }

    if (action === 'get_trades') {
      const trades = await logs.find({ email: email.toLowerCase(), type: { $in: ['BUY_BTC','SELL_BTC'] } }).sort({ time: -1 }).limit(50).toArray();
      return res.json({ success: true, trades });
    }

    return res.json({ error: 'Unknown action.' });

  } catch(err) {
    console.error('trading error:', err);
    return res.status(500).json({ error: err.message });
  }
};