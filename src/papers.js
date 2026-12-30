// Filters the server-rendered table of works. Without JavaScript every row stays visible.
(() => {
  const byId = id => document.getElementById(id);
  const rows = Array.from(document.querySelectorAll('table.papers tbody tr'));
  const q = byId('f-q'), area = byId('f-area'), type = byId('f-type'), ms = byId('f-ms');
  const params = new URLSearchParams(location.search);
  q.value = params.get('q') || '';
  area.value = params.get('area') || '';
  function apply() {
    const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const r of rows) {
      const ok = (!area.value || r.dataset.area.split(' ').includes(area.value))
        && (!type.value || r.dataset.type === type.value)
        && (!ms.checked || r.dataset.milestone === '1')
        && terms.every(t => r.dataset.text.includes(t));
      r.hidden = !ok;
      if (ok) shown++;
    }
    byId('count').textContent = 'Showing ' + shown + ' of ' + rows.length + ' works';
    byId('none').hidden = shown > 0;
  }
  let timer;
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(apply, 120); });
  for (const el of [area, type, ms]) el.addEventListener('change', apply);
  byId('clear').addEventListener('click', () => { q.value = ''; area.value = ''; type.value = ''; ms.checked = false; apply(); q.focus(); });
  apply();
})();
