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

    const { action, email, amount, toAccountId } = req.body || {};

    if (action === 'get') {
      const user = await users.findOne({ email: email.toLowerCase() });
      if (!user) return res.json({ error: 'User not found.' });
      return res.json({ success: true, balance: user.balance, btc: user.btc || 0 });
    }

    if (action === 'set') {
      const user = await users.findOne({ email: email.toLowerCase() });
      if (!user) return res.json({ error: 'User not found.' });
      await users.updateOne({ email: email.toLowerCase() }, { $set: { balance: parseFloat(amount) } });
      await logs.insertOne({ type: 'BALANCE_EDIT', email: email.toLowerCase(), oldBalance: user.balance, newBalance: parseFloat(amount), time: new Date() });
      await balCol.updateOne({ email: email.toLowerCase() }, { $set: { email: email.toLowerCase(), balance: parseFloat(amount), updatedAt: new Date() } }, { upsert: true });
      return res.json({ success: true });
    }

    if (action === 'transfer') {
      const fromUser = await users.findOne({ email: email.toLowerCase() });
      const toUser   = await users.findOne({ accountId: toAccountId });
      if (!fromUser) return res.json({ error: 'Your account not found.' });
      if (!toUser)   return res.json({ error: 'Recipient account not found.' });
      if (toUser.email === fromUser.email) return res.json({ error: 'Cannot transfer to yourself.' });
      if (parseFloat(amount) > fromUser.balance) return res.json({ error: 'Insufficient balance.' });
      const newFrom = fromUser.balance - parseFloat(amount);
      const newTo   = toUser.balance   + parseFloat(amount);
      await users.updateOne({ email: fromUser.email }, { $set: { balance: newFrom } });
      await users.updateOne({ email: toUser.email   }, { $set: { balance: newTo  } });
      await logs.insertOne({ type: 'TRANSFER', from: fromUser.email, to: toUser.email, amount: parseFloat(amount), time: new Date() });
      for (const [em, bal] of [[fromUser.email, newFrom],[toUser.email, newTo]]) {
        await balCol.updateOne({ email: em }, { $set: { email: em, balance: bal, updatedAt: new Date() } }, { upsert: true });
      }
      return res.json({ success: true, toName: toUser.name, newBalance: newFrom });
    }

    return res.json({ error: 'Unknown action.' });

  } catch(err) {
    console.error('balance error:', err);
    return res.status(500).json({ error: err.message });
  }
};