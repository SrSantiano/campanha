// Player page: merge overrides early and add edit UI for owner
(function(){
  const STORAGE_KEY = 'PLAYER_OVERRIDES:';

  function qs(name){
    try { return new URLSearchParams(window.location.search).get(name); }
    catch { return null; }
  }

  function loadOverride(id){
    try {
      const raw = localStorage.getItem(STORAGE_KEY + id);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function merge(base, override){
    if (!override) return base;
    const out = JSON.parse(JSON.stringify(base || {}));
    for (const key in override){
      if (override[key] && typeof override[key] === 'object' && !Array.isArray(override[key])){
        out[key] = merge(out[key], override[key]);
      } else {
        out[key] = override[key];
      }
    }
    return out;
  }

  // Merge override into PLAYERS before the inline renderer runs
  (function prime(){
    const id = qs('id');
    if (!id || !Array.isArray(window.PLAYERS)) return;
    const idx = window.PLAYERS.findIndex(p => p && p.id === id);
    if (idx >= 0){
      window.PLAYERS[idx] = merge(window.PLAYERS[idx], loadOverride(id));
    }
  })();

  function toNumber(value){
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (window.AUTH && window.AUTH.requireAuth){
      if (!window.AUTH.requireAuth('login.html')) return;
    }

    const session = window.AUTH && window.AUTH.current && window.AUTH.current();
    const id = qs('id');
    const list = Array.isArray(window.PLAYERS) ? window.PLAYERS : [];
    const player = list.find(entry => entry && entry.id === id);
    const isOwner = !!(session && player && session.id === player.id);

    // Add logout button in header bar
    const bar = document.querySelector('.sheet-header .bar');
    if (bar){
      const btnOut = document.createElement('button');
      btnOut.className = 'pill';
      btnOut.textContent = 'Sair';
      btnOut.type = 'button';
      btnOut.addEventListener('click', () => {
        window.AUTH.logout();
        window.location.href = 'login.html';
      });
      bar.appendChild(btnOut);
    }

    if (!isOwner) return; // only owner can edit

    const editBtn = document.createElement('button');
    editBtn.className = 'pill';
    editBtn.type = 'button';
    editBtn.textContent = 'Editar ficha';
    if (bar) bar.appendChild(editBtn);

    const panel = document.createElement('section');
    panel.className = 'section';
    panel.innerHTML = `
      <h2>Editar Ficha</h2>
      <div class="list" style="padding:1rem;">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;">
          <label>PV <input id="e_pv" type="number" value="${player.pv ?? 0}"></label>
          <label>PV Máx <input id="e_pvmax" type="number" value="${player.pv_max ?? 100}"></label>
          <label>Sanidade <input id="e_san" type="number" value="${player.san ?? 0}"></label>
          <label>San Máx <input id="e_sanmax" type="number" value="${player.san_max ?? 100}"></label>
          <label>Nível <input id="e_lvl" type="number" value="${player.nivel ?? 1}"></label>
        </div>
        <hr style="margin:1rem 0;border:none;border-top:1px solid var(--border)">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;">
          <label>Força <input id="a_for" type="number" value="${player.atributos?.for ?? 0}"></label>
          <label>Destreza <input id="a_des" type="number" value="${player.atributos?.agi ?? player.atributos?.des ?? 0}"></label>
          <label>Constituição <input id="a_res" type="number" value="${player.atributos?.res ?? player.atributos?.con ?? 0}"></label>
          <label>Inteligência <input id="a_int" type="number" value="${player.atributos?.int ?? 0}"></label>
          <label>Sabedoria <input id="a_sab" type="number" value="${player.atributos?.sab ?? 0}"></label>
          <label>Carisma <input id="a_car" type="number" value="${player.atributos?.car ?? 0}"></label>
        </div>
        <label style="display:block;margin-top:1rem;">Perícias (separadas por vírgula)
          <textarea id="e_per" rows="2" style="width:100%">${(player.pericias || []).join(', ')}</textarea>
        </label>
        <label style="display:block;margin-top:1rem;">Inventário (um por linha, nome|qtd)
          <textarea id="e_inv" rows="3" style="width:100%">${(player.inventario || []).map(it => `${it.nome}|${it.qtd ?? 1}`).join('\n')}</textarea>
        </label>
        <label style="display:block;margin-top:1rem;">Notas
          <textarea id="e_notas" rows="4" style="width:100%">${player.notas || ''}</textarea>
        </label>
        <div style="display:flex;gap:.5rem;margin-top:1rem;">
          <button id="btnSave" class="pill" type="button">Salvar</button>
          <button id="btnCancel" class="pill" type="button">Cancelar</button>
        </div>
      </div>`;

    panel.style.display = 'none';
    const main = document.querySelector('main');
    if (main) main.insertBefore(panel, main.firstChild);

    editBtn.addEventListener('click', () => {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });
    panel.querySelector('#btnCancel').addEventListener('click', () => { panel.style.display = 'none'; });
    panel.querySelector('#btnSave').addEventListener('click', () => {
      const override = {
        pv: toNumber(panel.querySelector('#e_pv').value),
        pv_max: toNumber(panel.querySelector('#e_pvmax').value),
        san: toNumber(panel.querySelector('#e_san').value),
        san_max: toNumber(panel.querySelector('#e_sanmax').value),
        nivel: toNumber(panel.querySelector('#e_lvl').value),
        atributos: {
          for: toNumber(panel.querySelector('#a_for').value),
          des: undefined, // normalized as agi
          agi: toNumber(panel.querySelector('#a_des').value),
          res: toNumber(panel.querySelector('#a_res').value),
          int: toNumber(panel.querySelector('#a_int').value),
          sab: toNumber(panel.querySelector('#a_sab').value),
          car: toNumber(panel.querySelector('#a_car').value),
        },
        pericias: (panel.querySelector('#e_per').value || '').split(',').map(s => s.trim()).filter(Boolean),
        inventario: (panel.querySelector('#e_inv').value || '').split('\n').map(line => {
          const [nome, qtd] = line.split('|');
          return { nome: (nome || '').trim(), qtd: toNumber(qtd) || 1 };
        }).filter(item => item.nome),
        notas: panel.querySelector('#e_notas').value || ''
      };

      try {
        localStorage.setItem(STORAGE_KEY + id, JSON.stringify(override));
      } catch {}

      window.location.reload();
    });
  });
})();
