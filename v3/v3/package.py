from pathlib import Path
import base64,json,re
root=Path(__file__).resolve().parent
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
html=html.replace('<script src="effects.js"></script>','<script>'+(root/'effects.js').read_text()+'</script>').replace('<script src="app.js"></script>','<script>const icons='+json.dumps(icons)+';'+js+'</script>')
for name in ["frames.js","motion.js"]:
 html=html.replace('<script src="'+name+'"></script>','<script>'+(root/name).read_text()+'</script>')
(root.parent/'八时岛V3.html').write_text(html)
