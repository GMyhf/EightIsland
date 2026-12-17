from pathlib import Path
import base64,json,re,sys
root=Path(__file__).resolve().parent
out=sys.argv[1] if len(sys.argv)>1 else '八时岛V3-draft.html'
html=(root/'index.html').read_text(encoding='utf-8')

def sub(text,old,new,what):
    if old not in text:raise SystemExit('package: 模板里找不到 '+what)
    return text.replace(old,new)

art={p.name:p for p in (root/'art').iterdir() if p.is_file()}
missing=sorted(set(re.findall(r'art/([\w.-]+)',html))-set(art))
if missing:raise SystemExit('package: art 里缺少 '+', '.join(missing))

css=(root/'style.css').read_text(encoding='utf-8')
css=sub(css,'@import "sprites.css";',(root/'sprites.css').read_text(encoding='utf-8'),'sprites.css 的 @import')
html=sub(html,'<link rel="stylesheet" href="style.css">','<style>'+css+'</style>','style.css 的 link')

data={}
for name,p in art.items():
    typ='svg+xml' if p.suffix=='.svg' else p.suffix[1:]
    data[name]='data:image/'+typ+';base64,'+base64.b64encode(p.read_bytes()).decode()
icons={p.stem:data[p.name] for p in art.values() if p.stem in ['star','moon','fish-icon']}
# 一次扫描替换：逐个 replace 会重新扫描已插入的 base64，理论上可能命中后面的文件名。
html=re.sub(r'art/([\w.-]+)',lambda m:data[m.group(1)],html)

js=(root/'app.js').read_text(encoding='utf-8')
js=sub(js,"""src="art/'+id+'.svg\"""","""src="'+icons[id]+'\"""",'app.js 的图标引用')
for name in ['effects.js','frames.js','motion.js','growth.js']:
    html=sub(html,'<script src="'+name+'"></script>','<script>'+(root/name).read_text(encoding='utf-8')+'</script>',name)
html=sub(html,'<script src="app.js"></script>','<script>const icons='+json.dumps(icons)+';'+js+'</script>','app.js 的 script 标签')

target=root.parent/out
with open(target,'w',encoding='utf-8',newline='') as f:f.write(html)
print(target)
