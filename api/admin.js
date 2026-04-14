const connectDB = require('./db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const db = await connectDB();
    const users = db.collection('users');
    const { action, query } = req.body || {};

    if (action === 'search') {
      const results = await users.find({
        $or: [
          { name:  { $regex: query, $options: 'i' } },
          { email: { $regex: query, $options: 'i' } }
        ]
      }).limit(10).toArray();
      return res.json({ success: true, users: results.map(u => ({
        name: u.name, email: u.email, accountId: u.accountId, balance: u.balance, isAdmin: u.isAdmin
      })) });
    }

    return res.json({ error: 'Unknown action.' });

  } catch(err) {
    console.error('admin error:', err);
    return res.status(500).json({ error: err.message });
  }
};