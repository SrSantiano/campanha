(function(){
  const $ = (id) => document.getElementById(id);
  const fetchJSON = (url, opts) =>
    fetch(url, Object.assign({ credentials: 'include' }, opts || {})).then(r => r.json());

  const state = {
    me: null,
    players: [],
    filtered: [],
    selectedId: null,
    player: null,
    inventory: [],
    pericias: []
  };

  async function ensureMaster(){
    try {
      const me = await fetchJSON('api/me.php');
      if (!me || !me.ok){ window.location.href = 'login.html'; return null; }
      if (!me.is_master){ window.location.href = 'index.html'; return null; }
      state.me = me;
      return me;
    } catch (err) {
      console.error(err);
      window.location.href = 'login.html';
      return null;
    }
  }

  function normalizeList(term){
    const value = term.trim().toLowerCase();
    if (!value){
      state.filtered = state.players.slice();
      return;
    }
    state.filtered = state.players.filter(p => {
      const name = (p.nome || '').toLowerCase();
      const id = (p.id || '').toLowerCase();
      const curso = (p.curso || '').toLowerCase();
      return name.includes(value) || id.includes(value) || curso.includes(value);
    });
  }

  function renderList(){
    const list = $('masterList');
    if (!list) return;
    list.innerHTML = '';
    const frag = document.createDocumentFragment();

    state.filtered.forEach(player => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'master-item' + (state.selectedId === player.id ? ' active' : '');
      item.dataset.id = player.id;

      const avatar = document.createElement('div');
      avatar.className = 'master-item__avatar';
      const img = document.createElement('img');
      img.src = player.img_url || player.img || 'img/default.jpg';
      img.alt = `Retrato de ${player.nome || player.id}`;
      avatar.appendChild(img);

      const meta = document.createElement('div');
      meta.className = 'master-item__meta';
      const name = document.createElement('span');
      name.className = 'master-item__name';
      name.textContent = player.nome || player.id;
      const sub = document.createElement('span');
      sub.className = 'master-item__sub';
      const parts = [];
      if (player.ocupacao) parts.push(player.ocupacao);
      if (player.curso) parts.push(player.curso);
      sub.textContent = parts.join(' / ') || 'Sem dados';
      meta.appendChild(name);
      meta.appendChild(sub);

      const pv = document.createElement('span');
      pv.className = 'master-item__pv';
      pv.textContent = `${player.pv || 0}/${player.pv_max || 0}`;

      item.appendChild(avatar);
      item.appendChild(meta);
      item.appendChild(pv);

      item.addEventListener('click', () => selectPlayer(player.id));
      frag.appendChild(item);
    });

    list.appendChild(frag);
  }

  function readInventoryFrom(player){
    try { return player.inventario_json ? JSON.parse(player.inventario_json) : []; }
    catch { return []; }
  }

  function readPericiasFrom(player){
    try {
      if (!player.pericias_json) return [];
      const parsed = JSON.parse(player.pericias_json);
      if (Array.isArray(parsed)) {
        return parsed.filter(item => typeof item === 'string' && item.trim() !== '');
      }
      if (parsed && typeof parsed === 'object') {
        return Object.values(parsed).filter(item => typeof item === 'string' && item.trim() !== '');
      }
    } catch (err) {
      console.warn('pericias parse', err);
    }
    return [];
  }

  function pickAttrValue(attrs, keys){
    if (!attrs || typeof attrs !== 'object') return '';
    for (const key of keys){
      if (!Object.prototype.hasOwnProperty.call(attrs, key)) continue;
      const raw = attrs[key];
      if (raw === null || raw === undefined) return '';
      const num = Number(raw);
      return Number.isNaN(num) ? String(raw) : String(num);
    }
    return '';
  }

  function renderInventory(){
    const box = $('masterInvList');
    if (!box) return;
    box.innerHTML = '';

    if (!state.inventory.length){
      const empty = document.createElement('div');
      empty.className = 'muted';
      empty.textContent = 'Sem itens cadastrados.';
      box.appendChild(empty);
      return;
    }

    state.inventory.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'master-inv-row';

      const name = document.createElement('input');
      name.type = 'text';
      name.value = item?.nome || '';
      name.placeholder = 'Item';
      name.addEventListener('input', e => {
        state.inventory[idx].nome = e.target.value;
      });

      const qtd = document.createElement('input');
      qtd.type = 'number';
      qtd.min = '0';
      qtd.value = Number.isFinite(Number(item?.qtd)) ? item.qtd : 1;
      qtd.addEventListener('input', e => {
        const val = Number(e.target.value);
        state.inventory[idx].qtd = Number.isFinite(val) ? val : 0;
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = '\u00D7';
      del.addEventListener('click', () => {
        state.inventory.splice(idx, 1);
        renderInventory();
      });

      row.appendChild(name);
      row.appendChild(qtd);
      row.appendChild(del);
      box.appendChild(row);
    });
  }

  function fillForm(){
    const p = state.player;
    if (!p) return;
    $('masterPlaceholder').hidden = true;
    const form = $('masterForm');
    if (form) form.hidden = false;

    $('masterImg').src = p.img_url || p.img || 'img/default.jpg';
    $('masterName').textContent = p.nome || 'Sem nome';
    $('masterIdBadge').textContent = p.id || '-';
    const subtitle = [];
    if (p.ocupacao) subtitle.push(p.ocupacao);
    if (p.curso) subtitle.push(p.curso);
    if (p.idade) subtitle.push(`${p.idade} anos`);
    $('masterSubtitle').textContent = subtitle.join(' • ') || 'Sem informacoes';

    $('fieldOcupacao').value = p.ocupacao || '';
    $('fieldCurso').value = p.curso || '';
    $('fieldNivel').value = p.nivel || 1;
    $('fieldImg').value = p.img_url || '';
    $('fieldPv').value = p.pv || 0;
    $('fieldPvMax').value = p.pv_max || 0;
    $('fieldSan').value = p.san || 0;
    $('fieldSanMax').value = p.san_max || 0;
    $('fieldNotas').value = p.notas || '';

    const attrs = (() => {
      try { return p.atributos_json ? JSON.parse(p.atributos_json) : {}; }
      catch { return {}; }
    })();
    $('attrFor').value = pickAttrValue(attrs, ['for','str','forca','força','FOR','STR']);
    $('attrCon').value = pickAttrValue(attrs, ['res','const','con','constituicao','constituição','CON','RES']);
    $('attrDes').value = pickAttrValue(attrs, ['des','dex','agi','destreza','AGI','DES','DEX']);
    $('attrInt').value = pickAttrValue(attrs, ['int','inteligencia','inteligência','INT']);
    $('attrSab').value = pickAttrValue(attrs, ['sab','wis','sabedoria','SAB','WIS']);
    $('attrCar').value = pickAttrValue(attrs, ['car','cha','carisma','CAR','CHA']);

    state.inventory = readInventoryFrom(p);
    state.pericias = readPericiasFrom(p);
    $('fieldPericias').value = state.pericias.join('\n');
    renderInventory();
  }

  async function selectPlayer(id){
    if (!id || state.selectedId === id) return;
    if (String(id).toLowerCase() === 'mestre') return;
    state.selectedId = id;
    renderList();
    await loadPlayer(id);
  }

  async function loadPlayer(id){
    const statusBox = $('masterStatus');
    if (statusBox) statusBox.textContent = 'Carregando personagem...';
    try {
      const res = await fetchJSON(`api/player_get.php?id=${encodeURIComponent(id)}`);
      if (!res || !res.ok){ throw new Error(res?.error || 'Falha ao carregar'); }
      state.player = res.player;
      fillForm();
      if (statusBox) statusBox.textContent = 'Pronto.';
    } catch (err) {
      console.error(err);
      if (statusBox) statusBox.textContent = `Erro: ${err.message}`;
    }
  }

  function collectPayload(){
    const player = state.player;
    if (!player) throw new Error('Nenhum personagem selecionado');

    const periciasRaw = $('fieldPericias').value.split(/\r?\n/).map(v => v.trim()).filter(Boolean);

    return {
      id: player.id,
      nome: player.nome || null,
      ocupacao: $('fieldOcupacao').value || null,
      curso: $('fieldCurso').value || null,
      nivel: Number($('fieldNivel').value) || 1,
      img_url: $('fieldImg').value || null,
      pv: Number($('fieldPv').value) || 0,
      pv_max: Number($('fieldPvMax').value) || 0,
      san: Number($('fieldSan').value) || 0,
      san_max: Number($('fieldSanMax').value) || 0,
      atributos: {
        for: Number($('attrFor').value) || 0,
        res: Number($('attrCon').value) || 0,
        des: Number($('attrDes').value) || 0,
        int: Number($('attrInt').value) || 0,
        sab: Number($('attrSab').value) || 0,
        car: Number($('attrCar').value) || 0
      },
      inventario: state.inventory.map(item => ({
        nome: item?.nome ? String(item.nome) : '',
        qtd: Number.isFinite(Number(item?.qtd)) ? Number(item.qtd) : 0
      })).filter(item => item.nome !== ''),
      pericias: periciasRaw,
      notas: $('fieldNotas').value || ''
    };
  }

  async function onSubmit(evt){
    evt.preventDefault();
    const statusBox = $('masterStatus');
    try {
      const payload = collectPayload();
      statusBox.textContent = 'Salvando...';
      const res = await fetchJSON('api/master_player_update.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res || !res.ok){ throw new Error(res?.error || 'Falha ao salvar'); }
      statusBox.textContent = 'Alteracoes salvas.';
      await refreshPlayersList();
      await loadPlayer(payload.id);
    } catch (err) {
      console.error(err);
      if (statusBox) statusBox.textContent = `Erro: ${err.message}`;
    }
  }

  async function refreshPlayersList(){
    try {
      const res = await fetchJSON('api/players.php');
      if (!res || !res.ok) throw new Error(res?.error || 'Falha ao carregar');
      const rawPlayers = Array.isArray(res.players) ? res.players : [];
      state.players = rawPlayers.filter(p => String(p.id || '').toLowerCase() !== 'mestre');
      normalizeList($('masterSearch').value || '');
      renderList();
      if (state.selectedId && !state.players.some(p => p.id === state.selectedId)) {
        state.selectedId = null;
        $('masterForm').hidden = true;
        $('masterPlaceholder').hidden = false;
      }
    } catch (err) {
      console.error(err);
      const statusBox = $('masterStatus');
      if (statusBox) statusBox.textContent = `Erro ao atualizar lista: ${err.message}`;
    }
  }

  function bindEvents(){
    const logout = $('masterLogout');
    if (logout){
      logout.addEventListener('click', async () => {
        await fetchJSON('api/logout.php');
        window.location.href = 'login.html';
      });
    }

    const search = $('masterSearch');
    if (search){
      search.addEventListener('input', () => {
        normalizeList(search.value || '');
        renderList();
      });
    }

    const addInv = $('btnInvAdd');
    if (addInv){
      addInv.addEventListener('click', () => {
        state.inventory.push({ nome: '', qtd: 1 });
        renderInventory();
      });
    }

    const refresh = $('btnRefresh');
    if (refresh){
      refresh.addEventListener('click', async () => {
        const id = state.selectedId;
        await refreshPlayersList();
        if (id) await loadPlayer(id);
      });
    }

    const form = $('masterForm');
    if (form) form.addEventListener('submit', onSubmit);
  }

  async function init(){
    const me = await ensureMaster();
    if (!me) return;
    const userTag = $('masterUser');
    if (userTag) userTag.textContent = `Logado: ${me.username}`;

    bindEvents();
    await refreshPlayersList();
  }

  document.addEventListener('DOMContentLoaded', init);
})(); 
