const seriesButtons = document.querySelectorAll('[data-show]');
for (const button of seriesButtons) {
  button.addEventListener('click', () => {
    for (const option of seriesButtons) option.setAttribute('aria-pressed', String(option === button));
    for (const entry of document.querySelectorAll('[data-series]')) {
      entry.hidden = button.dataset.show !== 'all' && entry.dataset.series !== button.dataset.show;
    }
  });
}


const menu = document.querySelector('#theme-menu');
document.addEventListener('pointerdown', event => {
  if (!menu.contains(event.target)) menu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') menu.open = false;
});
try {
  const logo = JSON.parse(localStorage.getItem('honda-logo-settings'));
  if (logo?.src) document.querySelector('#brand-logo').src = logo.src;
} catch {}
