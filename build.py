# Сборка сайта: python3 build.py
#   public/index.html — версия для сервера (банк задач грузится с /api/bank с учётом подписки)
#   preview.html      — автономная версия для превью (банк встроен, есть демо-режим PRO)
import hashlib, json, os, subprocess, sys
from urllib.parse import quote
D = os.path.dirname(os.path.abspath(__file__))
subprocess.run([sys.executable, os.path.join(D, 'bank', 'build_bank.py')], check=True)
page = open(os.path.join(D, 'src', 'page.html'), encoding='utf-8').read()
gens = open(os.path.join(D, 'src', 'gens.js'), encoding='utf-8').read()
gens += '\n' + open(os.path.join(D, 'src', 'gens8.js'), encoding='utf-8').read()
gens += '\n' + open(os.path.join(D, 'src', 'figlib.js'), encoding='utf-8').read()
gens += '\n' + open(os.path.join(D, 'src', 'gens2.js'), encoding='utf-8').read()
icons = json.load(open(os.path.join(D, 'assets', 'icons.json'), encoding='utf-8'))
trainer = open(os.path.join(D, 'src', 'vendor', 'motion-12.23.26.js'), encoding='utf-8').read() + ';\n' + 'const ARS_ICONS=' + json.dumps(icons, ensure_ascii=False) + ';\n'
trainer += '\n'.join(open(os.path.join(D, 'src', f), encoding='utf-8').read() for f in ('icons.js', 'solutions.js', 'discovery-data.js', 'discovery-core.js', 'state.js', 'dialogs.js', 'drafts.js', 'error-coach.js', 'cube-view.js', 'practice.js', 'atelier.js', 'insights.js', 'detail.js', 'trainer.js', 'hints.js', 'extras.js', 'prep.js', 'srs.js', 'steps.js', 'discovery.js', 'labs.js', 'viral.js', 'tg.js', 'theory.js', 'game.js', 'author.js', 'pages.js', 'metrics.js', 'studio.js', 'world-loader.js', 'hero-graph.js', 'crystal.js', 'signet.js'))
# конспекты PDF (собираются отдельно: node theory/make.js)
_tf = os.path.join(D, 'public', 'theory', 'index.json')
THEORY = json.load(open(_tf, encoding='utf-8')) if os.path.exists(_tf) else []
_sf = os.path.join(D, 'public', 'theory', 'spravka.json')  # справочные материалы: python3 theory/restyle.py
THEORY += json.load(open(_sf, encoding='utf-8')) if os.path.exists(_sf) else []
# Version links by content so WebViews don't reopen an outdated handout.
topics = {}
for catalog in ('index','spravka'):
    with open(os.path.join(D, 'theory', catalog + '-topics.json'), encoding='utf8') as stream:
        topics.update(json.load(stream))
for item in THEORY:
    item['topics'] = topics[item['file']]
    assert len(item['topics']) == item['pages'], item['file']
    with open(os.path.join(D, 'public', 'theory', item['file']), 'rb') as pdf:
        item['version'] = hashlib.sha256(pdf.read()).hexdigest()[:12]
trainer = 'window.ARS_THEORY=' + json.dumps(THEORY, ensure_ascii=False) + ';\n' + trainer
bank = json.load(open(os.path.join(D, 'bank', 'bank.json'), encoding='utf-8'))
skin = open(os.path.join(D, 'src', 'skin.css'), encoding='utf-8').read()
skin += '\n' + open(os.path.join(D, 'src', 'brand.css'), encoding='utf-8').read()
skin += '\n' + open(os.path.join(D, 'src', 'discovery.css'), encoding='utf-8').read()
skin += '\n' + open(os.path.join(D, 'src', 'world.css'), encoding='utf-8').read()
skin += '\n' + open(os.path.join(D, 'src', 'tide.css'), encoding='utf-8').read()
skin += '\n' + open(os.path.join(D, 'src', 'atelier.css'), encoding='utf-8').read()
skin += '\n' + open(os.path.join(D, 'src', 'recall.css'), encoding='utf-8').read()
skin += '\n' + open(os.path.join(D, 'src', 'formula-sessions.css'), encoding='utf-8').read()
page = page.replace('%%FORMULA_SESSIONS%%', open(os.path.join(D, 'src', 'formula-sessions.js'), encoding='utf-8').read())
page = page.replace('%%RECALL%%', open(os.path.join(D, 'src', 'recall.js'), encoding='utf-8').read())
skin += '\n' + open(os.path.join(D, 'src', 'prep.css'), encoding='utf-8').read()
skin += '\n' + open(os.path.join(D, 'src', 'insights.css'), encoding='utf-8').read()
skin += '\n' + open(os.path.join(D, 'src', 'detail.css'), encoding='utf-8').read()
coin = open(os.path.join(D, 'assets', 'arsik.svg'), encoding='utf-8').read()
skin = skin.replace('%%ARSIK_COIN%%', quote(coin, safe=''))
mark = open(os.path.join(D, 'assets', 'brand-mark.svg'), encoding='utf-8').read()
skin = skin.replace('%%BRAND_MARK%%', quote(mark, safe=''))
for name, path in icons.items():
    page = page.replace('%%ICON:' + name + '%%', '<svg class="ars-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + path + '</svg>')
page = page.replace('%%GENS%%', gens).replace('%%TRAINER%%', trainer).replace('%%SKIN%%', skin)

embed = '<script>window.BANK_EMBED=' + json.dumps(bank, ensure_ascii=False).replace('</', '<\\/') + ';</script>'

HEAD = '''<!doctype html>
<html lang="ru" class="no-mentor no-photo">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Arsinus — подготовка к ЕГЭ по профильной математике: тренажёр по всем 19 номерам, пробники с таймером 3:55, 3D-сечения и бесконечные аналоги задач.">
<meta name="theme-color" content="#0b1020">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Arsinus">
<!-- заставки при запуске установленного приложения на iPhone/iPad -->
<link rel="apple-touch-startup-image" media="screen and (device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/splash/splash-1320x2868.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/splash/splash-1206x2622.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/splash/splash-1290x2796.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/splash/splash-1179x2556.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/splash/splash-1284x2778.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/splash/splash-1170x2532.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/splash/splash-1125x2436.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/splash/splash-1242x2688.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/splash/splash-828x1792.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/splash/splash-1242x2208.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/splash/splash-750x1334.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/splash/splash-640x1136.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/splash/splash-2048x2732.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/splash/splash-1668x2388.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 820px) and (device-height: 1180px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/splash/splash-1640x2360.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 834px) and (device-height: 1112px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/splash/splash-1668x2224.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 810px) and (device-height: 1080px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/splash/splash-1620x2160.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 768px) and (device-height: 1024px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/splash/splash-1536x2048.png">
<link rel="apple-touch-startup-image" media="screen and (device-width: 744px) and (device-height: 1133px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/splash/splash-1488x2266.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Arsinus">
<meta property="og:title" content="Arsinus — профильная математика, которую можно покрутить">
<meta property="og:description" content="Тренажёр ЕГЭ по номерам, пробники 3:55, 3D-сечения и бесконечные аналоги. Бесплатно.">
<meta property="og:url" content="https://arsmath.ru/">
<link rel="icon" href="data:image/svg+xml,%%FAVICON%%">
'''
with open(os.path.join(D, 'assets', 'favicon.svg'), encoding='utf-8') as favicon:
    HEAD = HEAD.replace('%%FAVICON%%', quote(favicon.read(), safe=''))
def full(body, head=None):
    i = body.index('<header>')
    return (head or HEAD) + body[:i] + '</head>\n<body>\n' + body[i:] + '\n</body>\n</html>\n'
# на сервере MathJax отдаётся со своего домена (не зависит от CDN и работает офлайн в приложении)
MJ_CDN = 'https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg.js'
assert MJ_CDN in page
open(os.path.join(D, 'public', 'index.html'), 'w', encoding='utf-8').write(full(page.replace('%%BANK%%', '').replace(MJ_CDN, '/vendor/mathjax/tex-svg.js')))
open(os.path.join(D, 'preview.html'), 'w', encoding='utf-8').write(full(page.replace('%%BANK%%', embed)))
# генераторы задач отдельным файлом — для видео-генератора в админке
open(os.path.join(D, 'public', 'gens.js'), 'w', encoding='utf-8').write(gens)
# service worker: версия кэша меняется вместе с содержимым сайта
ver = hashlib.sha1(open(os.path.join(D, 'public', 'index.html'), 'rb').read()).hexdigest()[:10]
sw = open(os.path.join(D, 'src', 'sw.js'), encoding='utf-8').read().replace('%%VERSION%%', ver)
open(os.path.join(D, 'public', 'sw.js'), 'w', encoding='utf-8').write(sw)

# ---- docs/: статическая версия для GitHub Pages и Telegram Mini App ----
# без сервера: банк встроен, PRO за игровые сигмы, вход/денежная оплата/пуши скрыты (src/tg.js)
# имя бота (без @) — чтобы ссылки на дуэли открывали мини-приложение: TG_BOT=arsinus_bot python3 build.py
import re, shutil
_bf = os.path.join(D, 'tg-bot.txt')
TG_BOT = os.environ.get('TG_BOT') or (open(_bf, encoding='utf-8').read() if os.path.exists(_bf) else '')
TG_BOT = re.sub(r'[^A-Za-z0-9_]', '', TG_BOT)
_cf = os.path.join(D, 'tg-channel.txt')
TG_CH = re.sub(r'[^A-Za-z0-9_]', '', os.environ.get('TG_CHANNEL') or (open(_cf, encoding='utf-8').read() if os.path.exists(_cf) else ''))
# адрес проверки подписки (Cloudflare Worker, см. cloudflare/worker.js): TG_CHECK=https://… или tg-check.txt
_kf = os.path.join(D, 'tg-check.txt')
TG_CHECK = (os.environ.get('TG_CHECK') or (open(_kf, encoding='utf-8').read() if os.path.exists(_kf) else '')).strip()
if not re.match(r'^https://[A-Za-z0-9.-]+(/[A-Za-z0-9._/-]*)?$', TG_CHECK): TG_CHECK = ''
# об авторе — для рекламного блока (author.json)
_af = os.path.join(D, 'author.json')
AUTHOR = json.load(open(_af, encoding='utf-8')) if os.path.exists(_af) else {}
_ph = AUTHOR.get('photo') or ''  # фото: файл рядом с author.json (копируется в docs/) или https-ссылка
if AUTHOR.get('ava') and not os.path.exists(os.path.join(D, AUTHOR['ava'])): AUTHOR['ava'] = ''
if _ph and not _ph.startswith('http'): AUTHOR['photo'] = os.path.basename(_ph) if os.path.exists(os.path.join(D, _ph)) else ''
DOCS = os.path.join(D, 'docs')
head = re.sub(r'<link rel="(manifest|apple-touch-icon|apple-touch-startup-image)"[^>]*>\n', '', HEAD)
head = head.replace('<html lang="ru" class="no-mentor no-photo">','<html lang="ru" class="static no-mentor no-photo">')
head = head.replace('<head>', '<head><script>' + open(os.path.join(D, 'src', 'boot-check.js'), encoding='utf-8').read() + '</script>')
head = head.replace('<meta name="viewport"', '<script src="https://telegram.org/js/telegram-web-app.js"></script>\n<script>window.ARS_TG=%s;</script>\n<meta name="viewport"' % json.dumps({'bot': TG_BOT, 'channel': TG_CH, 'check': TG_CHECK, 'author': AUTHOR}, ensure_ascii=False).replace('</', '<\\/'))
# Keep pinch zoom available. Inputs stay at least 16px to prevent automatic zoom.
head = head.replace('</head>', '<style>html{touch-action:manipulation;-webkit-text-size-adjust:100%}input,select,textarea{font-size:max(16px,1em)}</style>\n</head>', 1) if '</head>' in head else head + '<style>html{touch-action:manipulation;-webkit-text-size-adjust:100%}input,select,textarea{font-size:max(16px,1em)}</style>\n'
if os.path.isdir(DOCS): shutil.rmtree(DOCS)
os.makedirs(DOCS)
shutil.copytree(os.path.join(D, 'public', 'vendor'), os.path.join(DOCS, 'vendor'))
open(os.path.join(DOCS, '.nojekyll'), 'w').close()
if os.path.isdir(os.path.join(D, 'public', 'theory')): shutil.copytree(os.path.join(D, 'public', 'theory'), os.path.join(DOCS, 'theory'))
if _ph and not _ph.startswith('http') and os.path.exists(os.path.join(D, _ph)): shutil.copy(os.path.join(D, _ph), os.path.join(DOCS, os.path.basename(_ph)))
_av = AUTHOR.get('ava') or ''  # квадратная аватарка для кружков
if _av and os.path.exists(os.path.join(D, _av)): shutil.copy(os.path.join(D, _av), os.path.join(DOCS, os.path.basename(_av)))
teacher = open(os.path.join(D, 'src', 'teacher.html'), encoding='utf-8').read()
open(os.path.join(DOCS, 'teacher.html'), 'w', encoding='utf-8').write(teacher.replace('%%TEACHER_URL%%', TG_CHECK.rstrip('/') + '/teacher'))
import base64, gzip
from pathlib import Path
if not TG_CHECK or not TG_BOT: raise ValueError('Missing Telegram release settings')
out = Path(D) / '.release'
out.mkdir(exist_ok=True)
app = full(page.replace('%%BANK%%', embed).replace(MJ_CDN, 'vendor/mathjax/tex-svg.js'), head)
(out / 'app.html').write_bytes(app.encode())
packed = base64.b64encode(gzip.compress(app.encode(), mtime=0)).decode('ascii')
worker = (Path(D) / 'cloudflare/worker.js').read_text(encoding='utf-8')
assert worker.count('%%PRIVATE_APP%%') == 1
(out / 'worker.mjs').write_bytes(worker.replace('%%PRIVATE_APP%%', packed).encode())
entrance = (Path(D) / 'src/entrance.html').read_text(encoding='utf-8')
(Path(DOCS) / 'index.html').write_bytes(entrance.replace('%%APP_URL%%', TG_CHECK.rstrip('/') + '/app').replace('%%BOT%%', TG_BOT).encode())
print('собрано: public/index.html, preview.html и docs/ (Telegram Mini App, бот: %s)' % (('@' + TG_BOT) if TG_BOT else 'не указан'))
