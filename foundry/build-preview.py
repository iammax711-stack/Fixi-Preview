"""Package the creator and its permitted model assets into one offline HTML file."""
from pathlib import Path
import base64,json,subprocess,mimetypes

root=Path(__file__).resolve().parent
bundle=root/'build'/'app.bundle.js'
bundle.parent.mkdir(exist_ok=True)
subprocess.run(['npm','exec','--yes','--package','esbuild@0.25.10','--','esbuild','src/app.js','--bundle','--format=esm','--target=es2022','--minify','--legal-comments=inline','--outfile='+str(bundle)],cwd=root,check=True)
assets={}
for file in sorted((root/'src/assets').rglob('*')):
    if not file.is_file() or file.suffix=='.txt':continue
    mime={'.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png'}.get(file.suffix,mimetypes.guess_type(file.name)[0]or'application/octet-stream')
    assets[str(file.relative_to(root/'src/assets'))]='data:'+mime+';base64,'+base64.b64encode(file.read_bytes()).decode()
html=(root/'index.html').read_text()
html=html.replace('<link rel="stylesheet" href="src/style.css">','<style>'+(root/'src/style.css').read_text()+'</style>')
script=bundle.read_text().replace('</script','<\\/script')
inline='<script>window.FOUNDRY_ASSETS='+json.dumps(assets,separators=(',',':'))+';</script>\n<script type="module">'+script+'</script>'
html=html.replace('<script type="module" src="src/app.js"></script>',inline)
head='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Character Foundry 0.2 — Consistency Creator</title></head><body>'
licenses='\n<!--\nThree.js license:\n'+(root/'src/vendor/three/LICENSE').read_text()+'\nQuaternius model license:\n'+(root/'src/assets/License_Standard.txt').read_text()+'\n-->\n'
out=root/'Character_Foundry_v0_2.html'
out.write_text(head+html+licenses+'</body></html>')
print(str(out),out.stat().st_size,'bytes')
