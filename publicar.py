"""Incrementa automáticamente el número de versión al preparar una publicación.
Ejecuta una vez por actualización: python publicar.py
No sube archivos al hosting; reemplázalos allí después de ejecutarlo.
"""
from pathlib import Path
import re, json, zipfile
root=Path(__file__).resolve().parent
version=root/'version.json'; data=json.loads(version.read_text()); n=int(data['version'])+1
html=root/'index.html'; text=html.read_text(); text=re.sub(r'const GAME_VERSION=\d+;',f'const GAME_VERSION={n};',text);text=re.sub(r'(<div id="gameVersion" aria-label="Versión">)v\d+',rf'\g<1>v{n}',text);html.write_text(text)
sw=root/'sw.js'; sw.write_text(re.sub(r"const CACHE='evolved-app-v\d+'",f"const CACHE='evolved-app-v{n}'",sw.read_text()));data['version']=n;version.write_text(json.dumps(data,ensure_ascii=False));
files=['NOVEDADES.md','database.rules.json','FIREBASE.md','Dockerfile','.dockerignore','compose.yaml','SERVIDOR.md','index.html','overworld.js','firebase-config.js','firebase-arena.js','firebase-party.js','friends.js','battle.js','items.js','fishing.js','journal.js','alba70.css','vault.js','horizon.js','frontier.js','cycle.js','pc.js','settings.js','menus.js','alba.css','friends.css','arena.py','test_frontier.js','test_arena.py','test_exploration.py','.gitignore','interiors.js','interiors.css','soundtrack.js','manifest.webmanifest','sw.js','icon-192.png','icon-512.png','icon-maskable.png','icon.svg','version.json','server.py','requirements.txt','LEEME.txt','publicar.py']
with zipfile.ZipFile(root.parent/'Pokemon_Evolved_Web.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in files:z.write(root/f,f)
print(f'Publicación v{n} preparada. Sube los archivos al alojamiento.')
