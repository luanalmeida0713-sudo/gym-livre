(function (root) {
  'use strict';
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let previousPage = 'library';
  let selectedMuscle = '';
  let currentView = 'front';
  const muscleOrder = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen', 'Pernas', 'Glúteos', 'Panturrilhas', 'Braços'];
  const hotspots = {
    front: [
      ['Peito',120,112,27,17], ['Ombros',83,88,17,17], ['Ombros',157,88,17,17],
      ['Bíceps',70,143,12,22], ['Bíceps',170,143,12,22], ['Abdômen',120,165,21,27],
      ['Pernas',103,247,15,39], ['Pernas',137,247,15,39], ['Panturrilhas',103,333,12,22], ['Panturrilhas',137,333,12,22]
    ],
    back: [
      ['Costas',120,130,31,38], ['Ombros',83,88,17,17], ['Ombros',157,88,17,17],
      ['Tríceps',70,143,12,22], ['Tríceps',170,143,12,22], ['Glúteos',120,211,27,18],
      ['Pernas',103,258,15,34], ['Pernas',137,258,15,34], ['Panturrilhas',103,333,12,22], ['Panturrilhas',137,333,12,22]
    ]
  };
  function catalog() { return root.GYM_CATALOG || []; }
  function selectMuscle(muscle) {
    selectedMuscle = muscle;
    document.getElementById('library-selected-title').textContent = muscle || 'Todos os exercícios';
    document.getElementById('library-selection').classList.toggle('hidden', !muscle && !normalize(document.getElementById('library-search').value));
    renderMuscleControls();
    filter();
  }
  function renderMuscleControls() {
    const buttons = document.getElementById('library-muscle-buttons');
    buttons.replaceChildren();
    const available = muscleOrder.filter(m => catalog().some(x => x.muscle === m));
    available.forEach(muscle => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'muscle-chip' + (selectedMuscle === muscle ? ' on' : '');
      button.textContent = muscle;
      button.setAttribute('aria-pressed', String(selectedMuscle === muscle));
      button.onclick = () => selectMuscle(selectedMuscle === muscle ? '' : muscle);
      buttons.append(button);
    });
  }
  function renderBody() {
    const svg = document.getElementById('body-hotspots');
    svg.replaceChildren();
    hotspots[currentView].forEach(([muscle,cx,cy,rx,ry]) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      el.setAttribute('cx', cx); el.setAttribute('cy', cy); el.setAttribute('rx', rx); el.setAttribute('ry', ry);
      el.setAttribute('class', 'body-hotspot' + (selectedMuscle === muscle ? ' selected' : ''));
      el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', muscle);
      el.addEventListener('click', () => selectMuscle(muscle));
      el.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectMuscle(muscle); } });
      svg.append(el);
    });
  }
  function setView(view) {
    currentView = view === 'back' ? 'back' : 'front';
    document.querySelectorAll('.body-views button').forEach(button => button.classList.toggle('on', button.dataset.view === currentView));
    renderBody();
  }
  function render() {
    document.getElementById('library-total').textContent = catalog().length;
    renderMuscleControls(); renderBody();
    const list = document.getElementById('library-list');
    if (!selectedMuscle) {
      list.innerHTML = '<div class="library-empty"><strong>Explore os exercícios</strong><p>Selecione um músculo no boneco ou nos nomes acima para ver os exercícios disponíveis.</p></div>';
    } else filter();
  }
  function filter() {
    const search = normalize(document.getElementById('library-search').value);
    const list = document.getElementById('library-list');
    const hasSearch = !!search;
    document.getElementById('library-selection').classList.toggle('hidden', !selectedMuscle && !hasSearch);
    if (!selectedMuscle && hasSearch) document.getElementById('library-selected-title').textContent = 'Resultados da busca';
    const matches = catalog().filter(x => (!selectedMuscle || x.muscle === selectedMuscle) &&
      normalize(x.name + ' ' + x.muscle + ' ' + x.equipment).includes(search));
    document.getElementById('library-count').textContent = matches.length + ' exercício(s)';
    if (!selectedMuscle && !search) {
      list.innerHTML = '<div class="library-empty"><strong>Explore os exercícios</strong><p>Selecione um músculo no boneco ou nos nomes acima para ver os exercícios disponíveis.</p></div>';
      return;
    }
    list.replaceChildren();
    if (!matches.length) {
      const p = document.createElement('p'); p.className = 'library-muted';
      p.textContent = 'Nenhum exercício encontrado. Experimente outro termo.'; list.append(p); return;
    }
    for (const item of matches) {
      const card = document.createElement('button'); card.type = 'button'; card.className = 'library-card';
      const image = document.createElement('img'); image.src = item.image_url; image.alt = ''; image.loading = 'lazy';
      const content = document.createElement('span');
      const name = document.createElement('strong'); name.textContent = item.name;
      const meta = document.createElement('small'); meta.textContent = item.muscle + ' · ' + item.equipment;
      const action = document.createElement('small'); action.textContent = 'Ver execução →';
      content.append(name, meta, action); card.append(image, content);
      card.onclick = () => open(item.id); list.append(card);
    }
  }
  function open(id, from = 'library') {
    const item = catalog().find(x => x.id === id);
    if (!item) return;
    previousPage = from;
    document.getElementById('library-detail-name').textContent = item.name;
    document.getElementById('library-detail-meta').textContent = item.muscle + ' · ' + item.equipment;
    const image = document.getElementById('library-detail-image'); image.src = item.image_url; image.alt = 'Ilustração de ' + item.name;
    document.getElementById('library-detail-instructions').textContent = item.instructions;
    document.getElementById('library-credit-author').textContent = item.author;
    document.getElementById('library-credit-source').href = item.source;
    router.go('library-detail');
  }
  root.GymLibrary = { render, filter, open, setView, clearMuscle: () => selectMuscle(''), back: () => router.go(previousPage) };
})(window);
