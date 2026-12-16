(() => {
 'use strict';
 const {$,$$}={ $:(s,r=document)=>r.querySelector(s), $$:(s,r=document)=>[...r.querySelectorAll(s)]};
 const C=window.NyxCore, published=C.normalize(window.NYX_CONTENT);
 let content=C.clone(published),category='all',kind='all',savedOnly=false,studioType='home',editingId='',dirty=false,removed=null,isDraft=false;
 let adultConfirmed=false;
 try{adultConfirmed=sessionStorage.getItem('houseofnyx-adult-confirmed')==='yes'}catch{}
 const publicContent=()=>C.publicContent(content);
 const storageKey='houseofnyx-creator-draft-v1',favoriteKey='house-of-nyx-favorites';
 let saved=[];try{const v=JSON.parse(localStorage.getItem(favoriteKey)||'[]');if(Array.isArray(v))saved=v.filter(x=>typeof x==='string')}catch{}
 const form=$('#studio-form'),status=$('#studio-status');let toastTimer;
 const labels={setting:{modern:'Modern affairs',fantasy:'Courts of magic',supernatural:'Otherworldly lovers',fandom:'Historical'},connection:{strangers:'Strangers',established:'Established relationship',history:'Shared history',open:'Open-ended'},intensity:{gentle:'A quiet longing',tangled:'Tangled loyalties',devastating:'Break my heart'}};
 const kindName=s=>s.kind==='character'?'Character':'Scenario';
 const stageNames={'Shelved':'Shelved (hidden)','In progress':'Being written','Draft':'An idea unfortunately occurred','Coming soon':'Coming soon','On hold':'Being difficult','Finished':'Escaped the drafts'};
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
 function button(text,cls,fn){const n=el('button',cls,text);n.type='button';if(fn)n.addEventListener('click',fn);return n}
 function link(text,url,cls,external=false){const n=el('a',cls,text);n.href=url;if(external){n.target='_blank';n.rel='noopener noreferrer'}return n}
 function img(src,alt,cls){const n=el('img',cls);n.src=C.safeUrl(src,true);n.alt=alt;n.loading='lazy';return n}
 function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4000)}
 function cricket(){const messages=content.home.cricketMessages.length?content.home.cricketMessages:['Editor unavailable. Try again after his nap.'];toast(messages[Math.floor(Math.random()*messages.length)])}
 function storyLink(s){return '#story/'+encodeURIComponent(s.id)}
 function worldLink(w){return '#world/'+encodeURIComponent(w.id)}
 function cover(item,extra=''){const theme=C.THEMES.includes(item.theme)?item.theme:'romance';const n=el('div',`world-cover cover-${theme} ${extra}`);n.setAttribute('aria-hidden','true');if(C.safeUrl(item.image,true)){n.classList.add('has-image');if(item.artworkLayout==='poster'){n.classList.add('poster-art');if(C.ARTWORK_RATIOS.includes(item.artworkRatio))n.style.aspectRatio=item.artworkRatio;}n.style.backgroundImage=`url(${JSON.stringify(C.safeUrl(item.image,true))})`}n.append(el('span','cover-sigil',theme==='manor'?'☾':'✧'),el('span','cover-title',item.coverTitle||item.title));if(item.coverNote||item.atmosphere)n.append(el('span','cover-note',item.coverNote||item.atmosphere));return n}
 function tags(items){const n=el('div','detail-tags');items.forEach(t=>n.append(el('span','',t)));return n}
 function save(id){saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];try{localStorage.setItem(favoriteKey,JSON.stringify(saved))}catch{toast('Favorites are available for this visit; this browser could not store them.')}renderStories();if(location.hash==='#adult'&&adultConfirmed)renderAdult();if(location.hash==='#world/anime'){const folder=content.collections.find(w=>w.id==='anime');if(folder)renderAnime(folder)}$$('[data-save-id]').forEach(b=>{const on=saved.includes(b.dataset.saveId);b.textContent=on?'★ Saved':'☆ Save story';b.setAttribute('aria-pressed',String(on))})}
 function popularity(s,compact=false){
  if(!s.highlight&&!s.chatMilestone)return null;
  const box=el('div','story-popularity'+(compact?' is-compact':''));
  if(!compact&&s.highlight)box.append(el('span','popularity-label',s.highlight));
  if(s.chatMilestone)box.append(el('strong','',s.chatMilestone));
  if(s.statsNote){box.title=s.statsNote;if(!compact)box.append(el('small','',s.statsNote))}
  return box;
 }
 function websiteSection(item){
  if(!C.safeUrl(item.websiteUrl))return null;
  const box=el('section','companion-site');const copy=el('div');
  copy.append(el('p','eyebrow','There’s more to this world'),el('h2','',item.websiteTitle||'Explore the companion website'));
  if(item.websiteDescription)copy.append(el('p','',item.websiteDescription));
  box.append(copy,link('Visit the companion website ↗',C.safeUrl(item.websiteUrl),'button',true));return box;
 }
 function portrait(s){
   if(!C.safeUrl(s.image,true))return cover(s);
   const frame=$('#portrait-template').content.firstElementChild.cloneNode(true);
   $('.glass',frame).append(img(s.image,''));
   return frame;
 }
 function card(s){const article=el('article','world-card');const a=link('',storyLink(s),'world-open');a.setAttribute('aria-label',`Explore ${s.title}`);a.append(portrait(s));const info=el('div','world-info');const badge=popularity(s,true);if(badge)info.append(badge);const top=el('div','world-heading');top.append(el('h3','',s.title),el('span','','→'));info.append(el('span','entry-kind',kindName(s)),top,el('p','world-subtitle',s.subtitle),el('p','card-hook',s.description));const t=el('div','world-tags');s.tags.slice(0,3).forEach(x=>t.append(el('span','',x)));info.append(t);a.append(info);const b=button(saved.includes(s.id)?'★':'☆','card-save',()=>save(s.id));b.setAttribute('aria-label',`${saved.includes(s.id)?'Unsave':'Save'} ${s.title}`);b.setAttribute('aria-pressed',String(saved.includes(s.id)));article.append(a,b);return article}
 const tagFilter=$('#nyx-tag'), sortFilter=$('#nyx-sort');
 for(const input of [tagFilter,sortFilter])input.onchange=renderStories;
 function renderStories(){
 const selected=tagFilter.value;
 const tags=[...new Set(C.mainStories(content).flatMap(s=>s.tags))].sort();
 tagFilter.replaceChildren(new Option('All tropes and genres',''),...tags.map(t=>new Option(t,t)));
 tagFilter.value=tags.includes(selected)?selected:'';
 const total=content.worlds.reduce((sum,s)=>sum+Number((s.chatMilestone||'').replace(/[^0-9]/g,'')),0);
 $('#totals').textContent=content.worlds.length+' bots including 18+  ·  '+total.toLocaleString('en-US')+' messages';
 const list=C.mainStories(content).filter(s=>C.matches(s,{query:$('#collection-search').value,kind,category,saved:savedOnly?saved:null})).filter(s=>!tagFilter.value||s.tags.includes(tagFilter.value));
 const score=s=>Number((s.chatMilestone||'').replace(/[^0-9]/g,''));
 if(sortFilter.value==='popular')list.sort((a,b)=>score(b)-score(a));
 if(sortFilter.value==='name')list.sort((a,b)=>a.title.localeCompare(b.title));
 $('#world-grid').replaceChildren(...list.map(card));$('#result-count').textContent=`${list.length} ${list.length===1?'story':'stories'} ${savedOnly?'on your saved shelf':'in the archive'}`;$('#empty-state').hidden=!!list.length;$('#empty-message').textContent=savedOnly?'No saved stories match. Tap a heart on a story to keep it on your shelf.':'Nothing. Try another word or clear your filters.';$('#saved-filter').textContent=`☆ Saved${C.mainStories(content).filter(s=>saved.includes(s.id)).length?' · '+C.mainStories(content).filter(s=>saved.includes(s.id)).length:''}`}
 function renderFeatured(){const s=C.mainStories(content).find(s=>s.id===content.home.featuredId);$('#featured').hidden=!s;if(!s)return;const a=link('',storyLink(s),'featured-art');a.append(portrait(s));a.setAttribute('aria-label',`Explore featured story ${s.title}`);const n=el('div','featured-copy');const badge=popularity(s);if(badge)n.append(badge);n.append(el('p','eyebrow',kindName(s)+' · '+s.subtitle),el('h2','',s.title),el('p','',s.description));if(content.home.featuredNote)n.append(el('p','handwritten',content.home.featuredNote));n.append(link('Open this story →',storyLink(s),'button button-pink'));$('#featured-story').replaceChildren(a,n)}
 function renderCollections(){const cards=publicContent().collections.filter(w=>C.onMain(w)&&(w.id==='anime'||publicContent().worlds.some(s=>s.worldId===w.id))).map(w=>{const n=link('',worldLink(w),'collection-door theme-'+w.theme);n.append(cover(w),el('h3','',w.title),el('p','',w.subtitle));const count=(w.id==='anime'?C.animeStories(content):publicContent().worlds.filter(s=>s.worldId===w.id)).length;n.append(el('span','door-count',`${count} ${count===1?'story':'stories'} · ${w.id==='anime'?'Open folder':'Enter this world'} →`));return n});$('#collection-grid').replaceChildren(...cards);if(!cards.length)$('#collection-grid').append(el('p','','New worlds are taking shape at the desk.'))}
 function noteCard(n){const a=el('article','manuscript world-card');
 if(n.image){
   const frame=portrait(n);
   const image=$('img',frame);
   if(image)image.alt=n.id==='ansel'?'A golden eye and embroidered eyepatch':n.id==='morryn'?'A raven offering a silver bracelet at a rain-streaked window':n.title;
   frame.removeAttribute('aria-hidden');
   a.append(frame);
 }
 const initials=n.id==='ansel'?'A.':n.title.trim().split(/\s+/).map(word=>word[0].toUpperCase()+'.').join('');
 a.append(el('h3','',initials));
 return a;
 }
 function renderNotes(){const notes=publicContent().notes.filter(n=>n.status!=='Shelved'&&C.onMain(n)&&!content.worlds.some(s=>s.id===n.storyId&&!C.onMain(s)));const live=notes.filter(n=>n.status!=='Finished'),done=notes.filter(n=>n.status==='Finished');$('#desk-notes').replaceChildren(...live.map(noteCard));if(!live.length)$('#desk-notes').append(el('p','desk-empty','Murphy is guarding the next manuscript.'));$('#released-notes').replaceChildren();if(done.length)$('#released-notes').append(el('h3','released-heading','Escaped the drafts'),...done.map(noteCard))}
 function renderComfort(){
  const grid=$('#comfort-grid');grid.replaceChildren();
  const picks=publicContent().comfort;
  if(!picks.length){
   const empty=el('div','comfort-empty');
   const heart=el('span','comfort-heart','♡');heart.setAttribute('aria-hidden','true');
   empty.append(heart,el('h3','','A place by the fire'),el('p','','I’m choosing a few favorites for this shelf.'),el('span','comfort-signature','with love, Nyx'));
   grid.append(empty);return;
  }
  picks.forEach(pick=>{
   const card=el('article','comfort-card');
   if(pick.image){const art=img(pick.image,'Cover for '+pick.title,'comfort-art');art.addEventListener('error',()=>{art.hidden=true},{once:true});card.append(art)}
   const copy=el('div','comfort-copy');copy.append(el('h3','',pick.title));
   const credit=el('p','comfort-byline');credit.append('by ');
   credit.append(pick.creatorUrl?link(pick.creator,C.safeUrl(pick.creatorUrl),'comfort-creator',true):el('span','',pick.creator));copy.append(credit);
   if(pick.note){const note=el('div','comfort-note');note.append(el('span','','In the margin'),el('p','',pick.note));copy.append(note)}
   const actions=el('div','comfort-links');const bot=link('Visit this bot',C.safeUrl(pick.url),'button',true);bot.setAttribute('aria-label','Visit '+pick.title+' by '+pick.creator);actions.append(bot);
   if(pick.creatorUrl)actions.append(link('Meet the creator',C.safeUrl(pick.creatorUrl),'text-link',true));
   copy.append(actions);card.append(copy);grid.append(card);
  });
 }
 function renderMusic(){
  const home=content.home,playlist=C.spotifyPlaylist(home.spotifyUrl),slot=$('#spotify-player');
  $('#music-title').textContent=home.spotifyTitle||'The soundtrack';
  $('#music-note').textContent=home.spotifyNote||'A little music for the worlds in my head.';
  const open=$('#spotify-open');open.hidden=!playlist;$('.music-fallback').hidden=!playlist;
  if(playlist)open.href=playlist.url;
  const next=playlist?.embedUrl||'';
  if(slot.dataset.source===next)return;
  slot.dataset.source=next;slot.replaceChildren();
  if(!playlist){const player=el('audio');player.src=waltz();player.controls=true;player.loop=true;player.setAttribute('aria-label','The Conservatory Waltz');slot.append(player);return}
  const frame=el('iframe','spotify-embed');frame.title='Spotify playlist — '+(home.spotifyTitle||'Nyx’s soundtrack');frame.src=next;frame.width='100%';frame.height='352';frame.loading='lazy';frame.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;slot.append(frame);
 }
 function renderGraveyard(){
   const docket=$('#docket-list');
   docket.replaceChildren(...content.graveyard.slice(0,3).map(g=>{
     const entry=el('details','');
     const heading=el('summary','');
     heading.append(el('small','',g.verdict),el('span','',g.title));
     entry.append(heading,el('p','',g.cause));
     return entry;
   }));
   if(!docket.childElementCount)docket.textContent='No dispatches yet.';
   $('#graveyard-list').replaceChildren(...content.graveyard.map(g=>{const n=el('article','gravestone');n.append(el('span','grave-cross','✧'),el('h3','',g.title),el('p','',g.cause),el('small','',g.verdict));return n}));if(!content.graveyard.length)$('#graveyard-list').append(el('p','','No dispatches yet.'))}
 function render(){$('#juni-note').textContent=content.home.note;$('#about-text').textContent=content.about;$$('.profile-link').forEach(a=>a.href=C.safeUrl(content.profileUrl));$$('.fictionlab-link').forEach(a=>{const url=C.safeUrl(content.fictionLabUrl);a.hidden=!url;if(url)a.href=url;else a.removeAttribute('href')});renderStories();renderCollections();renderFeatured();renderNotes();renderComfort();window.NyxRequests.render(publicContent(),isDraft);renderMusic();renderGraveyard();$('#draft-banner').hidden=!isDraft;route(false)}
 function loreSection(items){if(!items?.length)return null;const section=el('section','lore-section');section.append(el('p','eyebrow','A note in the margin'),el('h2','','From the chronicles'));items.forEach(x=>{const d=el('details','lore-note');d.append(el('summary','',(x.spoiler?'Spoiler · ':'')+x.title),el('p','',x.text));section.append(d)});return section}
 function launch(s){return link(s.url?'Open this bot on DJAI →':'Browse my DJAI profile →',C.safeUrl(s.url)||C.safeUrl(content.profileUrl),'button button-pink',true)}
 function share(s){const u=new URL(location.href);u.hash=storyLink(s);navigator.clipboard?.writeText(u.href).then(()=>toast('Story link copied ♡')).catch(()=>toast('Copy the address in your browser to share this story.'))||toast('Copy the address in your browser to share this story.')}
 function margins(story) {
   const section=el('section','community-panel margins');
   section.setAttribute('aria-labelledby','margin-title');
   section.innerHTML=`
     <p class="eyebrow">✦ Reader comments</p>
     <h2 id="margin-title">Notes in the Margins</h2>
     <div class="margin-list" aria-live="polite"></div>
     <form method="post">
       <label>Pen name (optional)<input name="alias" maxlength="48" placeholder="Anonymous" autocomplete="off"></label>
       <label>Leave a comment<textarea name="note" required maxlength="1500" rows="4" placeholder="Which moment stayed with you?"></textarea></label>
       <p>Nyx reviews comments before publication. Your pen name and comment may appear here. Please keep private details out of your note.</p>
       <button class="button button-pink" type="submit">Send for review</button>
       <p role="status"></p>
     </form>`;
   const list=section.querySelector('.margin-list');
   // Only manually approved entries belong in comments.json. Never copy raw inbox data.
   fetch('comments.json',{cache:'no-cache'}).then(r=>r.json()).then(rows=>{
     const notes=rows.filter(row=>row.storyId===story.id && typeof row.comment==='string' && row.comment.trim());
     if(!notes.length) list.textContent='No comments yet. Be the first to leave a note.';
     for(const note of notes){
       const entry=el('article','margin-entry');
       entry.append(el('strong','',note.penName||'Anonymous'),el('p','',note.comment));
       list.append(entry);
     }
   }).catch(()=>{list.textContent='Comments could not be loaded. Try refreshing the page.'});
   const form=section.querySelector('form'), status=form.querySelector('[role=status]');
   const send=form.querySelector('button'), endpoint=C.requestEndpoint(content.home.requestEndpoint);
   if(!endpoint){send.disabled=true;status.textContent='Submissions are closed.'}
   form.onsubmit=async event=>{
     event.preventDefault();
     if(!endpoint||send.disabled)return;
     const comment=form.elements.note.value.trim();
     if(!comment){status.textContent='Please write a comment first.';return}
     const penName=form.elements.alias.value.trim()||'Anonymous';
     const data={subject:'Reader comment — '+story.title,storyId:story.id,story:story.title,
       page:new URL(storyLink(story),location.href).href,penName,comment};
     send.disabled=true;
     form.elements.note.readOnly=form.elements.alias.readOnly=true;
     status.textContent='Sending…';
     const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
     try{
       const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data),signal:controller.signal});
       if(!response.ok)throw Error();
       form.reset();
       status.textContent='Sent to Nyx for review. Your note will appear here if approved.';
     }catch{
       status.textContent='Delivery could not be confirmed. Copy your note or try again.';
     }finally{
       clearTimeout(timer);
       send.disabled=false;
       form.elements.note.readOnly=form.elements.alias.readOnly=false;
     }
   };
   return section;
 }
 function renderStory(s){const view=$('#detail-view');view.className='detail-view theme-'+(s.theme||'romance');const parent=content.collections.find(w=>w.id===s.worldId);const bread=el('nav','story-breadcrumb');bread.setAttribute('aria-label','Story breadcrumb');bread.append(link(C.isAdult(s,content)?'← Back to After dark':s.shelf==='anime'?'← Back to Anime':'← Back to Nyx’s study',C.isAdult(s,content)?'#adult':s.shelf==='anime'?'#world/anime':'#collection','text-link'));if(parent)bread.append(link(parent.title+' →',worldLink(parent),'text-link'));const hero=el('header','story-hero');hero.append(portrait(s));const info=el('div','story-intro');const badge=popularity(s);if(badge)info.append(badge);info.append(el('p','eyebrow',kindName(s)+' · '+s.subtitle),el('h1','',s.title),el('p','story-premise',s.description),tags(s.tags));const actions=el('div','story-actions');const b=button(saved.includes(s.id)?'★ Saved':'☆ Save story','button',()=>save(s.id));b.dataset.saveId=s.id;b.setAttribute('aria-pressed',String(saved.includes(s.id)));actions.append(launch(s));if(C.safeUrl(s.websiteUrl))actions.append(link('Visit their website ↗',C.safeUrl(s.websiteUrl),'button',true));if(content.gallery.some(p=>p.storyId===s.id))actions.append(link('View photo album →','#gallery/'+encodeURIComponent(s.id),'text-link'));actions.append(b,button('Copy story link','text-link',()=>share(s)));info.append(actions);if(!s.url)info.append(el('p','detail-footnote','This entry links to Nyx’s creator profile; an individual bot link has not been added.'));hero.append(info);view.replaceChildren(bread,hero);
 const body=el('div','story-body');const role=el('section','role-note');role.append(el('p','eyebrow','Your place in the story'),el('h2','',s.kind==='character'?'What binds you?':'Whose part will you play?'),el('p','',s.playerRole||'Read the opening scene on DJAI to see where you enter the tale.'));body.append(role);
 if(s.complications.length){const c=el('section','complications');c.append(el('p','eyebrow','A warning, between friends'),el('h2','','The complications'));const list=el('ul');s.complications.forEach(t=>list.append(el('li','',t)));c.append(list);body.append(c)}
 const companion=websiteSection(s);if(companion)body.append(companion);
 if(s.cast.length){const c=el('section','cast-section');c.append(el('p','eyebrow','Names worth remembering'),el('h2','','Meet the cast'));const grid=el('div','cast-grid');s.cast.forEach(p=>{const card=el('article','cast-card');if(p.image)card.append(img(p.image,p.name));else card.append(el('span','cast-monogram',p.name.charAt(0)));const d=el('div');d.append(el('h3','',p.name),el('p','',p.role));card.append(d);grid.append(card)});c.append(grid);body.append(c)}
 if(s.starts.length){const c=el('section','starts-section');c.append(el('p','eyebrow','Choose your first scene'),el('h2','','Opening previews'));s.starts.forEach((st,i)=>{const n=el('article','start-card');n.append(el('span','eyebrow',String(i+1).padStart(2,'0')),el('h3','',st.title),el('p','',st.text));if(st.url||s.url)n.append(link('Read the opening on DJAI →',C.safeUrl(st.url)||C.safeUrl(s.url),'text-link',true));c.append(n)});body.append(c)}
 const lore=loreSection(s.lore);if(lore)body.append(lore);body.append(margins(s));const related=(C.isAdult(s,content)?content:publicContent()).worlds.filter(x=>x.id!==s.id&&s.worldId&&x.worldId===s.worldId);if(related.length){const n=el('section','related');n.append(el('h2','','Elsewhere in this realm'));const grid=el('div','world-grid');grid.append(...related.map(card));n.append(grid);body.append(n)}view.append(body);document.title=s.title+' · House of Nyx';}
 function renderAnime(folder){
  const view=$('#detail-view');view.className='detail-view theme-'+folder.theme;
  const head=el('header','world-entrance anime-entrance');
  head.append(el('p','eyebrow','Filed under: anime obsessions'),el('h1','',folder.title),el('p','entrance-subtitle',folder.subtitle),el('p','world-description',folder.description));
  if(C.safeUrl(folder.folderUrl))head.append(link('Open my anime folder on DJAI ↗',C.safeUrl(folder.folderUrl),'button',true));
  const body=el('section','story-body anime-folder');body.setAttribute('aria-label','Anime bots');const stories=C.animeStories(content);
  body.append(el('p','eyebrow',`${stories.length} stories · One very specific problem`));
  const grid=el('div','world-grid');grid.append(...stories.map(card));body.append(grid);
  view.replaceChildren(link('← Back to Nyx’s study','#collection','text-link world-return'),head,body);document.title='Anime · House of Nyx';
 }
 function renderWorld(w){if(w.id==='anime'){renderAnime(w);return}const view=$('#detail-view');view.className='detail-view theme-'+w.theme;const bread=link(w.shelf==='anime'?'← Back to Anime':'← Back to Nyx’s study',w.shelf==='anime'?'#world/anime':'#worlds','text-link world-return');const head=el('header','world-entrance');head.append(cover(w,'world-landscape'),el('p','eyebrow',w.atmosphere||'A world by Nyx'),el('h1','',w.title),el('p','entrance-subtitle',w.subtitle),el('p','world-description',w.description));const body=el('div','story-body');const companion=websiteSection(w);if(companion)body.append(companion);const list=(C.isAdult(w,content)?content:publicContent()).worlds.filter(s=>s.worldId===w.id);const section=el('section');section.append(el('p','eyebrow','Find your way in'),el('h2','','Stories from this world'));const grid=el('div','world-grid');grid.append(...list.map(card));section.append(grid);if(!list.length)section.append(el('p','','A new story is taking shape. Visit the desk for updates.'));body.append(section);const lore=loreSection(w.lore);if(lore)body.append(lore);view.replaceChildren(bread,head,body);document.title=w.title+' · House of Nyx';}
 function renderAdultGate(){
  const view=$('#detail-view');
  view.className='detail-view adult-view';
  const panel=el('section','adult-gate');
  panel.append(el('p','eyebrow','Adults only · 18+'),el('h1','','After dark'),
   el('p','adult-intro','There are books I keep under lock and key.'),
   el('p','','This section contains NSFW bots and adult themes. You must be 18 or older to enter.'));
  const actions=el('div','adult-actions');
  actions.append(button('Yes, I’m 18 or older','button button-pink',()=>{
   adultConfirmed=true;
   try{sessionStorage.setItem('houseofnyx-adult-confirmed','yes')}catch{}
   route();
  }),link('Take me back','#home','button'));
  panel.append(actions,el('p','adult-small','Your choice is remembered for this tab’s session.'));
  view.replaceChildren(panel);
  document.title='Adults only · House of Nyx';
 }
 function renderAdult(){
  const view=$('#detail-view');view.className='detail-view adult-view';
  const header=el('header','adult-heading');
  header.append(el('p','eyebrow','18+ collection'),el('h1','','After dark'),el('p','','A private collection for the hours after midnight.'));
  const stories=content.worlds.filter(s=>C.isAdult(s,content)),grid=el('div','world-grid');
  grid.append(...stories.map(card));
  if(!stories.length)grid.append(el('p','adult-empty','This shelf is being stocked. Come back soon ♡'));
  const leave=button('Leave & reset age check','text-link',()=>{
   adultConfirmed=false;
   try{sessionStorage.removeItem('houseofnyx-adult-confirmed')}catch{}
   location.hash='#home';
  });
  view.replaceChildren(link('← Back to Nyx’s study','#home','text-link'),header,grid,leave);
  document.title='After dark · House of Nyx';
 }
 function route(focus=true){
  const detail=$('#detail-view');let path='';
  try{path=decodeURIComponent(location.hash.slice(1))}catch{}
 const aliases={'archive':'collection','in-progress':'desk','restricted':'adult','updates':'desk','character-haisan':'story/heisan'};
 const nextPath=(path.startsWith('character-')&&content.notes.some(n=>n.id===path.slice(10))?'desk':'')||aliases[path]||path.replace(/^character-/,'story/').replace(/^world\/(.*)$/,(_,name)=>'world/'+name.toLowerCase().replaceAll(' ','-'));
 if(nextPath!==path){location.replace('#'+nextPath);return}
  const match=path.match(/^(story|world|gallery)\/(.+)$/);
  const type=match?.[1],id=match?.[2];
  const entry=(type==='world'?content.collections:content.worlds).find(x=>x.id===id);
  const isGallery=path==='gallery'||type==='gallery';
  const isAdultRoute=path==='adult'||!!(entry&&C.isAdult(entry,content));
  if(path==='adult'||isGallery||match){
   $('#home-view').hidden=true;detail.hidden=false;
   if(isAdultRoute&&!adultConfirmed)renderAdultGate();
   else if(path==='adult')renderAdult();
   else if(isGallery){
    const galleryContent=isAdultRoute?{...content,gallery:content.gallery.filter(p=>p.storyId===id)}:publicContent();
    window.NyxGallery.render(galleryContent,id||'');
   }else if(entry){
    type==='story'?renderStory(entry):renderWorld(entry);
   }else{
    detail.className='detail-view';
    detail.replaceChildren(el('h1','','A page is missing.'),el('p','','Even Sir Murphy has lost the scent.'),link('Back to the collection','#collection','button'));
    document.title='Story not found · House of Nyx';
   }
   if(focus){window.scrollTo({top:0,left:0,behavior:'instant'});detail.focus({preventScroll:true})}
  }else{
   $('#home-view').hidden=false;detail.hidden=true;
   // Remove the previous gated page's images when returning to the study.
   detail.replaceChildren();
   document.title='House of Nyx · The Story Archive';
   if(focus){const target=document.getElementById(path||'home');target?.scrollIntoView({behavior:'instant'});target?.focus({preventScroll:true})}
  }
 }
 window.addEventListener('hashchange',()=>route());
 function randomStory(){const pool=C.mainStories(content);if(!pool.length){toast('Murphy is waiting for the first story.');return}const s=pool[Math.floor(Math.random()*pool.length)];$$('dialog[open]').forEach(d=>d.close());toast('Sir Murphy has chosen '+s.title+'. All appeals must be made in biscuits.');location.hash=storyLink(s)}
 $$('[data-random]').forEach(b=>b.addEventListener('click',randomStory));$$('[data-cricket]').forEach(b=>b.addEventListener('click',cricket));$('#collection-search').addEventListener('input',renderStories);
 $$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.filter;$$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderStories()}));$$('[data-kind]').forEach(b=>b.addEventListener('click',()=>{kind=b.dataset.kind;$$('[data-kind]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderStories()}));$('#saved-filter').addEventListener('click',e=>{savedOnly=!savedOnly;e.currentTarget.setAttribute('aria-pressed',String(savedOnly));renderStories()});$('#clear-search').addEventListener('click',()=>{kind=category='all';tagFilter.value=sortFilter.value='';savedOnly=false;$('#collection-search').value='';$$('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind==='all')));$$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter==='all')));$('#saved-filter').setAttribute('aria-pressed','false');renderStories()});
 $$('dialog').forEach(d=>{$('.dialog-close',d).addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()})});$('#open-graveyard').addEventListener('click',()=>$('#graveyard-dialog').showModal());$('#copy-discord').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(content.profileUrl);$('#copy-status').textContent='DJAI profile copied ♡'}catch{$('#copy-status').textContent=content.profileUrl}});
 function moodQuestions(){Object.entries(labels).forEach(([key,opts],i)=>{const field=el('fieldset','mood-question');field.append(el('legend','',`${i+1}. ${['Where shall we begin?','What lies between you?','How dearly should it cost you?'][i]}`));const choices={any:'Leave it open',...opts};Object.entries(choices).forEach(([value,label])=>{const wrap=el('label','mood-choice'),input=el('input');input.type='radio';input.name=key;input.value=value;input.checked=value==='any';wrap.append(input,el('span','',label));field.append(wrap)});$('#mood-questions').append(field)})}
 moodQuestions();$('#open-mood').addEventListener('click',()=>$('#mood-dialog').showModal());$('#reset-mood').addEventListener('click',()=>{$('#mood-form').reset();$('#mood-results').replaceChildren()});$('#mood-form').addEventListener('submit',e=>{e.preventDefault();const choices=Object.fromEntries(new FormData(e.currentTarget));const result=C.recommend(C.mainStories(content),choices);const out=$('#mood-results');out.replaceChildren(el('h3','',result.results.length?(result.exact?'Your matches, under seal':'Other tales that might tempt you'):'No match on this shelf yet.'));out.append(el('p','',result.exact?'These stories match every preference you selected.':result.results.length?'These are partial matches. The matched preferences are listed below; try leaving an answer open for more options.':'Try leaving one answer open, or let Murphy choose.'));result.results.forEach(r=>{const n=link('',storyLink(r.story),'mood-result');n.append(el('strong','',r.story.title),el('span','',r.matched.length?'Matches: '+r.matched.map(k=>labels[k][choices[k]]).join(' · '):'An open invitation from the collection.'),el('p','',r.story.description));n.addEventListener('click',()=>$('#mood-dialog').close());out.append(n)});out.append(button('Let Murphy choose 🐾','text-link',randomStory))});
 // The Creator desk edits browser-local drafts only. Publication remains a content.js export.
 const typeOptions=[['character','Character'],['scenario','Scenario']];
 const moodOptions=k=>[['','Not specified'],...Object.entries(labels[k])];
 const fields={
 home:[['note','A note from Nyx','textarea'],['featuredId','Featured story','stories'],['featuredNote','Your note about this story','textarea'],['cricketMessages','Murphy’s messages (one per line)','lines'],['about','About you','textarea'],['profileUrl','DJAI creator profile','url'],['fictionLabUrl','FictionLab creator profile','url'],['discord','Discord handle','text'],['spotifyTitle','Spotify section title','text'],['spotifyNote','A note about the music','textarea'],['spotifyUrl','Spotify playlist link','url'],['requestStatus','Scene request status','select',[['open','Open'],['selective','Selectively accepting'],['paused','Catching up']]],['requestEndpoint','Formspree submission endpoint (public form ID, never an API key)','url'],['requestFormUrl','Hosted private form link (Tally / Google Form instead)','url']],
 worlds:[['adult','18+ section (requires age confirmation)','checkbox'],['shelf','Display location','select',[['','Main collection'],['anime','Anime folder only']]],['title','Story title','text',true],['subtitle','Subtitle / fandom','text'],['description','The premise','textarea',true],['kind','Entry type','select',typeOptions],['category','Category','select',[['original','Original'],['fandom','Historical'],['fantasy','Fantasy']]],['worldId','Belongs to a world','collections'],['image','Cover artwork','image'],['theme','Atmosphere','select',C.THEMES.map(t=>[t,t[0].toUpperCase()+t.slice(1)])],['coverTitle','Lettering on the cover','text'],['coverNote','Short cover note','text'],['url','Direct DJAI bot link','url'],['highlight','Story highlight','text'],['chatMilestone','Chat milestone (for example, 54k chats)','text'],['statsNote','When the chat count was updated','text'],['websiteUrl','Companion website link','url'],['websiteTitle','Companion website heading','text'],['websiteDescription','About the companion website','textarea'],['tags','Tags (separated by commas)','tags'],['playerRole','Your place in the story','textarea'],['complications','Complications (one per line)','lines'],['moodSetting','Mood picker: setting','select',moodOptions('setting')],['moodConnection','Mood picker: connection','select',moodOptions('connection')],['moodIntensity','Mood picker: intensity','select',moodOptions('intensity')]],
 collections:[['adult','18+ world (includes all its stories)','checkbox'],['shelf','Display location','select',[['','Main world directory'],['anime','Anime folder only']]],['folderUrl','DJAI folder link (Anime folder)','url'],['title','World title','text',true],['websiteUrl','Companion website link','url'],['websiteTitle','Companion website heading','text'],['websiteDescription','About the companion website','textarea'],['subtitle','Subtitle','text'],['description','About this world','textarea',true],['atmosphere','A line to set the scene','text'],['image','World artwork','image'],['theme','Atmosphere','select',C.THEMES.map(t=>[t,t[0].toUpperCase()+t.slice(1)])]],
 gallery:[['title','Photo title','text',true],['storyId','Character / scenario album (optional)','stories'],['image','Photo file or image URL','image',true],['alt','Describe the image (for screen readers)','textarea',true],['caption','Caption / scene note','textarea']],
 comfort:[['title','Bot title','text',true],['creator','Creator name / handle','text',true],['url','Original bot link','url',true],['creatorUrl','Creator profile link','url'],['note','Your note about this favorite','textarea'],['image','Cover artwork (optional)','image']],
 notes:[['title','Project title','text',true],['subtitle','A short label','text'],['description','Your note','textarea',true],['status','Project status','select',Object.entries(stageNames)],['image','Preview artwork','image'],['storyId','Linked story','stories'],['url','Other preview link','url']],
 graveyard:[['title','Dispatch title','text',true],['cause','Update','textarea',true],['verdict','Date','textarea',true]]
 };
 const repeaterDefs={cast:{title:'Cast',add:'Add a character',fields:[['name','Name'],['role','Role / short introduction','textarea'],['image','Portrait','image']]},starts:{title:'Opening previews',add:'Add an opening',fields:[['title','Opening title'],['text','Spoiler-free preview','textarea'],['url','Direct opening link (optional)','url']]},lore:{title:'Lore notes',add:'Add a lore note',fields:[['title','Title'],['text','Lore','textarea'],['spoiler','Hide behind a spoiler label','checkbox']]}};
 function control(def,value,container){const [name,title,type='text',extra]=def;const wrap=el('label','editor-label');wrap.append(el('span','',title));let input;if(['select','stories','collections'].includes(type)){input=el('select');let options=type==='select'?extra:[['','None'],...content[type==='stories'?'worlds':'collections'].filter(s=>adultConfirmed||!C.isAdult(s,content)).map(s=>[s.id,s.title])];if(value&&!options.some(o=>o[0]===value))options=[...options,[value,value+' (unlisted)']];options.forEach(([v,t])=>{const o=el('option','',t);o.value=v;input.append(o)})}else if(['textarea','lines'].includes(type)){input=el('textarea');input.rows=3;input.maxLength=10000}else{input=el('input');input.type=type==='checkbox'?'checkbox':type==='url'?'url':'text';input.maxLength=type==='image'||type==='url'?2000:200}input.name=name;if(type==='checkbox')input.checked=!!value;else input.value=Array.isArray(value)?value.join(type==='tags'?', ':'\n'):value??'';if(extra===true)input.required=true;if(type==='image')input.placeholder='assets/your-art.webp or an https:// image URL';if(type==='url')input.placeholder='https://…';wrap.append(input);container.append(wrap);return input}
 function addRepeaterRow(key,data={}){const group=$(`[data-repeater="${key}"]`),row=el('fieldset','repeat-row');row.dataset.row=key;const def=repeaterDefs[key];row.append(el('legend','',key==='cast'?'Character':key==='starts'?'Opening':'Lore note'));def.fields.forEach(d=>control(d,data[d[0]],row));row.append(button('Remove this '+(key==='cast'?'character':key==='starts'?'opening':'note'),'text-link remove-repeat',()=>{row.remove();dirty=true}));group.append(row)}
 function repeaters(item){const keys=studioType==='worlds'?['cast','starts','lore']:studioType==='collections'?['lore']:[];keys.forEach(key=>{const area=el('section','editor-repeater');area.append(el('h3','',repeaterDefs[key].title));const group=el('div');group.dataset.repeater=key;area.append(group,button(repeaterDefs[key].add,'button',()=>{addRepeaterRow(key);dirty=true}));$('#studio-fields').append(area);(item[key]||[]).forEach(row=>addRepeaterRow(key,row))})}
 function askDiscard(){return !dirty||window.confirm('Leave these unsaved form edits? Your last saved browser draft will stay intact.')}
 function studioList(){$('#studio-list').replaceChildren();$('#new-entry').hidden=studioType==='home';if(studioType==='home')return;content[studioType].filter(item=>adultConfirmed||!C.isAdult(item,content)).forEach(item=>{const group=el('span','entry-group');const choose=button(item.title,'entry-select',()=>{if(askDiscard())fillForm(item)});choose.setAttribute('aria-pressed',String(item.id===editingId));const remove=button('×','entry-delete',()=>{if(!askDiscard())return;removed=C.clone(content);content[studioType]=content[studioType].filter(x=>x.id!==item.id);if(studioType==='collections')content.worlds.forEach(s=>{if(s.worldId===item.id)s.worldId=''});if(studioType==='worlds'){content.gallery.forEach(p=>{if(p.storyId===item.id)p.storyId=''});content.notes.forEach(n=>{if(n.storyId===item.id)n.storyId=''});if(content.home.featuredId===item.id)content.home.featuredId=''}saveDraft('Entry removed from this draft. Undo is available below.');$('#undo-delete').hidden=false;fillForm()});remove.setAttribute('aria-label','Remove '+item.title+' from browser draft');group.append(choose,remove);$('#studio-list').append(group)})}
 function fillForm(item){dirty=false;item=item||(studioType==='home'?{...content.home,about:content.about,profileUrl:content.profileUrl,fictionLabUrl:content.fictionLabUrl,discord:content.discord}:{});editingId=item.id||'';$('#studio-fields').replaceChildren();const values={kind:'scenario',category:'original',theme:'romance',status:'Draft',...item,moodSetting:item.moods?.setting||'',moodConnection:item.moods?.connection||'',moodIntensity:item.moods?.intensity||''};fields[studioType].forEach(d=>control(d,values[d[0]],$('#studio-fields')));repeaters(item);studioList()}
 function collectRepeater(key){return $$(`[data-row="${key}"]`,form).map(row=>{const item={};repeaterDefs[key].fields.forEach(([name,,type])=>{const input=$(`[name="${name}"]`,row);item[name]=type==='checkbox'?input.checked:input.value.trim()});return item})}
 function saveDraft(message='Draft saved in this browser. Export when you’re ready to publish.'){isDraft=true;try{localStorage.setItem(storageKey,JSON.stringify(content));status.textContent=message}catch{status.textContent='Browser storage is unavailable. Export now to keep this draft.'}render()}
 form.addEventListener('input',()=>{dirty=true});form.addEventListener('change',()=>{dirty=true});form.addEventListener('submit',e=>{e.preventDefault();const candidate=C.clone(content);const current=studioType==='home'?{...candidate.home}:candidate[studioType].find(x=>x.id===editingId)||{};const item={...current};for(const [name,,type] of fields[studioType]){const field=$(`[name="${name}"]`,form);const value=field.value.trim();item[name]=type==='checkbox'?field.checked:type==='tags'?value.split(',').map(s=>s.trim()).filter(Boolean):type==='lines'?value.split('\n').map(s=>s.trim()).filter(Boolean):value;if((type==='url'&&value&&!C.safeUrl(value))||(type==='image'&&value&&!C.safeUrl(value,true))){status.textContent='Use an https:// link, or an assets/ filename for artwork.';field.focus();return}}
 if(studioType==='home'&&item.requestEndpoint&&!C.requestEndpoint(item.requestEndpoint)){status.textContent='Use your Formspree submission URL: https://formspree.io/f/FORM_ID (not an API key).';$('[name="requestEndpoint"]',form).focus();return}
 if(studioType==='home'&&item.spotifyUrl){const playlist=C.spotifyPlaylist(item.spotifyUrl);if(!playlist){status.textContent='Paste a Spotify playlist link: https://open.spotify.com/playlist/…';$('[name="spotifyUrl"]',form).focus();return}item.spotifyUrl=playlist.url}
 if(studioType==='home'){['about','profileUrl','fictionLabUrl','discord'].forEach(k=>{candidate[k]=item[k];delete item[k]});candidate.home=item}else{item.id=editingId||`entry-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;if(studioType==='worlds'){item.moods={setting:item.moodSetting,connection:item.moodConnection,intensity:item.moodIntensity};delete item.moodSetting;delete item.moodConnection;delete item.moodIntensity;item.cast=collectRepeater('cast');item.starts=collectRepeater('starts');item.lore=collectRepeater('lore')}if(studioType==='collections')item.lore=collectRepeater('lore');const index=candidate[studioType].findIndex(x=>x.id===item.id);if(index<0)candidate[studioType].push(item);else candidate[studioType][index]=item}
 if(!C.valid(candidate)){status.textContent='Check the required fields and links. Keep titles under 100 characters and check that the artwork path and album are valid.';return}content=C.normalize(candidate);dirty=false;saveDraft();fillForm(studioType==='home'?undefined:item)});
 let studioOpened=false;
 function loadDraft(){try{const raw=localStorage.getItem(storageKey);if(raw){content=C.normalize(JSON.parse(raw));isDraft=true;render();status.textContent='Loaded your saved browser draft.'}else status.textContent='No saved draft in this browser yet.'}catch{status.textContent='The saved draft could not be read. Published content is still available.'}fillForm()}
 $('#open-studio').addEventListener('click',()=>{
 if(!adultConfirmed&&content.worlds.some(s=>C.isAdult(s,content))){
  location.hash='#adult';toast('Confirm you’re 18 or older, then open Creator desk.');return;
 }
 if(!studioOpened){loadDraft();studioOpened=true}else if(!dirty)fillForm(studioType==='home'?undefined:content[studioType].find(x=>x.id===editingId));$('#studio-dialog').showModal()});$$('[data-studio]').forEach(b=>b.addEventListener('click',()=>{if(!askDiscard())return;studioType=b.dataset.studio;$$('[data-studio]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));fillForm()}));$('#new-entry').addEventListener('click',()=>{if(askDiscard()){fillForm();$('[name="title"]',form)?.focus()}});
 function publishedPreview(){if(!askDiscard())return;content=C.clone(published);isDraft=false;dirty=false;render();fillForm();status.textContent='Showing published content. Your saved browser draft is still available.'}
 $('#preview-published').addEventListener('click',publishedPreview);$('#draft-return').addEventListener('click',publishedPreview);$('#restore-draft').addEventListener('click',()=>{if(askDiscard())loadDraft()});$('#undo-delete').addEventListener('click',()=>{if(!removed||!askDiscard())return;content=removed;removed=null;$('#undo-delete').hidden=true;saveDraft('Removal undone.');fillForm()});
 function download(name,text,type){const u=URL.createObjectURL(new Blob([text],{type}));const a=link('',u);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 function exportReady(){if(dirty){status.textContent='Save your form edits before exporting.';return false}return true}
 $('#export-content').addEventListener('click',()=>{if(!exportReady())return;download('content.js','/* Published House of Nyx content. */\nwindow.NYX_CONTENT = '+JSON.stringify(content,null,2)+';\n','text/javascript');status.textContent='Exported content.js. Replace that file in your GitHub repository to publish.'});$('#export-json').addEventListener('click',()=>{if(exportReady())download('houseofnyx-content.json',JSON.stringify(content,null,2),'application/json')});
 $('#import-content').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;if(!askDiscard()){e.target.value='';return}try{if(file.size>2_000_000)throw Error();const incoming=C.normalize(JSON.parse(await file.text()));content=incoming;dirty=false;saveDraft('Imported and saved this browser draft. Export content.js when ready to publish.');fillForm()}catch{status.textContent='Could not import that file. Choose a valid House of Nyx JSON backup under 2 MB.'}e.target.value=''});
 render();
})();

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
