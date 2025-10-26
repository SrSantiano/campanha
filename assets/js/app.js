// Build square eldritch cards on the index and handle small conveniences
(function(){
  const cardsEl = document.getElementById('cards');
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  if (cardsEl && window.PLAYERS) {
    const makeCard = (p) => {
      const a = document.createElement('a');
      a.className = 'card';
      a.href = `player.html?id=${encodeURIComponent(p.id)}`;
      a.innerHTML = `
        <div class="card-inner">
          <div class="avatar">${(p.nome[0]||'?').toUpperCase()}</div>
          <div class="title">${p.nome}</div>
          <div class="muted">${[p.arquetipo, p.time].filter(Boolean).join(' • ')}</div>
          <div class="badges">
            <span class="badge">PV ${p.pv ?? '-'}</span>
            <span class="badge">San ${p.san ?? '-'}</span>
            <span class="badge">Nível ${p.nivel ?? 1}</span>
          </div>
        </div>
      `;
      return a;
    };

    window.PLAYERS.forEach(p => cardsEl.appendChild(makeCard(p)));
  }
})();