/* What you can do: fills each tile with the app's own glyph. */
(() => {
  const root = document.querySelector('#actions > .v');
  if (!root || !window.Tacit?.svg) return;
  root.querySelectorAll('.act-g[data-g]').forEach((el) => { el.innerHTML = Tacit.svg(el.dataset.g); });
})();
