(() => {
  'use strict';
  const albums = Array.from(document.querySelectorAll('.shelf button'));
  const dialog = document.querySelector('#gallery');
  const enlarged = dialog.querySelector('img');
  const flip = dialog.querySelector('#flip');
  const frame = dialog.querySelector('.detail-frame');
  const object = dialog.querySelector('#object-view');
  const labels = ['Front cover', 'Disc', 'Numbered card', 'Back cover'];
  const gleam = dialog.querySelector('#gleam');
  gleam.onclick = () => {
    const off = dialog.dataset.plain !== 'true';
    dialog.dataset.plain = String(off);
    gleam.setAttribute('aria-pressed',String(!off));
    gleam.textContent = off ? 'Reflections off' : 'Reflections on';
  };
  function lightOver(surface) {
    surface.onpointermove = event => {
      const light = surface.querySelector('.diffraction');
      if (!light || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const rect = surface.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      surface.style.setProperty('--light', (-8 + 46 * x + 24 * y) + 'deg');
    };
    surface.onpointerleave = () => surface.style.removeProperty('--light');
  }
  lightOver(object);
  let move = () => {};
  function select(button) {
    for (const album of albums) {
      album.setAttribute('aria-pressed', String(album === button));
      document.getElementById(album.getAttribute('aria-controls')).hidden = album !== button;
    }
  }
  for (const album of albums) {
    album.onclick = () => select(album);
    const panel = document.getElementById(album.getAttribute('aria-controls'));
    const pack = panel.querySelector('.pack');
    const choices = Array.from(panel.querySelectorAll('.switch [data-view]'));
    const zoom = panel.querySelector('.zoom');
    const back = panel.querySelector('.back');
    const front = panel.querySelector('.front');
    lightOver(pack);
    let current = 0;
    const disc = pack.querySelector('.cd');
    // Both faces follow the same CSS transform. Only the face above the
    // case fades, so the exposed part of the disc stays solid on reversal.
    const face = disc.cloneNode(true);
    face.setAttribute('aria-hidden', 'true');
    face.setAttribute('data-front-copy', '');
    pack.append(face);
    function change(next) {
      current = (next + choices.length) % choices.length;
      const selected = choices[current];
      const following = choices[(current + 1) % choices.length];
      pack.dataset.view = selected.dataset.view;
      choices.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
      pack.setAttribute('aria-label', labels[pack.dataset.view] + '. Show ' + labels[following.dataset.view].toLowerCase());
      zoom.setAttribute('aria-label', 'Enlarge ' + labels[pack.dataset.view].toLowerCase());
    }
    choices.forEach((button, index) => { button.onclick = () => change(index); });
    pack.onclick = () => change(current + 1);
    change(0);
    pack.onkeydown = event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        change(current + (event.key === 'ArrowRight' ? 1 : -1));
      }
    };
    function enlarge(index) {
      const view = choices[index].dataset.view;
      frame.dataset.view = view;
      gleam.hidden = view !== '1' || !pack.querySelector('.printed');
      const isObject = view === '1' || view === '2';
      object.hidden = !isObject;
      enlarged.hidden = isObject;
      object.replaceChildren();
      if (isObject) {
        const part = pack.querySelector(view === '1' ? '.cd' : '.insert');
        object.append(part.cloneNode(true));
      } else {
        const image = view === '3' ? back : front;
        enlarged.src = image.src;
        enlarged.alt = image.alt;
      }
      dialog.querySelector('#caption').textContent = labels[view];
      const next = choices[(index + 1) % choices.length];
      flip.textContent = 'Show ' + next.textContent.toLowerCase() + ' ↻';
      move = delta => enlarge((index + delta + choices.length) % choices.length);
    }
    zoom.onclick = () => {
      enlarge(current);
      dialog.showModal();
    };
  }
  flip.onclick = () => move(1);
  dialog.querySelector('#close').onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  dialog.onkeydown = event => {
    if (!flip.hidden && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    }
  };
  if (location.hash === '#kml') select(albums[1]);
})();
