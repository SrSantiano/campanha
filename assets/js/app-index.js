// Index: require session, list players from API, allow logout
(function(){
  function byId(id){ return document.getElementById(id); }
  function fetchJSON(url, opts){ return fetch(url, Object.assign({ credentials: 'include' }, opts || {})).then(r => r.json()); }
  function normPct(v, max, fallback){
    const value = Number(v);
    const maxValue = Number(max) || Number(fallback);
    if (!Number.isFinite(value) || !Number.isFinite(maxValue) || maxValue <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((value / maxValue) * 100)));
  }

  async function ensureSession(){
    try {
      const me = await fetchJSON('api/me.php');
      if (!me.ok) { window.location.href = 'login.html'; return null; }
      if (me.is_master){ window.location.href = 'master.html'; return null; }
      return me;
    } catch {
      window.location.href = 'login.html';
      return null;
    }
  }

  function render(players, me){
    const grid = byId('cards');
    if (!grid) return;
    grid.innerHTML = '';
    grid.setAttribute('role', 'list');

    const frag = document.createDocumentFragment();

    players.forEach(player => {
      const card = document.createElement('a');
      card.className = 'card card-game';
      card.setAttribute('role', 'listitem');
      card.href = `player.html?id=${encodeURIComponent(player.id)}`;

      const pvPct  = normPct(player.pv,  player.pv_max, 100);
      const sanPct = normPct(player.san, player.san_max, 100);
      const attrs = (() => {
        try { return player.atributos_json ? JSON.parse(player.atributos_json) : {}; }
        catch { return {}; }
      })();
      const pericias = (() => {
        try {
          if (!player.pericias_json) return [];
          const parsed = JSON.parse(player.pericias_json);
          return Array.isArray(parsed) ? parsed : [];
        } catch { return []; }
      })();
      const imgSrc = player.img_url || player.img || 'img/default.jpg';

      function mkAttr(label, value){
        const n = Number(value);
        const display = Number.isFinite(n) ? (n > 0 ? `+${n}` : `${n}`) : '—';
        return `<div class="attr"><span class="k">${label}</span><span class="v">${display}</span></div>`;
      }

      const forca = attrs.for ?? attrs.str;
      const des   = attrs.des ?? attrs.dex ?? attrs.agi;
      const res   = attrs.res ?? attrs.const ?? attrs.con;
      const intel = attrs.int;
      const sab   = attrs.sab ?? attrs.wis;
      const car   = attrs.car ?? attrs.cha;

      const attrsHtml = `
        <div class="attr-row">
          ${mkAttr('Forca:', forca)}
          ${mkAttr('Destreza:', des)}
          ${mkAttr('Constituicao:', res)}
        </div>
        <div class="attr-row">
          ${mkAttr('Inteligencia:', intel)}
          ${mkAttr('Sabedoria:', sab)}
          ${mkAttr('Carisma:', car)}
        </div>`;
      const periciasHtml = `
        <div class="skills">
          ${
            pericias.length
              ? pericias.slice(0, 6).map(skill => `<span class="chip">${skill}</span>`).join('')
              : '<span class="chip muted">Sem pericias</span>'
          }
        </div>`;

      card.innerHTML = `
        <div class="top-img"><img src="${imgSrc}" alt="Imagem do personagem: ${player.nome || 'personagem'}" loading="lazy" decoding="async"></div>
        <div class="body">
          <div class="name">${player.nome || 'Sem nome'}</div>
          <div class="meta">
            <span class="pill">Ocupação: ${player.ocupacao || '—'}</span>
            <span class="pill">Curso: ${player.curso || '—'}</span>
          </div>
          <div class="bars">
            <div class="bar pv" title="Pontos de Vida"><div class="fill" style="width:${pvPct}%"></div></div>
            <div class="labels"><span>Saúde Física</span><span>${pvPct}%</span></div>
            <div class="bar san" title="Sanidade"><div class="fill" style="width:${sanPct}%"></div></div>
            <div class="labels"><span>Sanidade</span><span>${sanPct}%</span></div>
          </div>
          <div class="attrs">${attrsHtml}</div>
          ${periciasHtml}
        </div>`;

      if (me && me.player_id === player.id){
        const badge = document.createElement('div');
        badge.className = 'pill';
        badge.textContent = 'Seu personagem';
        badge.style.position = 'absolute';
        badge.style.top = '8px';
        badge.style.right = '8px';
        card.style.position = 'relative';
        card.appendChild(badge);
      }

      frag.appendChild(card);
    });

    grid.appendChild(frag);
  }

  async function main(){
    const me = await ensureSession();
    if (!me) return;

    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    const nav = document.querySelector('nav.tabs');
    if (nav){
      const logout = document.createElement('button');
      logout.className = 'tab';
      logout.type = 'button';
      logout.textContent = 'Sair';
      logout.onclick = async () => {
        await fetchJSON('api/logout.php');
        window.location.href = 'login.html';
      };
      nav.appendChild(logout);
    }

    const res = await fetchJSON('api/players.php');
    if (!res.ok){
      console.error(res.error || 'Falha ao carregar jogadores');
      return;
    }

    render(res.players || [], me);
  }

  document.addEventListener('DOMContentLoaded', main);
})();
