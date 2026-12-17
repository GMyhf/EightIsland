"""Propagate the editable JSON to both offline consumers."""
from pathlib import Path
import json
base=Path(__file__).resolve().parent
data=json.loads((base/'actions/animations.json').read_text(encoding='utf8'))
for name,a in data['clips'].items():
    assert len(a['duration'])==len(a['origin'])==len(a['rect'])
    a['cycleMs']=sum(a['duration'][i] for i in a['sequence'])
for folder in ['v3','actions']:
    (base/folder/'frames.js').write_text('const islandFrames='+json.dumps(data,indent=1)+';\n',encoding='utf8')
