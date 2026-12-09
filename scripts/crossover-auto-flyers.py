#!/usr/bin/env python3
"""Crossover celebrant flyers, automatic.

Every run:
  1. Finds tickets with no flyer yet (event_tickets.flyer_path is null).
  2. Makes a person flyer with the Codex CLI (ChatGPT image edit) from the
     template, pastes a REAL QR code over the AI-drawn one, saves it under
     public/images/events/crossover/celebrants/<slug>.jpg.
  3. Uploads it to the chat-attachments bucket and posts it as Joshua in the
     "Overcomers Global Network" group and the "Crossover Congratulations" room.
  4. Marks the ticket done (flyer_path).
  5. If anyone was new: remakes the list flyer (celebrants-list.jpg) with every
     name; posts the list to the rooms each time the count reaches a multiple
     of 8. Commits and pushes the repo so the site has the pictures.

Secrets: nothing on disk. The Supabase management token comes from the macOS
keychain ("Supabase CLI"); the service key is fetched from the management API.

Run by launchd every 10 min: ~/Library/LaunchAgents/com.ogn.crossover-flyers.plist
Log: ~/Library/Logs/crossover-flyers.log
Options: --dry-run (make pictures, post nothing, mark nothing)
"""
import json, os, re, subprocess, sys, time, urllib.request, shutil, tempfile, fcntl

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECT = 'ljmzujrzdhwmvvapajlr'
SUPA = f'https://{PROJECT}.supabase.co'
JOSHUA = 'c0a99901-d555-4fe1-99b9-a60d4352d127'
ROOMS = ['6ff2b473-142f-4eb3-9d9b-6e44bd545ed6',   # Overcomers Global Network
         '0c0c42ad-9b9f-48c5-9cef-21f86d4fecb1']   # Crossover Congratulations
TPL_DIR = os.path.join(REPO, 'public/images/events/crossover/templates')
OUT_DIR = os.path.join(REPO, 'public/images/events/crossover/celebrants')
LIST_OUT = os.path.join(REPO, 'public/images/events/crossover/celebrants-list.jpg')
FIX_QR = os.path.join(REPO, 'scripts/crossover-flyer-fix-qr.py')
DRY = '--dry-run' in sys.argv
LOCK = os.path.expanduser('~/Library/Logs/crossover-flyers.lock')

def log(*a):
    print(time.strftime('%Y-%m-%d %H:%M:%S'), *a, flush=True)

def keychain_token():
    return subprocess.run(['security', 'find-generic-password', '-s', 'Supabase CLI', '-a', 'supabase', '-w'],
                          capture_output=True, text=True, check=True).stdout.strip()

def mgmt(path, data=None):
    req = urllib.request.Request('https://api.supabase.com' + path,
                                 data=json.dumps(data).encode() if data is not None else None,
                                 method='POST' if data is not None else 'GET',
                                 headers={'Authorization': 'Bearer ' + TOKEN, 'Content-Type': 'application/json'})
    return json.loads(urllib.request.urlopen(req, timeout=120).read())

def sql(q):
    return mgmt(f'/v1/projects/{PROJECT}/database/query', {'query': q})

def service_key():
    for k in mgmt(f'/v1/projects/{PROJECT}/api-keys?reveal=true'):
        if k.get('name') == 'service_role':
            return k['api_key']
    raise SystemExit('no service_role key')

def slugify(name):
    return re.sub(r'[^a-z0-9]+', '-', re.sub(r'\band\b', ' ', name.lower())).strip('-')

def pretty_name(name):
    return re.sub(r'\s+', ' ', re.sub(r'\band\b', '&', name.strip(), flags=re.I)).upper()

def pretty_city(city):
    c = (city or '').strip()
    return c.upper() if c else 'UNITED STATES'

def codex_edit(template, prompt, out_png):
    """Runs the Codex CLI in a clean temp folder; returns True if out_png exists."""
    work = tempfile.mkdtemp(prefix='crossover-flyer-')
    try:
        tpl = os.path.join(work, os.path.basename(template)); shutil.copy(template, tpl)
        # NOTE: -o must come after -i, or the prompt is swallowed as an image path.
        cmd = ['codex', 'exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', work,
               '-i', tpl, '-o', os.path.join(work, 'last.txt'),
               prompt + f" After it is generated, copy the output file into this directory as result.png"]
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=900, stdin=subprocess.DEVNULL)
        src = os.path.join(work, 'result.png')
        if not os.path.exists(src):
            log('codex produced no image:', r.stdout[-400:], r.stderr[-400:])
            return False
        shutil.copy(src, out_png)
        return True
    finally:
        shutil.rmtree(work, ignore_errors=True)

def person_prompt(name, city):
    return ("Use your built-in image_gen tool in EDIT mode on the attached flyer. Make an exact copy of this flyer "
            f"where the ONLY changes are: the big gold name 'AMANDA JOHNSON' becomes '{name}', and the city pill "
            f"'CLEVELAND, OHIO' becomes '{city}'. Keep every other pixel, font, color, layout, logo, QR code, photo, "
            "dates and address exactly identical. Same size 1199x1312 portrait.")

def roster_prompt(rows):
    lines = '\n'.join(f"{i+1} {n} — {c}" for i, (n, c) in enumerate(rows))
    return ("Use your built-in image_gen tool in EDIT mode on the attached flyer. Make an exact copy of this flyer "
            "where the ONLY changes are inside the REGISTERED CELEBRANTS table: remove the red 'SAMPLE' badge, and "
            f"replace the 8 sample rows with these {len(rows)} rows (same gold numbered circles, same white text style, "
            "same two columns NAME and ATTENDING FROM, rows tighter if needed so all fit in the same box):\n" + lines +
            "\nKeep every other pixel, font, color, layout, logo, QR code, photo, dates and address exactly identical. "
            "Same size 1199x1312 portrait.")

def fix_qr(png, jpg):
    subprocess.run([sys.executable, '-I', FIX_QR, png, os.path.join(TPL_DIR, 'qr.png'), jpg], check=True, capture_output=True)

def upload_and_post(jpg, body, display_name):
    size = os.path.getsize(jpg)
    with open(jpg, 'rb') as f: data = f.read()
    values = []
    for room in ROOMS:
        path = f"{room}/{JOSHUA}/{int(time.time()*1000)}-crossover-{os.path.basename(jpg)}"
        req = urllib.request.Request(f'{SUPA}/storage/v1/object/chat-attachments/{path}', data=data, method='POST',
                                     headers={'Authorization': 'Bearer ' + KEY, 'apikey': KEY, 'Content-Type': 'image/jpeg'})
        urllib.request.urlopen(req, timeout=120).read()
        values.append(f"('{room}','{JOSHUA}',$body${body}$body$,'{path}','image','{display_name}',{size})")
        time.sleep(1)
    sql("insert into chat_messages(channel_id,user_id,body,attachment_path,attachment_type,attachment_name,attachment_size) values " + ','.join(values))

def git_push(msg):
    subprocess.run(['git', '-C', REPO, 'add', 'public/images/events/crossover'], check=True)
    if subprocess.run(['git', '-C', REPO, 'diff', '--cached', '--quiet']).returncode == 0:
        return
    subprocess.run(['git', '-C', REPO, 'commit', '-q', '-m', msg + '\n\nCo-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>'], check=True)
    subprocess.run(['git', '-C', REPO, 'push', '-q', 'origin', 'main'], check=True)
    subprocess.run(['gh', 'workflow', 'run', 'deploy.yml', '--ref', 'main'], cwd=REPO, capture_output=True)

def main():
    global TOKEN, KEY
    lockf = open(LOCK, 'w')
    try:
        fcntl.flock(lockf, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        log('another run is still going; skip'); return
    TOKEN = keychain_token()
    todo = sql("select id, ticket_no, name, coalesce(city,'') city, adults, children from event_tickets "
               "where event_slug like 'crossover%' and flyer_path is null order by ticket_no")
    if not isinstance(todo, list):
        log('db error', todo); return
    if not todo:
        log('nothing new'); return
    KEY = service_key()
    os.makedirs(OUT_DIR, exist_ok=True)
    done_any = False
    for t in todo:
        slug = slugify(t['name']) or f"ticket-{t['ticket_no']}"
        png = os.path.join(OUT_DIR, slug + '.png'); jpg = os.path.join(OUT_DIR, slug + '.jpg')
        log('making flyer for', t['name'], '/', t['city'] or 'no city')
        if not codex_edit(os.path.join(TPL_DIR, 'person.webp'), person_prompt(pretty_name(t['name']), pretty_city(t['city'])), png):
            continue
        fix_qr(png, jpg); os.remove(png)
        if DRY:
            log('dry run: made', jpg); continue
        body = (f"🎉 Congratulations {t['name'].strip()}! Registered for the Crossover Service. "
                "You are entering into your Days of Plenty. God is faithful! 🙌")
        upload_and_post(jpg, body, f'crossover-{slug}.jpg')
        sql(f"update event_tickets set flyer_path='public/images/events/crossover/celebrants/{slug}.jpg' where id='{t['id']}'")
        done_any = True
        log('posted', slug)
    if not done_any:
        return
    rows = sql("select name, coalesce(city,'') city from event_tickets where event_slug like 'crossover%' order by ticket_no")
    pairs = [(re.sub(r'\band\b', '&', r['name'].strip()), (r['city'].strip() or 'United States')) for r in rows]
    log('remaking list flyer with', len(pairs), 'names')
    png = LIST_OUT[:-4] + '.png'
    if codex_edit(os.path.join(TPL_DIR, 'roster.webp'), roster_prompt(pairs), png):
        fix_qr(png, LIST_OUT); os.remove(png)
        if len(pairs) % 8 == 0:
            upload_and_post(LIST_OUT, f"🎉 {len(pairs)} registered for the Crossover Service! Congratulations to every celebrant. "
                            "You are entering into your Days of Plenty. God is faithful! 🙌 Get your free ticket: "
                            "https://overcomersglobalnetwork.com/events/crossover/", 'crossover-celebrants-list.jpg')
            log('posted list flyer at', len(pairs))
    git_push(f'Crossover: celebrant flyers ({len(pairs)} registered)')
    log('done')

if __name__ == '__main__':
    main()
