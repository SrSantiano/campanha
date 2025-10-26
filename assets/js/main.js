// Index page logic: simple auth gate, render cards with overrides
(function(){
  const S_OVR = 'PLAYER_OVERRIDES:'; // prefix per id
  function byId(id){ return document.getElementById(id); }
  function getSession(){ return (window.AUTH && window.AUTH.current && window.AUTH.current()) || null; }
  function require(){ return window.AUTH && window.AUTH.requireAuth && window.AUTH.requireAuth('login.html'); }
  function year(){ const y = byId('year'); if (y) y.textContent = new Date().getFullYear(); }
  function merge(base, ovr){ if (!ovr) return base; const out = JSON.parse(JSON.stringify(base||{}));
    for (const k in ovr){ if (ovr[k] && typeof ovr[k] === 'object' && !Array.isArray(ovr[k])) out[k] = merge(out[k], ovr[k]); else out[k] = ovr[k]; }
    return out; }
  function loadOverride(id){ try{ const raw = localStorage.getItem(S_OVR+id); return raw? JSON.parse(raw): null; }catch(_){ return null; } }
  function normPct(v,max,fb){ const n=Number(v), m=Number(max)||Number(fb); if(!Number.isFinite(n)||!Number.isFinite(m)||m<=0)return 0; return Math.max(0,Math.min(100,Math.round((n/m)*100))); }

  document.addEventListener('DOMContentLoaded', () => {
    year();
    if (!require()) return;

    const nav = document.querySelector('nav.tabs');
    if (nav) {
      nav.setAttribute('aria-label','Navegação principal');
      const btn = document.createElement('button');
      btn.className = 'tab'; btn.type='button'; btn.textContent='Sair';
      btn.addEventListener('click', ()=>{ window.AUTH.logout(); window.location.href='login.html'; });
      nav.appendChild(btn);
    }

    const grid = byId('cards');
    if (!grid || !Array.isArray(window.PLAYERS)) return;

    // Build fresh to ensure overrides apply
    grid.innerHTML = '';
    grid.setAttribute('role','list');

    const session = getSession();
    const frag = document.createDocumentFragment();
    window.PLAYERS.forEach(p0 => {
      const p = merge(p0, loadOverride(p0.id));
      const a = document.createElement('a');
      a.className = 'card card-game';
      a.href = `player.html?id=${encodeURIComponent(p.id)}`;
      a.setAttribute('role','listitem');
      const own = session && session.id === p.id;
      if (own) a.setAttribute('data-owner','true');

      const pvPct  = normPct(p.pv,  p.pv_max, 100);
      const sanPct = normPct(p.san, p.san_max, 100);
      const attrs = p.atributos || {};
      const imgSrc = p.img || p.imagem || 'img/default.jpg';

      function mkAttr(label, val){ const n = Number(val); const display = Number.isFinite(n) ? (n>0?`+${n}`:`${n}`) : 'N/A';
        return `<div class="attr"><span class="k">${label}</span><span class="v">${display}</span></div>`; }

      const forca = attrs.for ?? attrs.str;
      const des   = attrs.des ?? attrs.dex ?? attrs.agi;
      const res   = attrs.res ?? attrs.const ?? attrs.con;
      const intel = attrs.int;
      const sab   = attrs.sab ?? attrs.wis;
      const car   = attrs.car ?? attrs.cha;

      const attrsHtml = `
        <div class="attr-row">
          ${mkAttr('Força:', forca)}
          ${mkAttr('Destreza:', des)}
          ${mkAttr('Constituição:', res)}
        </div>
        <div class="attr-row">
          ${mkAttr('Inteligência:', intel)}
          ${mkAttr('Sabedoria:', sab)}
          ${mkAttr('Carisma:', car)}
        </div>`;

      a.innerHTML = `
        <div class="top-img"><img src="${imgSrc}" alt="Imagem do personagem: ${p.nome || 'personagem'}" loading="lazy" decoding="async"></div>
        <div class="body">
          <div class="name">${p.nome || 'Sem nome'}</div>
          <div class="meta">
            <span class="pill">Ocupação: ${p.ocupacao || 'N/A'}</span>
            <span class="pill">Curso: ${p.curso || 'N/A'}</span>
          </div>
          <div class="bars">
            <div class="bar pv" title="Pontos de Vida"><div class="fill" style="width:${pvPct}%"></div></div>
            <div class="labels"><span>Saúde Física</span><span>${pvPct}%</span></div>
            <div class="bar san" title="Sanidade"><div class="fill" style="width:${sanPct}%"></div></div>
            <div class="labels"><span>Sanidade</span><span>${sanPct}%</span></div>
          </div>
          <div class="attrs">${attrsHtml}</div>
        </div>`;

      const img = a.querySelector('img');
      if (img) img.addEventListener('error', () => { if (!img.src.includes('default.jpg')) img.src = 'img/default.jpg'; }, { once:true });

      if (own) {
        const badge = document.createElement('div');
        badge.style.position='absolute'; badge.style.top='8px'; badge.style.right='8px';
        badge.className='pill'; badge.textContent='Seu personagem';
        a.style.position='relative'; a.appendChild(badge);
      }

      const li = document.createElement('div');
      li.appendChild(a);
      document.createDocumentFragment().appendChild(li);
      // append directly
      grid.appendChild(a);
    });
  });
})();
