(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const home = window.NYX_CONTENT.home;
  const endpoint = window.NyxCore.requestEndpoint(home.requestEndpoint);
  // Add reviewed artwork only. Each entry has image, alt, title and credit.
  const approvedArt = [{
    image: 'assets/player-art-01.webp',
    alt: 'A silver-haired elf and a dark-haired elf gaze at one another beside a glowing fireplace.',
    title: 'By Firelight',
    credit: ''
  }];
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
    open.setAttribute('aria-label', 'Enlarge ' + item.title);
    open.setAttribute('aria-haspopup', 'dialog');
    open.append(image);
    open.onclick = () => {
      const full = viewer.querySelector('img');
      full.src = image.src;
      full.alt = item.alt;
      viewer.querySelector('a').href = image.src;
      viewer.showModal();
    };
    figure.append(open, caption);
    byId('reader-art').append(figure);
  }
  byId('art-intro').hidden = approvedArt.length > 0;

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
