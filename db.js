// ══════════════════════════════════════
//  BYBIT — Frontend API Client
// ══════════════════════════════════════

const API = {

  // ── SESSION ──
  getSession()     { try { return JSON.parse(localStorage.getItem('bbt_session')||'null'); } catch(e){return null;} },
  setSession(user) { localStorage.setItem('bbt_session', JSON.stringify(user)); },
  clearSession()   { localStorage.removeItem('bbt_session'); },
  getCurrentUser() { return this.getSession(); },

  // ── HTTP CALL ──
  async call(endpoint, body) {
    try {
      const r = await fetch('/api/' + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      return await r.json();
    } catch(e) {
      console.error('API error:', e);
      return { error: 'Connection error.' };
    }
  },

  // ── AUTH ──
  async register(name, email, password) {
    return await this.call('auth', { action:'register', name, email, password });
  },
  async login(email, password) {
    return await this.call('auth', { action:'login', email, password });
  },
  async googleLogin(googleEmail, googleName) {
    return await this.call('auth', { action:'google_login', googleId: googleEmail, googleName });
  },

  // ── BALANCE ──
  async getBalance(email) {
    const r = await this.call('balance', { action:'get', email });
    return r.error ? 0 : (r.balance || 0);
  },
  async getBTC(email) {
    const r = await this.call('balance', { action:'get', email });
    return r.error ? 0 : (r.btc || 0);
  },
  async setBalance(email, amount) {
    return await this.call('balance', { action:'set', email, amount });
  },
  async transfer(fromEmail, toAccountId, amount) {
    return await this.call('balance', { action:'transfer', email: fromEmail, toAccountId, amount });
  },

  // ── TRADING ──
  async buyBTC(email, btcAmount, price) {
    return await this.call('trading', { action:'buy', email, btcAmount, price });
  },
  async sellBTC(email, btcAmount, price) {
    return await this.call('trading', { action:'sell', email, btcAmount, price });
  },
  async getTrades(email) {
    const r = await this.call('trading', { action:'get_trades', email });
    return r.trades || [];
  },

  // ── ADMIN ──
  async searchUsers(query) {
    const r = await this.call('admin', { action:'search', query });
    return r.users || [];
  },

  // ── FORMAT ──
  fmt(n, d=2) {
    return '$' + parseFloat(n||0).toLocaleString('en-US', {minimumFractionDigits:d, maximumFractionDigits:d});
  }
};