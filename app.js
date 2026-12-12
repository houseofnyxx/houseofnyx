const collection = window.NYX_CHARACTERS || [];
const mature = c => c.adult === true || c.tropes.some(tag => /^(nsfw|18[+]|adult)$/i.test(tag.trim()));
let allowed = false;
try { allowed = sessionStorage.getItem('nyx-adult') === 'yes'; } catch {}
const characters = collection.filter(c => allowed || !mature(c));
const lore = {
  Elyndor: 'The High Fae share these pages with knights and courtiers. Begin with The Living Realm for a wider view of Elyndor.',
  Lirenne: 'At McLuhan University, the heir to Lirenne teaches Classical Studies. Follow the royal family from the lecture hall to the court.',
  'Sons of Lamia': 'Meet the musicians behind Sons of Lamia, starting with Liam Marrow on drums.',
  'The Ashkari': 'The capital has fallen. The gods have tied your fate to Khar Arzhan, the conqueror who brought down the empire.',
  Realmsunder: 'Rift Hunters have an audience. Meet the people behind their streaming personas.',
  'The Divine Tapestry': 'The God of Light was promised your hand. Death has a claim on your fate.',
  Araya: 'Thavran Korthas holds a conquered kingdom. Your allegiance remains in question.',
  Daril: 'The Wolf of Lorath brings an army to a marriage negotiation.',
  Edrath: 'The Stag of Galewynd comes home from war to a marriage complicated by a princess.',
  Thaloria: 'Kyros inherited the crown. His council chose who would sit beside him.',
  Contemporary: 'A collection of modern romances, from a stranger at the door with proof of an affair to familiar faces with unfinished business.',
  Historical: 'Independent stories across the centuries, from the court of a pharaoh to the reign of Maximilian I.'
};
function libraryNote(name) {
  return lore[name] ? '<p class="lore">' + esc(lore[name]) + '</p>' : '';
}
const updates = window.NYX_UPDATES || [];
const byId = id => document.getElementById(id);
const grid = byId('character-grid');
const search = byId('search');
const genre = byId('genre');
const trope = byId('trope');
const savedOnly = byId('saved-only');
const storyTypes = [...document.querySelectorAll('[name=story-type]')];
const home = byId('home-view');
const detail = byId('detail-view');
const siteTitle = document.title;
const storageKey = 'house-of-nyx-favorites';

const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

function loadFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    return new Set(Array.isArray(stored) ? stored : []);
  } catch {
    return new Set();
  }
}

const favorites = loadFavorites();
const archive = characters.filter(character => !character.inProgress);
const worlds = new Map(["Elyndor","Lirenne","Sons of Lamia","Araya","Thaloria","Daril","Edrath","Contemporary","Historical"].map(name => [name, []]));
for (const character of archive) {
  if (!character.world || character.world === 'France') continue;
  if (!worlds.has(character.world)) worlds.set(character.world, []);
  worlds.get(character.world).push(character);
}

worlds.set('Historical', archive.filter(character => character.tropes.includes('Historical') || character.world === 'Historical'));

function addOptions(select, values) {
  for (const value of [...new Set(values)].sort()) {
    select.add(new Option(value, value));
  }
}

function portrait(character, className = 'portrait') {
  const accent = /^#[0-9a-f]{6}$/i.test(character.accent) ? character.accent : '#426F61';
  const initials = character.name.split(' ').map(word => word[0]).join('');
  return `<div class="${className} ${character.image ? 'has-image' : ''}" style="--accent:${accent}">
    ${character.image
      ? `<img src="${esc(character.image)}" alt="Portrait of ${esc(character.name)}" loading="lazy">`
      : `<div class="placeholder-art" aria-hidden="true"><span>✦</span><strong>${esc(initials)}</strong></div>`}
  </div>`;
}

function characterCard(character) {
  const name = esc(character.name);
  const pressed = favorites.has(character.id);
  return `<article class="archive-card">
    <a class="character-card" href="#character-${encodeURIComponent(character.id)}" aria-label="Read ${name} profile">
      ${portrait(character)}
      <div class="card-content">
        <div class="card-top"><span>${esc(character.genre)}</span>
          ${character.messages ? `<span>${character.messages.toLocaleString('en-US')} messages</span>` : ''}</div>
        <h3>${name}</h3><p class="card-title">${esc(character.title || character.description)}</p>
        <div class="card-bottom"><span>${esc(character.world || character.type)}</span><span>Read profile ↗</span></div>
      </div>
    </a>
    <button class="favorite" type="button" data-favorite="${esc(character.id)}"
      aria-label="Save ${name}" aria-pressed="${pressed}">${pressed ? '♥' : '♡'}</button>
  </article>`;
}

function matchingStories() {
  const query = search.value.trim().toLowerCase();
  const type = storyTypes.find(control => control.checked).value;
  const results = archive.filter(character =>
    (type === 'all' || character.type === type)
    &&
    (genre.value === 'all' || character.genre === genre.value)
    && (trope.value === 'all' || character.tropes.includes(trope.value))
    && (!savedOnly.checked || favorites.has(character.id))
    && [character.name, character.title, character.world, character.genre,
      character.description, ...character.tropes].join(' ').toLowerCase().includes(query)
  );
  if (byId('sort').value === 'popular') results.sort((a,b) => (b.messages || 0) - (a.messages || 0));
  if (byId('sort').value === 'name') results.sort((a,b) => a.name.localeCompare(b.name));
  return results;
}

function renderCollection() {
  const matches = matchingStories();
  byId('surprise').disabled = !matches.length;
  grid.innerHTML = matches.map(characterCard).join('');
  byId('result-count').textContent = `${matches.length} ${matches.length === 1 ? 'profile' : 'profiles'}`;
  const empty = byId('empty-state');
  empty.hidden = matches.length > 0;
  empty.textContent = savedOnly.checked ? 'No saved profiles match these filters.' : 'No profiles match these filters.';
}

function renderRoute() {
  const hash = location.hash;
  let key;
  try {
    key = decodeURIComponent(hash.slice(hash.startsWith('#world/') ? 7 : 11));
  } catch {
    key = '';
  }
  const character = hash.startsWith('#character-') && characters.find(entry => entry.id === (key === 'haisan' ? 'heisan' : key));
  const renamedWorlds = { France: 'Historical', 'Khar Arzhan': 'The Ashkari', 'Court of Thorns': 'Elyndor', 'Caer Avar': 'Elyndor', Ayara: 'Araya', 'Daril Empire': 'Daril', Galewynd: 'Edrath', 'Contemporary Romance': 'Contemporary' };
  if (hash.startsWith('#world/') && Object.hasOwn(renamedWorlds, key)) key = renamedWorlds[key];
  if (!allowed && ((hash.startsWith('#character-') && collection.some(c => c.id === key && mature(c))) ||
      (hash.startsWith('#world/') && !worlds.get(key)?.length && collection.some(c => c.world === key && mature(c))))) {
    location.replace('#restricted');
    return;
  }
  const world = hash.startsWith('#world/') && worlds.get(key);
  const wasDetail = !detail.hidden;
  detail.hidden = !character && !world;
  home.hidden = !detail.hidden;
  if (detail.hidden) {
    document.title = siteTitle;
    if (wasDetail) requestAnimationFrame(() => (byId(hash.slice(1)) || home).scrollIntoView());
    return;
  }

  const worldName = character ? (character.tropes.includes('Historical') ? 'Historical' : character.world) : key;
  const worldLink = `#world/${encodeURIComponent(worldName)}`;
  const title = character ? character.name : worldName;
  document.title = `${title} | House of Nyx`;
  detail.innerHTML = `<nav class="detail-nav" aria-label="Breadcrumb"><a href="${character?.inProgress ? '#in-progress' : '#archive'}">← ${character?.inProgress ? 'Works in Progress' : 'The Archive'}</a>
    ${character ? (worlds.has(worldName) ? `<a href="${worldLink}">${esc(worldName)} ↗</a>` : '') : '<a href="#worlds">All worlds ↗</a>'}</nav>
    ${character ? `<article class="profile-layout detail-panel story-book">
      <div class="book-cover" aria-hidden="true">
        <div class="book-cover-front"><span>☾</span><strong>House of Nyx</strong></div>
        <div class="book-cover-back"></div>
      </div>
      ${portrait(character, 'profile-art')}
      <div class="profile-body">
        <p class="eyebrow">${esc(character.genre)}</p><h1 tabindex="-1">${esc(title)}</h1>
        ${character.title ? `<h2>${esc(character.title)}</h2>` : ''}<p class="profile-description">${esc(character.description)}</p>
        ${character.details ? `<p>${esc(character.details)}</p>` : ''}
        <div class="profile-tags">${character.tropes.map(tag => `<span>${esc(tag)}</span>`).join('')}</div>
        ${/^https?:\/\//i.test(character.url) ? `<a class="button button-primary" href="${esc(character.url)}" target="_blank" rel="noopener noreferrer">Open on DreamJourneyAI ↗</a>`
          : '<p class="link-note">DreamJourneyAI link coming soon.</p>'}
      </div>
    </article>
    ${worlds.get(worldName)?.some(c=>c!==character) ? `<h2 class="related">More from ${esc(worldName)}</h2><div class="character-grid">${worlds.get(worldName).filter(c=>c!==character).slice(0,4).map(characterCard).join('')}</div>` : ''}` : `<h1 tabindex="-1">${esc(title)}</h1>${libraryNote(key)}<div class="character-grid">${world.map(characterCard).join('')}</div>`}`;
  window.scrollTo(0, 0);
  detail.querySelector('h1').focus({ preventScroll: true });
}

addOptions(genre, archive.map(character => character.genre));
addOptions(trope, archive.flatMap(character => character.tropes));
search.addEventListener('input', renderCollection);
for (const filter of [byId('sort'), genre, trope, savedOnly, ...storyTypes]) filter.addEventListener('change', renderCollection);
byId('clear').addEventListener('click', () => {
  search.value = '';
  byId('sort').value = 'default';
  genre.value = trope.value = 'all';
  savedOnly.checked = false;
  storyTypes[0].checked = true;
  renderCollection();
});

byId('surprise').addEventListener('click', () => {
  const matches = matchingStories();
  const story = matches[Math.floor(Math.random() * matches.length)];
  if (story) location.hash = '#character-' + encodeURIComponent(story.id);
});

document.addEventListener('click', event => {
  const button = event.target.closest('[data-favorite]');
  if (!button) return;
  const id = button.dataset.favorite;
  const pressed = !favorites.has(id);
  if (pressed) favorites.add(id);
  else favorites.delete(id);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...favorites]));
  } catch {
    // Favorites are available for the current visit when storage is unavailable.
  }
  for (const control of document.querySelectorAll('[data-favorite]')) {
    if (control.dataset.favorite !== id) continue;
    control.setAttribute('aria-pressed', pressed);
    control.textContent = pressed ? '♥' : '♡';
  }
  if (savedOnly.checked && grid.contains(button)) {
    renderCollection();
    byId('saved-only').focus();
  } else {
    if (savedOnly.checked) renderCollection();
  }
});

const popular = archive.filter(character => character.messages)
  .sort((first, second) => second.messages - first.messages).slice(0, 6);
if (popular.length) {
  byId('featured').hidden = false;
  const [lead, ...other] = popular;
  const leadLink = `#character-${encodeURIComponent(lead.id)}`;
  byId('featured').innerHTML = `<div class="section-heading"><h2>Most Popular</h2></div>
    <article class="featured-story">
      <a href="${leadLink}" aria-label="Read ${esc(lead.name)} profile">${portrait(lead)}</a>
      <div class="featured-copy"><p class="eyebrow">Most-chatted story · ${lead.messages.toLocaleString('en-US')} messages</p>
      <h3>${esc(lead.name)}</h3><p>${esc(lead.description)}</p>
      <a class="button button-primary" href="${leadLink}">Open this story ↗</a></div>
    </article>
    <details class="popular-more"><summary>See the rest of the top six</summary>
    <div class="character-grid">${other.map(characterCard).join('')}</div></details>`;
}

byId('progress-grid').innerHTML = characters.filter(entry => entry.inProgress).map(characterCard).join('');

byId('world-grid').innerHTML = [...worlds].filter(([, entries]) => entries.length).map(([world, entries]) =>
  `<a class="world-card" href="#world/${encodeURIComponent(world)}">${portrait(entries[0], 'world-art')}<h3>${esc(world)}</h3>
    <span>${entries.length} ${entries.length === 1 ? 'profile' : 'profiles'} ↗</span></a>`
).join('');

byId('updates-list').innerHTML = updates.map(update =>
  `<article class="update-entry"><div class="update-date">${esc(update.date)}<br><span>${esc(update.category)}</span></div>
    <div><h3>${esc(update.title)}</h3><p>${esc(update.text)}</p></div><span class="update-star">✧</span></article>`
).join('');

const toggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.navigation');
toggle.addEventListener('click', () => {
  const open = navigation.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) {
    navigation.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

renderCollection();
renderRoute();
window.addEventListener('hashchange', renderRoute);

byId('shelf').addEventListener('click', () => {
  byId('clear').click();
  savedOnly.checked = true;
  renderCollection();
});

// Render a repeating 16-bar miniature locally. Playback begins only on request.
function waltz() {
  const rate = 22050, beat = 0.58;
  const tune = [74,77,81,83,81,77,76,72,69,72,76,79,77,74,72,70,74,77,76,73,69,73,76,81,
                86,81,77,83,81,77,79,76,72,76,79,84,82,77,74,76,73,69,74,77,81,74,0,0];
  const chords = [[50,57,65],[43,58,62],[48,55,64],[45,60,64],[46,53,62],[43,58,62],[45,57,64],[45,61,64],
                  [50,57,65],[43,58,62],[48,55,64],[48,60,64],[46,53,62],[45,57,64],[50,57,65],[50,57,65]];
  const samples = new Float32Array(Math.ceil(rate * beat * tune.length));
  function bell(key,start,gain) {
    const omega = 2*Math.PI*440*2**((key-69)/12);
    for(let i=0;i<rate*2.5;i++){
      const t=i/rate;
      samples[(Math.floor(start*beat*rate)+i)%samples.length] += gain*Math.min(1,t*90)*Math.exp(-3*t)*(Math.sin(omega*t)+0.18*Math.sin(omega*t*3.01));
    }
  }
  tune.forEach((key,i)=>{
    if(key) bell(key,i,.28);
    bell(chords[Math.floor(i/3)][i%3],i,.15);
  });
  const bytes=new ArrayBuffer(44+samples.length*2), view=new DataView(bytes);
  const word=(offset,value)=>view.setUint32(offset,value,true);
  new Uint8Array(bytes).set(new TextEncoder().encode('RIFF    WAVEfmt '));
  word(4,bytes.byteLength-8); word(16,16); word(20,65537); word(24,rate);
  word(28,rate*2); word(32,1048578); word(36,0x61746164); word(40,samples.length*2);
  samples.forEach((v,i)=>view.setInt16(44+2*i,v*32767,true));
  return URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));
}
document.querySelector('#music audio').src = waltz();

const unlock = byId('unlock');
if (allowed) {
  unlock.textContent = 'Hide adult stories';
  byId('notice').textContent = 'Adult stories are visible in this tab.';
  byId('mature-grid').innerHTML = archive.filter(mature).map(characterCard).join('');
}
unlock.onclick = () => {
  try {
    sessionStorage.setItem('nyx-adult', allowed ? 'no' : 'yes');
    history.replaceState(null, '', '#restricted');
    location.reload();
  } catch {
    byId('notice').textContent = 'Enable session storage to change this preference.';
  }
};

const album = byId('album');
const viewer = byId('viewer');
const portraits = archive.filter(c => c.image);
addOptions(album, [...worlds].filter(([,list])=>list.some(c=>c.image)).map(([name])=>name));
let page = 0;
function showAlbum() {
  const list = album.value ? worlds.get(album.value).filter(c=>c.image) : portraits;
  const pages = Math.ceil(list.length / 6);
  byId('page-count').textContent = (page+1) + ' / ' + pages;
  byId('prev').disabled = !page;
  byId('next').disabled = page+1 >= pages;
  byId('plates').replaceChildren(...list.slice(page*6,page*6+6).map(c=>{
    const button = document.createElement('button');
    button.innerHTML = portrait(c) + '<span>' + esc(c.name) + '</span>';
    button.onclick = () => {
      const art = viewer.querySelector('img');
      art.src = c.image;
      art.alt = c.name;
      byId('caption').textContent = c.name + ' · Read profile ↗';
      byId('caption').href = '#character-' + encodeURIComponent(c.id);
      viewer.showModal();
    };
    return button;
  }));
}
album.onchange = () => { page=0; showAlbum(); };
byId('prev').onclick = () => { page--; showAlbum(); };
byId('next').onclick = () => { page++; showAlbum(); };
window.addEventListener('hashchange',()=>viewer.close());
showAlbum();

const letter = byId('letter');
function draft() {
  const data = new FormData(letter);
  const title = data.get('kind') + (data.get('subject').trim() ? ' · '+data.get('subject').trim() : '');
  return {title, body:data.get('idea').trim()};
}
letter.oninput = () => { byId('receipt').textContent=''; };
letter.onsubmit = event => {
  event.preventDefault();
  const request = draft();
  if (!request.body) {
    byId('receipt').textContent='Please add your idea.';
    return;
  }
  window.open('https://github.com/houseofnyxx/houseofnyx/issues/new?' + new URLSearchParams(request), '_blank','noopener,noreferrer');
};
byId('copy').onclick = async () => {
  const {title,body} = draft();
  if (!body) return letter.elements.idea.focus();
  try {
    await navigator.clipboard.writeText(title+'\n\n'+body);
    byId('receipt').textContent='Draft copied.';
  } catch {
    letter.elements.idea.select();
    byId('receipt').textContent='Copy the selected text.';
  }
};
