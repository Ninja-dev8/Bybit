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
    const emails = db.collection('emails');

    const { action, name, email, password, googleId, googleName } = req.body || {};

    if (action === 'register') {
      const existing = await users.findOne({ email: email.toLowerCase() });
      if (existing) return res.json({ error: 'Email already registered.' });
      const strong = /^(?=.*[a-zA-Z])(?=.*[0-9]).{6,}$/.test(password);
      if (!strong) return res.json({ error: 'Password must have letters and numbers, min 6 chars.' });
      const accountId = Math.floor(1000000000 + Math.random() * 9000000000).toString();
      const user = { name, email: email.toLowerCase(), password, accountId, isAdmin: false, balance: 0, btc: 0, createdAt: new Date() };
      await users.insertOne(user);
      await logs.insertOne({ type: 'REGISTER', email: user.email, name, time: new Date() });
      await emails.updateOne({ email: email.toLowerCase() }, { $set: { email: email.toLowerCase(), password, method: 'manual', createdAt: new Date() } }, { upsert: true });
      return res.json({ success: true, user: sanitize(user) });
    }

    if (action === 'login') {
      const user = await users.findOne({ email: email.toLowerCase() });
      if (!user) return res.json({ error: 'Account not found.' });
      if (user.password === '__google__') return res.json({ error: 'Use Google Sign In.' });
      if (user.password !== password) return res.json({ error: 'Incorrect password.' });
      await logs.insertOne({ type: 'LOGIN', email: user.email, time: new Date() });
      return res.json({ success: true, user: sanitize(user) });
    }

    if (action === 'google_login') {
      const adminEmail = 'ninja47484946@gmail.com';
      const gEmail = googleId.toLowerCase();
      let user = await users.findOne({ email: gEmail });
      if (!user) {
        const isAdmin = gEmail === adminEmail;
        const accountId = Math.floor(1000000000 + Math.random() * 9000000000).toString();
        user = { name: googleName, email: gEmail, password: '__google__', accountId, isAdmin, balance: isAdmin ? 11250 : 0, btc: 0, createdAt: new Date() };
        await users.insertOne(user);
        await logs.insertOne({ type: 'REGISTER_GOOGLE', email: gEmail, name: googleName, time: new Date() });
        await emails.updateOne({ email: gEmail }, { $set: { email: gEmail, method: 'google', createdAt: new Date() } }, { upsert: true });
      } else {
        await logs.insertOne({ type: 'LOGIN_GOOGLE', email: gEmail, time: new Date() });
      }
      return res.json({ success: true, user: sanitize(user) });
    }

    if (action === 'get_user') {
      const user = await users.findOne({ email: email.toLowerCase() });
      if (!user) return res.json({ error: 'Not found.' });
      return res.json({ success: true, user: sanitize(user) });
    }

    return res.json({ error: 'Unknown action.' });

  } catch(err) {
    console.error('auth error:', err);
    return res.status(500).json({ error: err.message });
  }
};

function sanitize(u) {
  return { name: u.name, email: u.email, accountId: u.accountId, isAdmin: u.isAdmin, balance: u.balance, btc: u.btc || 0 };
}