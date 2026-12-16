// v23: Startseite – „Lektionen“ steht allein links über die ganze Höhe,
// alle anderen Karten werden rechts gleichmäßig auf Reihen verteilt
// (z. B. 7 Karten → 4 oben + 3 unten, jede Reihe füllt die ganze Breite).
// Das Raster hat 60 Spalten, weil 60 durch 1–6 teilbar ist.
(() => {
  function layout() {
    document.querySelectorAll('.hb[data-block=modes] .menu-grid').forEach(grid => {
      const feature = grid.querySelector('.menu-card.feature');
      const cards = [...grid.children].filter(c => c !== feature && c.classList.contains('menu-card') && !c.hidden && getComputedStyle(c).display !== 'none');
      if (!feature || !cards.length) { grid.classList.remove('even'); return; }
      const n = cards.length;
      // für breite (max. 4 pro Reihe), mittlere (3) und schmale Bildschirme (2)
      for (const [max, prop] of [[4, '--span'], [3, '--span3'], [2, '--span2']]) {
        const rows = Math.max(1, Math.ceil(n / max)), base = Math.floor(n / rows), extra = n % rows;
        let i = 0;
        for (let r = 0; r < rows; r++) {
          const inRow = base + (r < extra ? 1 : 0), span = Math.round(60 / inRow);
          for (let k = 0; k < inRow; k++, i++) cards[i].style.setProperty(prop, span);
        }
        if (max === 4) feature.style.setProperty('--rows', rows);
      }
      grid.classList.add('even');
    });
  }
  window.HomeLayout = { layout };
  document.addEventListener('DOMContentLoaded', layout);
  setTimeout(() => {
    layout();
    if (typeof App !== 'undefined' && App.show && !App.show._home) {
      const o = App.show; App.show = function (name) { const r = o.apply(this, arguments); if (name === 'home') setTimeout(layout); return r; }; App.show._home = true; Object.assign(App.show, o);
    }
  }, 50);
})();
