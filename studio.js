const seriesButtons = document.querySelectorAll('[data-show]');
const entries = document.querySelectorAll('#studio [data-series]');
const logs = document.querySelectorAll('#studio .studio-log[id]');
const header = document.querySelector('header');

function filterStudio(series) {
  for (const button of seriesButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.show === series));
  }
  for (const entry of entries) {
    // The frame-eight log belongs to both the film series and Working Logs.
    const isLog = series === 'logs' && entry.classList.contains('studio-log');
    entry.hidden = series !== 'all' && entry.dataset.series !== series && !isLog;
  }
}

for (const button of seriesButtons) {
  button.addEventListener('click', () => {
    filterStudio(button.dataset.show);
    const active = document.getElementById(location.hash.slice(1));
    if (active?.hidden) history.replaceState(history.state, '', location.pathname + location.search);
  });
}

// Keep a shareable URL without adding a history entry for every disclosure.
for (const log of logs) {
  log.addEventListener('toggle', () => {
    if (log.open && !log.hidden) history.replaceState(history.state, '', '#' + log.id);
    else if (location.hash === '#' + log.id) history.replaceState(history.state, '', location.pathname + location.search);
  });
}

function revealStudioLog() {
  const log = document.getElementById(location.hash.slice(1));
  if (!log?.matches('#studio .studio-log')) return;
  if (log.hidden) filterStudio('all');
  log.open = true;
  log.style.scrollMarginTop = header.offsetHeight + 'px';
  log.scrollIntoView({block: 'start', behavior: 'instant'});
}

window.addEventListener('hashchange', revealStudioLog);
window.addEventListener('pageshow', event => {
  if (!event.persisted) revealStudioLog();
});

const navMenus = header.querySelectorAll('.nav-tools details');
document.addEventListener('pointerdown', event => {
  for (const menu of navMenus) {
    if (!menu.contains(event.target)) menu.open = false;
  }
});
try {
  const logo = JSON.parse(localStorage.getItem('honda-logo-settings'));
  if (logo?.src && logo.src !== 'logo-custom-default.png') document.querySelector('#brand-logo').src = logo.src;
} catch {}
