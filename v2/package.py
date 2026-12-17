from pathlib import Path
import base64,json,sys
root=Path(__file__).resolve().parent
out=sys.argv[1] if len(sys.argv)>1 else '八时岛V2.html'
html=(root/'index.html').read_text()
css=(root/'style.css').read_text().replace('@import "sprites.css";',(root/'sprites.css').read_text())
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
icons={}
for p in (root/'art').iterdir():
 typ='svg+xml' if p.suffix=='.svg' else p.suffix[1:]
 data='data:image/'+typ+';base64,'+base64.b64encode(p.read_bytes()).decode()
 if p.stem in ['star','moon','fish-icon']:icons[p.stem]=data
 else:html=html.replace('art/'+p.name,data)
js=(root/'app.js').read_text().replace("""src="art/'+id+'.svg" """.strip(),"""src="'+icons[id]+'" """.strip())
for name in ['story','scenes','effects']:
 html=html.replace('<script src="%s.js"></script>'%name,'<script>'+(root/(name+'.js')).read_text()+'</script>')
html=html.replace('<script src="app.js"></script>','<script>const icons='+json.dumps(icons)+';'+js+'</script>')
(root.parent/out).write_text(html)
print(root.parent/out)
