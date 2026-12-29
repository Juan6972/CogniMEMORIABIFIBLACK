(() => {
  const line = document.getElementById('rc-count');
  const original = line.innerHTML;
  let offer = {};
  function render() {
    const valid = Number.isSafeInteger(offer.bottles) && offer.bottles >= 0;
    const html = valid ? '<b>RecallCare Bottles Remaining:</b> ' + offer.bottles : original;
    if (line.innerHTML !== html) line.innerHTML = html;
  }
  async function refresh() {
    try {
      const response = await fetch('/assets/recall/offer.json', {
        cache: 'no-store', signal: AbortSignal.timeout(8000)
      });
      offer = response.ok ? (await response.json()) || {} : {};
    } catch { offer = {}; }
    render();
  }
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { render(); refresh(); }
  });
})();
