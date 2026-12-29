(() => {
  const title = document.getElementById('rc-promo');
  const line = document.getElementById('rc-count');
  const original = line.innerHTML;
  let offer = {};
  function render() {
    const now = Date.now();
    const age = now - Date.parse(offer.updatedAt);
    const limited = Date.parse(offer.endsAt) > now;
    const valid = Number.isSafeInteger(offer.bottles) && offer.bottles >= 0
      && age >= 0 && age < 120000;
    const label = limited ? 'Our Special Time-Limited Offer!' : 'Our Special Offer!';
    if (title.textContent !== label) title.textContent = label;
    const html = valid ? '<b>RecallCare Bottles Remaining:</b> ' + offer.bottles : original;
    if (line.innerHTML !== html) line.innerHTML = html;
  }
  async function refresh() {
    try {
      const response = await fetch('/assets/recall/offer.json', {
        cache: 'no-store', signal: AbortSignal.timeout(8000)
      });
      if (response.ok) offer = (await response.json()) || {};
    } catch { /* Expire stale quantities if the inventory source goes offline. */ }
    render();
  }
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 30000);
  setInterval(render, 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { render(); refresh(); }
  });
})();
