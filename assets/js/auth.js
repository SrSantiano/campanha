// Very simple, client-side only auth mapped to players
// WARNING: Not secure. Meant only for simple gating.
(function(){
  const SKEY = 'SESSION_V1';

  function loadPlayers(){
    try { return Array.isArray(window.PLAYERS) ? window.PLAYERS : []; } catch(_) { return []; }
  }

  function findUser(username){
    const u = String(username || '').trim().toLowerCase();
    return loadPlayers().find(p => (p.user || p.id || '').toLowerCase() === u);
  }

  function login(username, password){
    const p = findUser(username);
    if (!p) return { ok:false, error:'Usuário não encontrado' };
    const pass = String(password || '');
    const expected = String(p.pass || p.password || '');
    if (!expected || pass !== expected) return { ok:false, error:'Senha inválida' };
    const session = { id: p.id, username: p.user || p.id, startedAt: Date.now() };
    localStorage.setItem(SKEY, JSON.stringify(session));
    return { ok:true, session };
  }

  function logout(){ localStorage.removeItem(SKEY); }

  function current(){
    try { const raw = localStorage.getItem(SKEY); if (!raw) return null; return JSON.parse(raw); } catch(_) { return null; }
  }

  function requireAuth(redirectTo){
    if (!current()) { window.location.href = redirectTo || 'login.html'; return false; }
    return true;
  }

  function currentPlayer(){
    const s = current(); if (!s) return null; const players = loadPlayers();
    return players.find(p => p && p.id === s.id) || null;
  }

  window.AUTH = { login, logout, current, requireAuth, currentPlayer, findUser };
})();

