(function (root) {
  'use strict';
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let previousPage = 'library';
  function catalog() { return root.GYM_CATALOG || []; }
  function fillFilter(id, values, label) {
    const select = document.getElementById(id);
    select.replaceChildren(new Option(label, ''));
    [...new Set(values)].sort((a,b) => a.localeCompare(b, 'pt-BR'))
      .forEach(value => select.add(new Option(value, value)));
  }
  function render() {
    fillFilter('library-muscle', catalog().map(x => x.muscle), 'Todos os músculos');
    fillFilter('library-equipment', catalog().map(x => x.equipment), 'Todos os equipamentos');
    document.getElementById('library-total').textContent = catalog().length;
    filter();
  }
  function filter() {
    const search = normalize(document.getElementById('library-search').value);
    const muscle = document.getElementById('library-muscle').value;
    const equipment = document.getElementById('library-equipment').value;
    const list = document.getElementById('library-list');
    const matches = catalog().filter(x => (!muscle || x.muscle === muscle) &&
      (!equipment || x.equipment === equipment) &&
      normalize(x.name + ' ' + x.muscle + ' ' + x.equipment).includes(search));
    document.getElementById('library-count').textContent = matches.length + ' exercício(s)';
    list.replaceChildren();
    if (!matches.length) {
      const p = document.createElement('p'); p.className = 'library-muted';
      p.textContent = 'Nenhum exercício encontrado. Experimente outro filtro.'; list.append(p); return;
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
  root.GymLibrary = { render, filter, open, back: () => router.go(previousPage) };
})(window);
