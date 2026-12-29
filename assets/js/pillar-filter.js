(function () {
  'use strict';
  const pillars = ['all', 'curiosity', 'observations', 'discoveries', 'experiments'];
  function apply() {
    const archive = document.querySelector('[data-pillar-archive]');
    if (!archive) return;
    const candidate = location.hash.slice(1).split('/').pop();
    const selected = pillars.includes(candidate) ? candidate : 'all';
    let year = null, count = 0;
    Array.from(archive.children).forEach(function (element) {
      if (element.matches('.archive-year')) {
        year = element;
        year.hidden = true;
      } else if (element.matches('.archive-item')) {
        element.hidden = selected !== 'all' && element.dataset.pillar !== selected;
        if (!element.hidden) {
          count++;
          if (year) year.hidden = false;
        }
      }
    });
    document.querySelectorAll('[data-pillar-filter]').forEach(function (filter) {
      const active = filter.dataset.pillarFilter === selected;
      if (active) filter.setAttribute('aria-current', 'true');
      else filter.removeAttribute('aria-current');
    });
    const message = document.querySelector('[data-pillar-empty]');
    if (message) message.hidden = count > 0 || selected === 'all';
  }
  window.HMKPillarFilter = apply;
  window.addEventListener('hashchange', apply);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
