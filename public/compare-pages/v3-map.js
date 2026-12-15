export function bindMap(root) {
  for (const atlas of root.querySelectorAll('[data-fit-atlas]')) {
    const filters = [...atlas.querySelectorAll('[data-fit-filter]')];
    const search = atlas.querySelector('[data-fit-search]');
    const clear = atlas.querySelector('[data-fit-clear]');
    const empty = atlas.querySelector('[data-fit-empty]');
    const status = atlas.querySelector('[data-fit-status]');
    const chart = atlas.querySelector('.fit-chart-frame');
    const directory = root.querySelector('.fit-directory');
    const cards = [...root.querySelectorAll('[data-fit-card]')];
    const points = [...atlas.querySelectorAll('[data-fit-product]')];
    let family = 'all';

    function update() {
      const query = search.value.trim().toLowerCase().replace(/^noumi(?:\s+vs\.?)?(?:\s+|$)/, '');
      const counts = new Map([['all', 0]]);
      const matches = new Set();
      for (const card of cards) {
        const group = card.dataset.fitFamily;
        const found = card.dataset.fitName.includes(query);
        if (found) {
          counts.set('all', counts.get('all') + 1);
          counts.set(group, (counts.get(group) || 0) + 1);
        }
        card.hidden = !found || (family !== 'all' && group !== family);
        if (!card.hidden) matches.add(card.dataset.fitCard);
      }
      for (const point of points) {
        const key = point.dataset.fitProduct;
        point.hidden = key !== 'noumi' && !matches.has(key);
      }
      for (const button of filters) {
        const key = button.dataset.fitFilter;
        button.setAttribute('aria-pressed', String(key === family));
        button.querySelector('.fl-chip-count').textContent = String(counts.get(key) || 0);
      }
      clear.hidden = !search.value;
      chart.hidden = !matches.size;
      directory.hidden = !matches.size;
      empty.hidden = matches.size > 0;
      status.textContent = matches.size + (matches.size === 1 ? ' matching comparison.' : ' matching comparisons.');
    }

    for (const button of filters) {
      button.addEventListener('click', () => {
        family = button.dataset.fitFilter;
        update();
      });
    }
    search.addEventListener('input', update);
    function clearSearch() {
      search.value = '';
      update();
      search.focus();
    }
    clear.addEventListener('click', clearSearch);
    atlas.querySelector('[data-fit-reset]').addEventListener('click', () => {
      family = 'all';
      clearSearch();
    });
    update();
  }
}
