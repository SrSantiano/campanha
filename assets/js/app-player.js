// Player page: fetch from API, allow owner to edit and save to DB
(function(){
  function qs(name){ try { return new URLSearchParams(window.location.search).get(name); } catch { return null; } }
  function fetchJSON(url, opts){ return fetch(url, Object.assign({ credentials:'include' }, opts||{})).then(async r=>{ const j=await r.json().catch(()=>({})); return j; }); }
  function el(id){ return document.getElementById(id); }
  function addStat(container, label, value){ const d=document.createElement('div'); d.className='stat-card'; d.innerHTML='<div class="label">'+label+'</div><div class="value">'+value+'</div>'; container.appendChild(d); }

  async function ensureSession(){ const me = await fetchJSON('api/me.php'); if (!me.ok){ window.location.href = 'login.html'; return null; } return me; }

  function render(p){
    document.title = 'Ficha — ' + (p.nome || 'Sem nome');
    (function(){ const y = el('playerName'); if (y) y.textContent = p.nome || 'Sem nome'; })();
    const img = el('playerImage'); if (img) img.src = p.img_url || 'img/default.jpg';
    const subt = []; if (p.ocupacao) subt.push(p.ocupacao); if (p.curso) subt.push(p.curso); if (p.idade) subt.push(p.idade+' anos');
    const subEl = el('playerSubtitle'); if (subEl) subEl.textContent = subt.join(' • ') || '';

    const topStats = el('topStats'); if (topStats){ topStats.innerHTML=''; addStat(topStats,'Saúde Física',(p.pv||0)+'/'+(p.pv_max||100)); addStat(topStats,'Sanidade',(p.san||0)+'/'+(p.san_max||100)); addStat(topStats,'Nível',p.nivel||1); }

    const attrs = (()=>{ try { return p.atributos_json ? JSON.parse(p.atributos_json) : {}; } catch { return {}; } })();
    const attrList = el('attrList'); if (attrList){ attrList.innerHTML=''; const labels={for:'Força',agi:'Destreza',con:'Constituição',res:'Constituição',int:'Inteligência',sab:'Sabedoria',car:'Carisma'}; ['for','agi','con','int','sab','car'].forEach(k=>{ if (k in attrs){ const li=document.createElement('li'); li.innerHTML='<span>'+labels[k]+'</span><strong>'+((attrs[k]>0?'+':'')+(attrs[k]||0))+'</strong>'; attrList.appendChild(li);} }); }

    const skills = el('skills'); if (skills){
      skills.innerHTML='';
      let arr = []; try { arr = p.pericias_json ? JSON.parse(p.pericias_json) : []; } catch {}
      (arr||[]).forEach(s=>{ const span=document.createElement('span'); span.className='chip'; span.textContent=s; skills.appendChild(span); });
    }
    const invList = el('invList'); if (invList){
      invList.innerHTML='';
      let arr = []; try { arr = p.inventario_json ? JSON.parse(p.inventario_json) : []; } catch {}
      (arr||[]).forEach(it=>{ const li=document.createElement('li'); li.innerHTML='<span>'+(it?.nome||'')+'</span><span class="muted">'+(it?.qtd??1)+'</span>'; invList.appendChild(li); });
    }
    const notes = el('notes'); if (notes){ notes.textContent = p.notas || ''; }
  }

  function buildEditor(p){
    const bar = document.querySelector('.sheet-header .bar');
    const editBtn = document.createElement('button'); editBtn.className='pill'; editBtn.type='button'; editBtn.textContent='Editar ficha';
    if (bar) bar.appendChild(editBtn);

    const panel = document.createElement('section'); panel.className='section'; panel.style.display='none';
    const attrs = (()=>{ try { return p.atributos_json ? JSON.parse(p.atributos_json) : {}; } catch { return {}; } })();
    const pericias = (()=>{ try { return p.pericias_json ? JSON.parse(p.pericias_json) : []; } catch { return []; } })();
    const inventario = (()=>{ try { return p.inventario_json ? JSON.parse(p.inventario_json) : []; } catch { return []; } })();
    panel.innerHTML = `
      <h2>Editar Ficha</h2>
      <div class="list" style="padding:1rem;">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;">
          <label>PV <input id="e_pv" type="number" value="${p.pv ?? 0}"></label>
          <label>PV Máx <input id="e_pvmax" type="number" value="${p.pv_max ?? 100}"></label>
          <label>Sanidade <input id="e_san" type="number" value="${p.san ?? 0}"></label>
          <label>San Máx <input id="e_sanmax" type="number" value="${p.san_max ?? 100}"></label>
          <label>Nível <input id="e_lvl" type="number" value="${p.nivel ?? 1}"></label>
        </div>
        <hr style="margin:1rem 0;border:none;border-top:1px solid var(--border)">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;">
          <label>Ocupação <input id="e_oc" type="text" value="${p.ocupacao||''}"></label>
          <label>Curso <input id="e_cu" type="text" value="${p.curso||''}"></label>
          <label>Imagem (URL) <input id="e_img" type="text" value="${p.img_url||''}" placeholder="https://..."></label>
        </div>
        <hr style="margin:1rem 0;border:none;border-top:1px solid var(--border)">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;">
          <label>Força <input id="a_for" type="number" value="${attrs.for ?? 0}"></label>
          <label>Destreza <input id="a_agi" type="number" value="${attrs.agi ?? attrs.des ?? 0}"></label>
          <label>Constituição <input id="a_res" type="number" value="${attrs.res ?? attrs.con ?? 0}"></label>
          <label>Inteligência <input id="a_int" type="number" value="${attrs.int ?? 0}"></label>
          <label>Sabedoria <input id="a_sab" type="number" value="${attrs.sab ?? 0}"></label>
          <label>Carisma <input id="a_car" type="number" value="${attrs.car ?? 0}"></label>
        </div>
        <label style="display:block;margin-top:1rem;">Perícias (separadas por vírgula)
          <textarea id="e_per" rows="2" style="width:100%">${(pericias||[]).join(', ')}</textarea>
        </label>
        <label style="display:block;margin-top:1rem;">Inventário (um por linha, nome|qtd)
          <textarea id="e_inv" rows="3" style="width:100%">${(inventario||[]).map(it=>`${it.nome||''}|${it.qtd??1}`).join('\n')}</textarea>
        </label>
        <label style="display:block;margin-top:1rem;">Notas
          <textarea id="e_notas" rows="4" style="width:100%">${p.notas||''}</textarea>
        </label>
        <div style="display:flex;gap:.5rem;margin-top:1rem;">
          <button id="btnSave" class="pill" type="button">Salvar</button>
          <button id="btnCancel" class="pill" type="button">Cancelar</button>
        </div>
        <div id="saveMsg" class="muted" style="margin-top:.5rem"></div>
      </div>`;
    const main = document.querySelector('main'); if (main) main.insertBefore(panel, main.firstChild);
    const toggle = ()=>{ panel.style.display = panel.style.display==='none' ? 'block' : 'none'; };
    editBtn.addEventListener('click', toggle);
    panel.querySelector('#btnCancel').addEventListener('click', toggle);
    panel.querySelector('#btnSave').addEventListener('click', async ()=>{
      const ovr = {
        pv: +panel.querySelector('#e_pv').value,
        pv_max: +panel.querySelector('#e_pvmax').value,
        san: +panel.querySelector('#e_san').value,
        san_max: +panel.querySelector('#e_sanmax').value,
        nivel: +panel.querySelector('#e_lvl').value,
        ocupacao: panel.querySelector('#e_oc').value,
        curso: panel.querySelector('#e_cu').value,
        img_url: panel.querySelector('#e_img').value,
        atributos: {
          for: +panel.querySelector('#a_for').value,
          agi: +panel.querySelector('#a_agi').value,
          res: +panel.querySelector('#a_res').value,
          int: +panel.querySelector('#a_int').value,
          sab: +panel.querySelector('#a_sab').value,
          car: +panel.querySelector('#a_car').value,
        },
        pericias: (panel.querySelector('#e_per').value||'').split(',').map(s=>s.trim()).filter(Boolean),
        inventario: (panel.querySelector('#e_inv').value||'').split('\n').map(l=>{ const [n,q] = l.split('|'); return { nome:(n||'').trim(), qtd: (q?+q:1) }; }).filter(it=>it.nome),
        notas: panel.querySelector('#e_notas').value
      };
      const res = await fetchJSON('api/player_update.php', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(ovr) });
      const msg = panel.querySelector('#saveMsg');
      if (!res || !res.ok){ if (msg) msg.textContent = 'Falha ao salvar'; return; }
      if (msg) msg.textContent = 'Salvo!';
      setTimeout(()=>window.location.reload(), 600);
    });
  }

  async function main(){
    const me = await ensureSession(); if (!me) return;
    const id = qs('id'); if (!id){ window.location.href='index.html'; return; }
    const data = await fetchJSON('api/player_get.php?id='+encodeURIComponent(id));
    if (!data.ok){ document.body.innerHTML = '<main class="container"><h1>Player não encontrado</h1></main>'; return; }
    render(data.player);

    // Header actions
    const bar = document.querySelector('.sheet-header .bar');
    if (bar) {
      // Status de login
      const tag = document.createElement('span');
      tag.className = 'pill';
      tag.textContent = 'Logado: ' + (me.username || me.player_id || '');
      bar.appendChild(tag);

      // Botão sair
      const out = document.createElement('button');
      out.className='pill'; out.type='button'; out.textContent='Sair';
      out.onclick=async()=>{ await fetchJSON('api/logout.php'); window.location.href='login.html'; };
      bar.appendChild(out);

      // Atalho para a própria ficha, se estiver vendo outro personagem
      if (me.player_id && me.player_id !== id) {
        const go = document.createElement('a');
        go.href = 'player.html?id=' + encodeURIComponent(me.player_id);
        go.className='pill'; go.textContent='Ir para minha ficha';
        bar.appendChild(go);
      }
    }

    // Dono pode editar (fallback ao comparar no cliente se o backend não sinalizar)
    const isOwner = !!(data.isOwner || (me && me.player_id === id));
    if (isOwner) buildEditor(data.player);
  }

  document.addEventListener('DOMContentLoaded', main);
})();
