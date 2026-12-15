(() => {
  'use strict';
  const PITCH_SECONDS = 0; // colocar o segundo exato em que a oferta aparece
  const CHECKOUT_MATCH = 'COLOQUE_AQUI_PARTE_DO_LINK_DO_CHECKOUT';
  const sent = new Set();
  const safe = fn => (...args) => {
    try { return fn(...args); } catch (error) { console.warn(error); }
  };
  const send = safe((name, data = {}, id = name + '_' + Date.now(), custom = false) => {
    if (sent.has(name) || typeof window.fbq !== 'function') return false;
    sent.add(name);
    fbq(custom ? 'trackCustom' : 'track', name, data, {eventID: id});
    return true;
  });

  function purchase() {
    const params = new URLSearchParams(location.search);
    // Preencher window.VALOR e window.TRANSACTION_ID na confirmação se ausentes na URL.
    const raw = window.VALOR ?? params.get('value');
    const order = String(window.TRANSACTION_ID ?? params.get('order_id') ?? '').trim();
    const value = Number(raw);
    if (!order || !String(raw ?? '').trim() || !Number.isFinite(value) || value < 0) return;
    const id = 'pur_' + order;
    const key = 'meta:1209036154883245:' + id;
    if (safe(() => localStorage.getItem(key))()) return;
    if (send('Purchase', {value, currency:'USD'}, id)) safe(() => localStorage.setItem(key,'1'))();
  }

  let lastClick = -Infinity;
  const checkout = safe(event => {
    const link = event.target.closest('a[href]');
    if (!event.target.closest('[data-cta]') && !(link &&
        (link.hostname === 'order.wealthpay.io' || link.href.includes(CHECKOUT_MATCH)))) return;
    const now = performance.now();
    if (now - lastClick < 1000 || sent.has('InitiateCheckout')) return;
    lastClick = now;
    send('InitiateCheckout', {content_name:document.title, value:0.00, currency:'USD'}, 'ic_'+Date.now());
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || link.hasAttribute('download') ||
        (link.target && link.target !== '_self') || !/^https?:$/.test(link.protocol)) return;
    setTimeout(() => { location.href = link.href; }, 200);
    event.preventDefault();
  });

  function watch() {
    const box = document.getElementById('video');
    const host = box?.querySelector('vturb-smartplayer');
    const pitch = PITCH_SECONDS || Number(box?.dataset.vdelay);
    const bound = new WeakSet();
    const milestones = [[25,'Video25'],[50,'Video50'],[75,'Video75'],[90,'VideoWatched']];
    const videoEvent = name => send(name, {}, name+'_'+Date.now(), true);
    const play = safe(() => videoEvent('VideoPlay'));
    const native = () => host?.shadowRoot?.querySelector('video') || box?.querySelector('video');
    const bind = safe(player => {
      if (!player || bound.has(player)) return;
      const listen = player.addEventListener || player.on;
      if (typeof listen !== 'function') return;
      const progress = safe(event => {
        const media = native();
        const time = Number(event?.detail?.time ?? event?.detail?.currentTime ?? player.currentTime ?? media?.currentTime);
        const duration = Number(event?.detail?.duration || player.duration || media?.duration ||
          player.video?.duration || host?.duration);
        if (!Number.isFinite(time) || time <= 0) return;
        if (pitch > 0 && time >= pitch) videoEvent('VideoPitch');
        if (Number.isFinite(duration) && duration > 0) {
          for (const [percent,name] of milestones) if (time*100 >= duration*percent) videoEvent(name);
        }
      });
      for (const prefix of ['', 'video:']) {
        safe(() => listen.call(player, prefix+'play', play))();
        safe(() => listen.call(player, prefix+'timeupdate', progress))();
      }
      bound.add(player);
      if (player.paused === false && !player.ended) play();
    });
    bind(host);
    const scan = safe(() => {
      bind(native());
      const instance = window.smartplayer?.instances?.[0];
      bind(instance);
      bind(instance?.video);
      return !!instance && !!native();
    });
    let attempts = 0;
    if (!scan()) {
      const timer = setInterval(() => {
        if (scan() || ++attempts >= 60) clearInterval(timer);
      }, 500);
    }
  }

  safe(() => {
    if (window.metaEvents1209036154883245) return;
    window.metaEvents1209036154883245 = true;
    // Somente na página de confirmação, use <body data-order-confirmed>.
    if (document.body.hasAttribute('data-order-confirmed')) return purchase();
    if (!document.querySelector('vturb-smartplayer')) return;
    const view = () => send('ViewContent', {content_name:document.title, content_type:'product'}, 'vc_'+Date.now());
    if (document.readyState === 'complete') view();
    else window.addEventListener('load', view, {once:true});
    document.addEventListener('click', checkout);
    watch();
  })();
})();
