(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const home = window.NYX_CONTENT.home;
  const endpoint = window.NyxCore.requestEndpoint(home.requestEndpoint);
  // Approved artwork in display order. Titles and credits are optional.
  const approvedArt = [
    {image: 'assets/readers-banquet.webp', alt: 'Two elves exchange a glance at a candlelit banquet.'},
    {image: 'assets/readers-dusk.webp', alt: 'A woman in pearls and a man in a gold-trimmed uniform sit together at dusk.'},
    {image: 'assets/readers-cafe.webp', alt: 'A couple hold hands over pastries beside a rain-streaked window.'},
    {image: 'assets/readers-twins.webp', alt: 'Two parents cradle sleeping twins by candlelight.'}
  ];
  const viewer = byId('art-viewer');
  for (const item of approvedArt) {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.src = window.NyxCore.safeUrl(item.image, true);
    image.alt = item.alt;
    image.loading = 'lazy';
    const caption = document.createElement('figcaption');
    caption.textContent = [item.title, item.credit].filter(Boolean).join(' · ');
    const open = document.createElement('button');
    open.type = 'button';
    open.setAttribute('aria-label', 'Enlarge ' + (item.title || item.alt));
    open.setAttribute('aria-haspopup', 'dialog');
    open.append(image);
    open.onclick = () => {
      updateViewer();
      viewer.showModal();
    };
    figure.append(open);
    if (caption.textContent) figure.append(caption);
    byId('reader-art').append(figure);
  }
  byId('art-intro').hidden = approvedArt.length > 0;

  const carousel = byId('art-carousel');
  const frames = [...byId('reader-art').children];
  const counters = [];
  let current = 0;

  function updateViewer() {
    const image = frames[current].querySelector('img');
    const full = viewer.querySelector('img');
    full.src = image.src;
    full.alt = image.alt;
    viewer.querySelector('a').href = image.src;
  }

  function turn(step) {
    current = (current + step + frames.length) % frames.length;
    frames.forEach((frame, index) => { frame.hidden = index !== current; });
    for (const counter of counters) counter.textContent = (current + 1) + ' of ' + frames.length;
    if (viewer.open) updateViewer();
  }

  function addNavigation(container, surface) {
    const controls = document.createElement('div');
    controls.className = 'art-controls';
    controls.innerHTML = '<button type="button" aria-label="Previous artwork">←</button>' +
      '<span aria-live="polite" aria-atomic="true"></span>' +
      '<button type="button" aria-label="Next artwork">→</button>';
    counters.push(controls.querySelector('span'));
    controls.firstElementChild.onclick = () => turn(-1);
    controls.lastElementChild.onclick = () => turn(1);
    surface.after(controls);
    container.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      turn(event.key === 'ArrowLeft' ? -1 : 1);
      if (container === carousel && !controls.contains(event.target)) {
        frames[current].querySelector('button').focus({preventScroll: true});
      }
    });

    let start;
    surface.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive: true});
    surface.addEventListener('touchend', event => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (event.cancelable) event.preventDefault();
        turn(dx < 0 ? 1 : -1);
      }
    }, {passive: false});
  }

  if (frames.length > 1) {
    addNavigation(carousel, byId('reader-art'));
    addNavigation(viewer, viewer.querySelector('img'));
    turn(0);
  }

  for (const form of [byId('fan-art'), byId('poll')]) {
    const poll = form.id === 'poll';
    const button = form.querySelector('button');
    const status = form.querySelector('[role=status]');
    const fields = form.querySelector('fieldset');
    const key = 'nyx-vote-' + form.dataset.poll;
    function voted() {
      try { return localStorage.getItem(key) === 'submitted'; } catch { return false; }
    }
    function showVote() {
      fields.disabled = true;
      button.disabled = true;
      button.textContent = 'Vote submitted';
      status.textContent = 'Thank you for voting! Murphy is guarding the ballot box. ♡';
    }
    if (!endpoint) {
      status.textContent = 'The inbox is temporarily closed.';
      continue;
    }
    if (poll && voted()) { showVote(); continue; }
    button.disabled = false;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled || !form.reportValidity()) return;
      if (poll && voted()) { showVote(); return; }
      const data = Object.fromEntries(new FormData(form));
      if (data._gotcha) return;
      if (!poll) {
        const link = new URL(data.artwork);
        if (link.protocol !== 'https:' || link.username || link.password || !data.title.trim()) {
          status.textContent = 'Add a title and an HTTPS link without embedded login details.';
          return;
        }
        data.credit = data.credit.trim() || 'Anonymous';
      } else {
        data.question = form.querySelector('legend').textContent;
        data.poll = form.dataset.poll;
      }
      data.subject = poll ? 'House of Nyx poll · ' + data.vote : 'House of Nyx · Fan art submission';
      fields.disabled = true;
      button.disabled = true;
      status.textContent = 'Sending…';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      try {
        const response = await fetch(endpoint, {method:'POST', headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data),signal:controller.signal});
        const result = await response.json();
        if (!response.ok || result.errors || result.ok === false) throw Error();
        if (poll) {
          try { localStorage.setItem(key, 'submitted'); } catch {}
          showVote();
          return;
        }
        form.reset();
        status.textContent = 'Thank you! Your art is in Nyx’s inbox for review. ♡';
      } catch {
        status.textContent = 'We couldn’t confirm delivery. Your entries are still here. Please try again later.';
      } finally { clearTimeout(timeout); }
      fields.disabled = false;
      button.disabled = false;
    });
  }
})();
