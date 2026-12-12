"""Refresh the archive from the public House of Nyx profile. Requires Playwright and Chromium."""
import json, re, os, uuid
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PROFILE = 'https://dreamjourneyai.com/profile/houseofnyx'

def fetch():
    pages = {}
    with sync_playwright() as pw:
        opts = {}
        if os.getenv('CHROME_BIN'):
            opts['executable_path'] = os.environ['CHROME_BIN']
        if os.getenv('HTTPS_PROXY'):
            opts['proxy'] = {'server':os.environ['HTTPS_PROXY']}
        browser = pw.chromium.launch(**opts)
        page = browser.new_page(ignore_https_errors=bool(os.getenv('CODEX_PROXY_CERT')))
        page.route('**/*',lambda route:route.abort() if route.request.resource_type in ('image','media','font') else route.continue_())
        def collect(response):
            if not response.url.startswith('https://dreamjourneyai.com/') or 'application/json' not in response.headers.get('content-type',''):
                return
            try:
                data = response.json()
                items = data.get('items',[])
                if items and 'messageCount' in items[0]:
                    pages[int(data['page'])] = data
            except (ValueError,TypeError,KeyError,AttributeError):
                return
        page.on('response',collect)
        main = page.goto(PROFILE,wait_until='commit',timeout=90000)
        if not main or not main.ok: raise RuntimeError('Profile unavailable')
        for raw in re.findall(r'self\.__next_f\.push\((\[1,.*?\])\)</script>',main.text()):
            chunk = json.loads(raw)[1]
            if 'messageCount' not in chunk: continue
            for found in re.finditer(r'\{"items":\[\{"id":',chunk):
                data = json.JSONDecoder().raw_decode(chunk[found.start():])[0]
                if 'messageCount' in data['items'][0]: pages[0]=data
        for _ in range(60):
            page.keyboard.press('End')
            page.wait_for_timeout(2000)
            total = re.search(r'Creations\s+([\d,]+)\s+Lorebooks',page.locator('body').inner_text())
            items = [item for key in sorted(pages) for item in pages[key]['items']]
            if total and items and len(items)==int(total[1].replace(',','')) and pages[max(pages)]['hasMore'] is False:
                return items
    raise RuntimeError('Incomplete profile. Leaving archive unchanged.')

def refresh(items):
    path=ROOT/'content.js'
    content=json.loads(path.read_text().split('=',1)[1].strip().removesuffix(';'))
    stories=content['worlds']
    known={s['url'].split('/')[-1]:s for s in stories}
    ids={str(uuid.UUID(row['id'])) for row in items}
    if not items or len(ids)!=len(items) or not set(known).issubset(ids) or len(known)!=len(stories):
        raise ValueError('Duplicate or missing creation. Review before removing any existing stories.')
    for row in items:
        uid=row['id']
        if row['visibility']!='public' or type(row['messageCount'])!=int or row['messageCount']<0 or type(row['nsfw'])!=bool:
            raise ValueError('Invalid profile entry')
        name=row['name'].strip()
        img=row['img_link']
        if not name or len(name)>100 or not img.startswith('https://imagedelivery.net/'): raise ValueError('Check portrait or title')
        image=img.removesuffix('/mobile')+'/small' if img.endswith('/mobile') else img
        if uid not in known:
            tags=[t['name'].strip() for t in row['tags']]
            world,subtitle={
                'Kai Nakamura':('contemporary','A Husband Returned'),
                'Konstantinos “Kostas” Tadros':('contemporary','Executive Protection'),
                'Týr Bloodaxe':('historical','Historical Fantasy'),
                'Crown Prince Cyprien Sorel':('','A Crown and a Witch')
            }.get(name,('',' · '.join(tags[:2]).title()))
            fantasy='fantasy' in tags
            story=dict(id='djai-'+uid,url='https://dreamjourneyai.com/app/creation/'+uid,
                subtitle=subtitle,description=row.get('introduction') or '',worldId=world,tags=tags,
                category='fandom' if world=='historical' else 'fantasy' if fantasy else 'original',
                theme='manor' if fantasy else 'lounge',kind='scenario' if row['type']=='scenario' else 'character',
                moods={'connection':'open','setting':'fantasy' if fantasy else 'modern','intensity':'tangled'})
            stories.append(story)
            known[uid]=story
            content['gallery'].append(dict(id='art-'+story['id'],storyId=story['id'],caption=subtitle))
        story=known[uid]
        old=story.get('image')
        story.update(title=name,image=image,adult=bool(story.get('adult') or row['nsfw']),chatMilestone=f"{row['messageCount']:,} messages")
        for photo in content['gallery']:
            if photo['id']=='art-'+story['id']: photo.update(image=image,title=name,alt=name)
        for pick in content['comfort']:
            if pick['url']==story['url']: pick.update(title=name,image=image,adult=story['adult'])
        for world in content['collections']:
            if old and world.get('image')==old:world['image']=image
    for world in content['collections']:
        n=sum(s['worldId']==world['id'] for s in stories)
        world['subtitle']=str(n)+(' story' if n==1 else ' stories')
    stories.sort(key=lambda s:-int(s['chatMilestone'].split()[0].replace(',','')))
    path.write_text('window.NYX_CONTENT = '+json.dumps(content,ensure_ascii=False,indent=2)+';\n')
    print(len(items),'creations,',sum(x['messageCount'] for x in items),'messages')
if __name__=='__main__':
    refresh(fetch())
