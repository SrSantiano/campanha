(function(){
  const qs = (key) => {
    try { return new URLSearchParams(location.search).get(key); }
    catch { return null; }
  };
  const $ = (id) => document.getElementById(id);
  const fetchJSON = (url, opts) => fetch(url, Object.assign({ credentials: 'include' }, opts || {})).then(r => r.json());

  let me = null;
  let player = null;
  let inventory = [];
  let pericias = [];
  let editable = false;

  function autosize(textarea){
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight + 2}px`;
  }

  function renderBasics(){
    document.title = `Ficha - ${player.nome || 'Sem nome'}`;
    $('playerName').textContent = player.nome || 'Sem nome';

    const subtitleParts = [];
    if (player.ocupacao) subtitleParts.push(player.ocupacao);
    if (player.curso) subtitleParts.push(player.curso);
    if (player.idade) subtitleParts.push(`${player.idade} anos`);
    $('playerSubtitle').textContent = subtitleParts.join(' \u2022 ');

    const img = $('playerImage');
    if (img) img.src = player.img_url || player.img || 'img/default.jpg';

    $('statPv').textContent = `${player.pv || 0}/${player.pv_max || 100}`;
    $('statSan').textContent = `${player.san || 0}/${player.san_max || 100}`;
    $('statNivel').textContent = player.nivel || 1;

    $('userTag').textContent = me && me.username ? `Logado: ${me.username}` : '';

    const btnSave = $('btnSave');
    if (btnSave) btnSave.hidden = !editable;

    const invAdd = $('invAdd');
    if (invAdd) invAdd.style.display = editable ? 'grid' : 'none';
  }

  function parseJsonValue(raw, fallback){
    if (!raw) return fallback;
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'object') return raw;
    if (typeof raw === 'string'){
      try { return JSON.parse(raw); }
      catch { return fallback; }
    }
    return fallback;
  }

  function readInventoryFromPlayer(){
    const raw = parseJsonValue(player.inventario ?? player.inventario_json, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter(item => item && typeof item === 'object');
  }

  function readPericiasFromPlayer(){
    const source = player.pericias ?? player.pericias_json;
    const fromJson = parseJsonValue(source, []);
    if (Array.isArray(fromJson)) {
      return fromJson.filter(item => typeof item === 'string' && item.trim() !== '');
    }
    if (fromJson && typeof fromJson === 'object') {
      return Object.values(fromJson).filter(item => typeof item === 'string' && item.trim() !== '');
    }
    return [];
  }

  function renderInventory(){
    const box = $('invList');
    if (!box) return;
    box.innerHTML = '';

    inventory.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'player-inv-row';

      const name = document.createElement('input');
      name.value = item?.nome || '';
      name.placeholder = 'Item';
      name.disabled = !editable;

      const qtd = document.createElement('input');
      qtd.type = 'number';
      qtd.value = item?.qtd ?? 1;
      qtd.placeholder = 'Qtd';
      qtd.disabled = !editable;

      const del = document.createElement('button');
      del.className = 'del';
      del.type = 'button';
      del.textContent = '\u00D7';
      del.disabled = !editable;

      if (editable){
        name.addEventListener('input', e => { inventory[idx].nome = e.target.value; });
        qtd.addEventListener('input', e => { inventory[idx].qtd = Number(e.target.value) || 1; });
        del.addEventListener('click', () => { inventory.splice(idx, 1); renderInventory(); });
      }

      row.appendChild(name);
      row.appendChild(qtd);
      row.appendChild(del);
      box.appendChild(row);
    });
  }

  function renderPericias(){
    const box = $('skillList');
    if (!box) return;
    box.innerHTML = '';

    if (!pericias.length){
      const empty = document.createElement('span');
      empty.className = 'skill-chip skill-chip--empty';
      empty.textContent = 'Sem pericias cadastradas.';
      box.appendChild(empty);
      return;
    }

    pericias.forEach(skill => {
      const name = typeof skill === 'string' ? skill.trim() : '';
      if (!name) return;
      const chip = document.createElement('span');
      chip.className = 'skill-chip';
      chip.textContent = name;
      box.appendChild(chip);
    });
  }

  function wireEvents(){
    const notes = $('notes');
    if (notes){
      notes.value = player.notas || '';
      notes.readOnly = !editable;
      autosize(notes);
      notes.addEventListener('input', () => autosize(notes));
    }

    const addBtn = $('btnAdd');
    if (addBtn){
      addBtn.addEventListener('click', () => {
        if (!editable) return;
        const nameInput = $('addName');
        const qtdInput = $('addQtd');
        const nameVal = (nameInput?.value || '').trim();
        const qtdVal = Number(qtdInput?.value) || 1;
        if (!nameVal) return;
        inventory.push({ nome: nameVal, qtd: qtdVal });
        if (nameInput) nameInput.value = '';
        if (qtdInput) qtdInput.value = '';
        renderInventory();
      });
    }

    const logoutBtn = $('btnLogout');
    if (logoutBtn){
      logoutBtn.onclick = async () => {
        await fetchJSON('api/logout.php');
        location.href = 'login.html';
      };
    }

    const saveBtn = $('btnSave');
    if (saveBtn) saveBtn.onclick = onSave;
  }

  async function onSave(){
    const msg = $('saveMsg');
    if (msg) msg.textContent = '';

    const payload = {
      pv: player.pv || 0,
      pv_max: player.pv_max || 100,
      san: player.san || 0,
      san_max: player.san_max || 100,
      nivel: player.nivel || 1,
      ocupacao: player.ocupacao || null,
      curso: player.curso || null,
      img_url: player.img_url || null,
      atributos: (() => {
        try { return player.atributos_json ? JSON.parse(player.atributos_json) : {}; }
        catch { return {}; }
      })(),
      pericias,
      inventario: inventory,
      notas: $('notes') ? $('notes').value : (player.notas || '')
    };

    try {
      const res = await fetchJSON('api/player_update.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res || !res.ok) throw new Error(res && res.error || 'Falha ao salvar');
      if (msg) msg.textContent = 'Salvo!';
    } catch (err) {
      if (msg) msg.textContent = `Erro: ${err.message}`;
    }
  }

  async function main(){
    me = await fetchJSON('api/me.php');
    if (!me || !me.ok){ location.href = 'login.html'; return; }

    const idParam = qs('id');
    if (!idParam){ location.href = 'index.html'; return; }

    const id = String(idParam).trim();
    const data = await fetchJSON(`api/player_get.php?id=${encodeURIComponent(id)}`);
    if (!data || !data.ok){
      document.body.innerHTML = '<main class="player-shell"><h1>Personagem nao encontrado</h1></main>';
      return;
    }

    player = data.player;
    editable = Boolean(data.isOwner || (me && String(me.player_id || '').trim().toLowerCase() === id.toLowerCase()));

    inventory = readInventoryFromPlayer();
    pericias = readPericiasFromPlayer();
    renderBasics();
    renderInventory();
    renderPericias();
    wireEvents();
  }

  document.addEventListener('DOMContentLoaded', main);
})();
