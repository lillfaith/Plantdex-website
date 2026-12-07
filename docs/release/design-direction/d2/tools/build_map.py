from d2lib import *
import re
md=open(os.path.join(D2,'system','d2-system.md')).read()
rows=[l.strip('|').split('|') for l in md.split('\n') if l.startswith('| ') and not l.startswith('| Feature') and not l.startswith('|---')]
t=''.join('<tr><td><b>%s</b></td><td>%s</td><td>%s</td><td>%s</td></tr>'%tuple(c.strip() for c in r[:3])+('' ) if False else '<tr><td><b>%s</b></td><td>%s</td><td>%s</td></tr>'%tuple(c.strip() for c in r[:3]) for r in rows)
css='''.d2-screen{height:auto;overflow:visible;background:#fbf4e4;color:#2a1450;padding:30px 16px 30px}.d2-mock{color:#54417a}h1{font:600 26px/1.1 Fraunces;margin-bottom:8px}p{font:500 14px/1.4 Outfit;color:#54417a;margin:6px 0}
table{border-collapse:collapse;width:100%;font:500 13px/1.3 Outfit}td,th{border-bottom:1px solid #d9c9a4;padding:7px 4px;text-align:left;vertical-align:top}th{color:#54417a}'''
b='<h1>Destination mapping</h1><p>Five tabs plus the avatar. Nothing removed. Taps counted from app open.</p><table><tr><th>Feature</th><th>Lives in</th><th>Taps</th></tr>'+t+'</table><h1 style="margin-top:20px">Future "World" (not built)</h1><p>A World tab would hold Garden (default segment), Atlas and Research as segments. Tab count stays five; routes do not change; only the tab label and default segment move. Explore keeps Learn and Seasons.</p>'
write('destination-mapping',page(b,css,title='mapping')); render([('destination-mapping',390,844,True)])
