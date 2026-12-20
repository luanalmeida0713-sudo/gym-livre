(function (root) {
  'use strict';
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let previousPage = 'library';
  let selectedMuscle = '';
  let currentView = 'front';
  const NS = 'http://www.w3.org/2000/svg';
  const MIRROR = 'translate(360 0) scale(-1 1)';
  // Silhueta (metade esquerda; a direita é espelhada)
  const BODY_HALF = 'M180 90 L168 92 C160 108 140 114 124 122 C106 128 98 144 96 164 C92 200 84 232 76 262 C68 296 56 324 46 350 C42 360 46 372 56 372 C66 372 72 362 74 352 C84 326 96 292 106 258 C114 228 120 198 125 172 C128 200 136 232 140 262 C138 290 132 312 130 332 C128 380 134 420 142 452 C140 490 138 530 141 562 C140 574 144 584 152 586 L172 586 C177 586 177 578 175 570 C174 540 174 500 176 462 C178 424 179 384 179 346 L180 346 Z';
  const HEAD = '<ellipse cx="180" cy="58" rx="26" ry="32"/>';
  const ARM = '<ellipse cx="105" cy="207" rx="11" ry="30" transform="rotate(12 105 207)"/>';
  const FOREARM = '<ellipse cx="76" cy="303" rx="11" ry="38" transform="rotate(20 76 303)"/>';
  const DELT = '<ellipse cx="110" cy="146" rx="13" ry="22" transform="rotate(14 110 146)"/>';
  const CALF = '<ellipse cx="158" cy="508" rx="13" ry="41"/>';
  // Regiões de cada músculo (metade esquerda)
  const shapes = {
    front: {
      'Ombros': DELT,
      'Peito': '<path d="M178 134 C160 130 138 138 131 156 C128 172 142 186 178 186 Z"/>',
      'Bíceps': ARM,
      'Braços': FOREARM,
      'Abdômen': '<rect x="158" y="192" width="19" height="72" rx="8"/><path d="M142 194 C140 220 144 244 150 262 L153 262 L153 196 Z"/>',
      'Pernas': '<path d="M134 352 C132 392 138 426 145 450 L173 452 C177 424 178 388 178 356 C164 346 148 346 134 352 Z"/>',
      'Panturrilhas': CALF
    },
    back: {
      'Ombros': DELT,
      'Costas': '<path d="M178 106 C160 112 142 118 128 128 C140 148 160 166 178 190 Z"/><path d="M127 170 C129 204 137 232 146 254 C160 248 170 242 178 238 L178 198 C158 188 142 180 127 170 Z"/>',
      'Tríceps': ARM,
      'Braços': FOREARM,
      'Glúteos': '<ellipse cx="157" cy="322" rx="22" ry="22"/>',
      'Pernas': '<path d="M134 362 C132 396 138 428 145 450 L173 452 C177 426 178 396 178 364 C164 354 148 354 134 362 Z"/>',
      'Panturrilhas': CALF
    }
  };
  // Nomes com linha: lado (L/R), altura da linha (ly) e ponto (dot)
  const labels = {
    front: [
      { m: 'Ombros', side: 'L', ly: 100, dot: [108, 146] },
      { m: 'Bíceps', side: 'L', ly: 207, dot: [104, 207] },
      { m: 'Pernas', side: 'L', ly: 392, dot: [150, 412] },
      { m: 'Panturrilhas', side: 'L', ly: 488, dot: [152, 505] },
      { m: 'Peito', side: 'R', ly: 120, dot: [212, 156] },
      { m: 'Abdômen', side: 'R', ly: 218, dot: [192, 232] },
      { m: 'Braços', side: 'R', ly: 303, dot: [284, 303] }
    ],
    back: [
      { m: 'Ombros', side: 'L', ly: 100, dot: [108, 146] },
      { m: 'Tríceps', side: 'L', ly: 207, dot: [104, 207] },
      { m: 'Glúteos', side: 'L', ly: 330, dot: [156, 322] },
      { m: 'Panturrilhas', side: 'L', ly: 488, dot: [152, 505] },
      { m: 'Costas', side: 'R', ly: 120, dot: [208, 166] },
      { m: 'Braços', side: 'R', ly: 303, dot: [284, 303] },
      { m: 'Pernas', side: 'R', ly: 400, dot: [208, 412] }
    ]
  };
  function catalog() { return root.GYM_CATALOG || []; }
  function selectMuscle(muscle) {
    selectedMuscle = muscle;
    document.getElementById('library-selected-title').textContent = muscle || 'Todos os exercícios';
    document.getElementById('library-selection').classList.toggle('hidden', !muscle && !normalize(document.getElementById('library-search').value));
    renderBody();
    filter();
    if (muscle) document.getElementById('library-selection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function toggleMuscle(muscle) { selectMuscle(selectedMuscle === muscle ? '' : muscle); }
  function makeButton(el, muscle) {
    el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', muscle);
    el.setAttribute('aria-pressed', String(selectedMuscle === muscle));
    el.addEventListener('click', () => toggleMuscle(muscle));
    el.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleMuscle(muscle); } });
  }
  function renderBody() {
    const svg = document.getElementById('body-figure');
    const has = m => catalog().some(x => x.muscle === m);
    let html = '<g class="body-base"><path d="' + BODY_HALF + '"/><path d="' + BODY_HALF + '" transform="' + MIRROR + '"/>' + HEAD + '</g>';
    const muscles = shapes[currentView];
    Object.keys(muscles).filter(has).forEach(m => {
      html += '<g class="body-muscle' + (selectedMuscle === m ? ' selected' : '') + '" data-muscle="' + m + '">' +
        muscles[m] + '<g transform="' + MIRROR + '">' + muscles[m] + '</g></g>';
    });
    labels[currentView].filter(l => has(l.m)).forEach(l => {
      const x0 = l.side === 'L' ? 14 : 346;
      const [dx, dy] = l.dot;
      const line = 'M' + x0 + ' ' + l.ly + ' H' + dx + (dy !== l.ly ? ' V' + dy : '');
      const w = l.m.length * 9 + 24;
      const hx = l.side === 'L' ? 6 : 354 - w;
      const anchor = l.side === 'L' ? 'start' : 'end';
      html += '<g class="body-label' + (selectedMuscle === l.m ? ' selected' : '') + '" data-muscle="' + l.m + '">' +
        '<rect class="hit" x="' + hx + '" y="' + (l.ly - 28) + '" width="' + w + '" height="38"/>' +
        '<text x="' + x0 + '" y="' + (l.ly - 8) + '" text-anchor="' + anchor + '">' + l.m + '</text>' +
        '<path class="lead" d="' + line + '"/>' +
        '<circle class="dot" cx="' + dx + '" cy="' + dy + '" r="4.5"/>' +
        '<circle class="hit" cx="' + dx + '" cy="' + dy + '" r="15"/></g>';
    });
    svg.innerHTML = html;
    svg.querySelectorAll('[data-muscle]').forEach(el => makeButton(el, el.getAttribute('data-muscle')));
  }
  function rotate() {
    const svg = document.getElementById('body-figure');
    svg.classList.add('turning');
    setTimeout(() => { setView(currentView === 'front' ? 'back' : 'front'); svg.classList.remove('turning'); }, 180);
  }
  function setView(view) {
    currentView = view === 'back' ? 'back' : 'front';
    renderBody();
  }
  function render() {
    document.getElementById('library-total').textContent = catalog().length;
    renderBody();
    const list = document.getElementById('library-list');
    if (!selectedMuscle) {
      list.innerHTML = '<div class="library-empty"><strong>Explore os exercícios</strong><p>Selecione um músculo no boneco acima para ver os exercícios disponíveis.</p></div>';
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
      list.innerHTML = '<div class="library-empty"><strong>Explore os exercícios</strong><p>Selecione um músculo no boneco acima para ver os exercícios disponíveis.</p></div>';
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
  root.GymLibrary = { render, filter, open, setView, rotate, clearMuscle: () => selectMuscle(''), back: () => router.go(previousPage) };
})(window);
