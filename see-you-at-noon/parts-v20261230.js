// The part links work on their own. An opened link says nothing about
// whether the browser finished a two gigabyte download.
(() => {
  const box = document.querySelector('[data-noon]');
  if (!box) return;
  const all = [...box.querySelectorAll('a[data-bytes]')];
  const info = box.querySelector('[data-info]');
  const reset = box.querySelector('[data-clear]');
  const check = box.querySelector('[data-check]');
  const picker = box.querySelector('input[type=file]');
  const report = box.querySelector('[data-result]');
  const storageKey = 'noon.links.' + box.dataset.noon;
  let opened = [];
  try {
    const was = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(was)) opened = [...new Set(was.filter(id => all.some(a => a.pathname === id)))];
  } catch {}
  function remember() {
    try {
      if (opened.length) localStorage.setItem(storageKey, JSON.stringify(opened));
      else localStorage.removeItem(storageKey);
    } catch {}
  }
  function draw() {
    all.forEach(a => {
      const did = opened.includes(a.pathname);
      a.classList.toggle('opened', did);
      a.querySelector('.note').textContent = did ? 'Opened' : a.dataset.size;
    });
    reset.hidden = opened.length === 0;
    info.textContent = !opened.length ? 'Each link starts one ZIP.' :
      opened.length === all.length ? 'All links opened. Check your browser’s downloads.' :
      opened.length + ' of ' + all.length + ' links opened.';
  }
  for (const a of all) {
    const click = () => {
      if (opened.includes(a.pathname)) return;
      opened.push(a.pathname);
      remember();
      draw();
    };
    a.addEventListener('click', click);
    a.addEventListener('auxclick', e => { if (e.button === 1) click(); });
  }
  reset.addEventListener('click', () => {
    opened = [];
    report.textContent = '';
    picker.value = '';
    remember();
    draw();
    all[0].focus();
  });
  function compare(files) {
    const list = [...files];
    if (!list.length) return;
    const missing = [], incomplete = [], copies = [];
    all.forEach((a,i) => {
      const found = list.filter(f => f.name.replace(/ \(\d+\)(?=\.zip$)/i, '').toLowerCase() === a.dataset.file.toLowerCase());
      if (!found.length) missing.push(i + 1);
      else if (!found.some(f => f.size === Number(a.dataset.bytes))) incomplete.push(i + 1);
      else if (found.length > 1) copies.push(i + 1);
    });
    const line = (parts,one,many) => parts.length ?
      (parts.length === 1 ? one : many) + ' ' + parts.join(', ') + '.' : '';
    report.textContent = [
      line(missing,'Missing part','Missing parts'),
      line(incomplete,'Wrong file size for part','Wrong file size for parts'),
      line(copies,'More than one copy of part','More than one copy of parts'),
      !incomplete.length && !missing.length ? 'All ' + all.length + ' names and sizes match. Extract one copy of each into the same folder.' : ''
    ].filter(Boolean).join(' ');
  }
  picker.addEventListener('change', () => compare(picker.files));
  check.addEventListener('dragover', e => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    check.classList.add('here');
  });
  check.addEventListener('dragleave', e => {
    if (!check.contains(e.relatedTarget)) check.classList.remove('here');
  });
  check.addEventListener('drop', e => {
    e.preventDefault();
    check.classList.remove('here');
    compare(e.dataTransfer.files);
  });
  draw();
  check.hidden = false;
  box.querySelector('[data-progress]').hidden = false;
})();
