(() => {
  'use strict';
  const preview = false;
  const $ = id => document.getElementById(id);
  const review = $('buy-cd'), panel = $('order-dialog'), pay = $('continue-shop');
  const status = $('status'), note = $('order-event'), retry = $('retry-shop');
  const currency = 'EUR';
  const mode = $('preview-state');
  let offer, revision = 0;
  const formatPrice = item => new Intl.NumberFormat('en-GB',{
    style:'currency',currency:item.currency,currencyDisplay:'symbol'
  }).format(item.price);
  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
  async function getOffer() {
    if (preview) return {state:mode.value, currency};
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('/api/cd', {
        credentials:'omit',cache:'no-store',signal:controller.signal,redirect:'error'
      });
      if (!response.ok) throw Error();
      const item = await response.json();
      if (['closed','sold-out'].includes(item?.state)) return {state:item.state};
      if (item?.state !== 'available' || !uuid.test(item.variant) ||
          item.currency !== currency || !Number.isFinite(item.price) || item.price<=0) throw Error();
      return item;
    } catch { return {state:'unavailable'}; }
    finally { clearTimeout(timer); }
  }
  function display(item) {
    offer = item;
    const available = item.state === 'available';
    status.setAttribute('data-state',item.state);
    review.hidden = !available;
    $('action').hidden = available;
    retry.hidden = item.state !== 'unavailable';
    status.textContent = (preview ? 'Preview / ' : '') + (available ?
      formatPrice(item) + ' / Available' :
      item.state === 'closed' ? 'Coming soon' :
      item.state === 'sold-out' ? 'Sold out' : 'Can’t check availability right now.');
    if (available) $('order-price').textContent = formatPrice(item);
  }
  function busy(value) {
    review.disabled = value;
    pay.disabled = value;
    retry.disabled = value;
    panel.setAttribute('aria-busy',String(value));
  }
  async function refresh(next) {
    const current = ++revision;
    const previous = offer;
    busy(true);
    if (next === 'pay') note.textContent = 'Checking price and availability…';
    const item = await getOffer();
    if (current !== revision) return;
    busy(false);
    display(item);
    if (item.state !== 'available') {
      if (panel.open) panel.close();
      if (next !== 'load') (retry.hidden ? $('action') : retry).focus();
      return;
    }
    if (next === 'pay') {
      if (!panel.open) return;
      if (previous.variant !== item.variant || previous.price !== item.price || previous.currency !== item.currency) {
        note.textContent = 'The order changed. Check the new subtotal before continuing.';
        return;
      }
      if (preview) {
        note.textContent = 'The live button opens Fourthwall. No order was placed.';
        pay.hidden = true;
        $('preview-letter').hidden = false;
        $('preview-letter').focus();
        return;
      }
      const checkout = new URL('https://v3breaks-shop.fourthwall.com/cart/checkout');
      checkout.searchParams.set('products', item.variant + ':1');
      checkout.searchParams.set('currency', item.currency);
      note.textContent = 'Opening Fourthwall…';
      pay.disabled = true;
      window.location.assign(checkout.href);
    } else if (next === 'retry') review.focus();
  }
  if (typeof panel.showModal !== 'function') return;
  if (preview) mode.onchange = () => refresh('load');
  review.onclick = () => {
    if (offer?.state !== 'available') return;
    $('order-art').src = document.querySelector('#sentiment .front').src;
    $('order-label').textContent = preview ? 'Preview / No payment' : 'v3 breaks / CDs';
    note.textContent = preview ? 'No payment or reservation in this preview.' : '';
    pay.hidden = false;
    if (preview) $('preview-letter').hidden = true;
    panel.showModal();
  };
  pay.onclick = () => refresh('pay');
  retry.onclick = () => refresh('retry');
  function closePanel() {
    ++revision;
    busy(false);
    panel.close();
  }
  $('order-close').onclick = $('order-back').onclick = closePanel;
  panel.oncancel = event => {event.preventDefault();closePanel();};
  panel.onclick = event => {if (event.target === panel) closePanel();};
  if (!preview) window.addEventListener('pageshow', event => {
    if (event.persisted) {closePanel();refresh('load');}
  });
  refresh('load');
})();
