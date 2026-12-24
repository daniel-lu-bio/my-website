/* There is a speck in the footer. It grows by one cell per page view, and it leads to /contaminant/.
   Once you've been there, the page gets its own tab. */
{
  let found = false, n = 1;
  try {
    found = localStorage.getItem('contaminant-found') === '1';
    n = Math.min(12, (+localStorage.getItem('speck') || 0) + 1);
    localStorage.setItem('speck', n);
  } catch (e) { /* storage blocked: it stays one cell */ }

  if (found) {
    const tab = document.createElement('a');
    tab.href = 'contaminant/'; tab.textContent = 'Contaminant';
    document.querySelector('.site-head nav').append(tab);
  }
  const speck = document.createElement('a');
  speck.href = 'contaminant/'; speck.className = 'speck'; speck.setAttribute('aria-label', 'A small speck');
  const dots = Array.from({ length: n }, (_, i) => {      // a sunflower spiral, so it always looks grown
    const r = 2.9 * Math.sqrt(i), a = i * 2.4;
    return `<circle cx="${(14 + r * Math.cos(a)).toFixed(1)}" cy="${(14 + r * Math.sin(a)).toFixed(1)}" r="1.9"/>`;
  }).join('');
  speck.innerHTML = `<svg width="28" height="28" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true">${dots}</svg>`;
  document.querySelector('footer').append(speck);
}
