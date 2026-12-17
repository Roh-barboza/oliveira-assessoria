(() => {
  const grid = document.querySelector('.magazine .stories');
  const field = document.querySelector('.lookup input');
  const topics = document.querySelector('.topics');
  const choices = Array.from(topics.querySelectorAll('button'));
  const reset = document.querySelector('.counts button');
  const status = document.querySelector('.counts span');
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const articles = Array.from(grid.children, el => ({
    el, words: normalize(el.textContent + ' ' + el.id + ' ' + (el.dataset.keywords || ''))
  }));
  let topic = 'Todas';
  function update(save) {
    const query = normalize(field.value);
    const active = topic !== 'Todas' || !!query;
    choices.forEach(b => b.setAttribute('aria-pressed', String(b.textContent === topic)));
    let count = 0;
    for (const {el, words} of articles) {
      el.hidden = (topic !== 'Todas' && topic !== el.dataset.category) ||
        !query.split(' ').every(w => words.includes(w));
      if (!el.hidden) count++;
    }
    grid.classList.toggle('front', !active);
    reset.hidden = !active;
    status.textContent = !active ? '' : count === 0 ? 'Nenhuma matéria encontrada.' :
      count === 1 ? '1 matéria encontrada' : count + ' matérias encontradas';
    if (save) {
      const url = new URL(location.href);
      url.hash = '';
      for (const [key, value] of [['editoria', topic === 'Todas' ? '' : topic], ['q',field.value.trim()]]) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      history.replaceState(null, '', url);
    }
  }
  function restore() {
    const params = new URLSearchParams(location.search);
    topic = choices.find(b => b.textContent === params.get('editoria'))?.textContent || 'Todas';
    field.value = (params.get('q') || '').slice(0, 80);
    update(false);
  }
  choices.forEach(b => b.addEventListener('click', () => { topic = b.textContent; update(true); }));
  field.addEventListener('input', () => update(true));
  reset.addEventListener('click', () => { topic = 'Todas'; field.value = ''; update(true); field.focus(); });
  window.addEventListener('pageshow', restore);
  topics.hidden = field.parentElement.hidden = false;
  restore();
})();
