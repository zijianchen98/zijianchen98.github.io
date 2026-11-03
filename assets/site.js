const scriptBase = new URL('.', document.currentScript.src);
const rootBase = new URL('../', scriptBase);
const $ = (id) => document.getElementById(id);
$('menu-toggle')?.addEventListener('click', () => {
  const expanded = $('navbarNav').classList.toggle('show');
  $('menu-toggle').setAttribute('aria-expanded', String(expanded));
});
$('theme-toggle')?.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('personal-theme', theme); } catch {}
});
const topButton = $('back-to-top');
window.addEventListener('scroll', () => { topButton.hidden = window.scrollY < 400; }, { passive: true });
topButton?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }));
const dialog = $('search-dialog');
let searchItems;
async function openSearch() {
  dialog.showModal(); $('search-input').focus();
  try {
    if (!searchItems) { const response = await fetch(new URL('search.json', scriptBase)); if (!response.ok) throw Error(); searchItems = await response.json(); }
    renderSearch();
  } catch { $('search-results').textContent = 'Search is unavailable. Please use the navigation above. For local search, open the HTTP preview instead of file://.'; }
}
function renderSearch() {
  const query = $('search-input').value.toLowerCase().trim();
  const matches = searchItems.filter(x => (x.title + ' ' + x.text).toLowerCase().includes(query)).slice(0, 30);
  $('search-results').replaceChildren();
  for (const item of matches) {
    const li = document.createElement('li'), a = document.createElement('a');
    a.textContent = item.title; a.href = new URL(item.url, rootBase).href; li.append(a); $('search-results').append(li);
  }
  if (!matches.length) $('search-results').textContent = 'No results found.';
}
$('search-toggle')?.addEventListener('click', openSearch);
$('search-input')?.addEventListener('input', () => { if (searchItems) renderSearch(); });
document.addEventListener('keydown', event => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); if (dialog.open) dialog.close(); else openSearch(); } });
dialog?.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });

document.querySelectorAll('.abstract-toggle').forEach(button => {
  button.addEventListener('click', () => {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    const expanded = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(expanded));
    panel.hidden = !expanded;
  });
});
let datasetFeedbackTimer;
document.querySelectorAll('[data-extraction-code]').forEach(link => {
  link.addEventListener('click', async () => {
    const code = link.dataset.extractionCode;
    const feedback = $('dataset-feedback');
    clearTimeout(datasetFeedbackTimer);
    // The anchor opens the dataset normally; no delayed popup is needed.
    try {
      await navigator.clipboard.writeText(code);
      feedback.textContent = `Extraction code copied: ${code}`;
    } catch {
      // Keep the code accessible even when the browser denies clipboard access.
      feedback.textContent = `Extraction code: ${code} — please copy it manually.`;
    }
    feedback.hidden = false;
    datasetFeedbackTimer = setTimeout(() => { feedback.hidden = true; }, 8000);
  });
});
