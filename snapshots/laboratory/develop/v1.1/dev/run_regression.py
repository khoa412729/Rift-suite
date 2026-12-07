from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess, sys, shutil, json
P=Path(__file__).resolve().parent.parent; out=P/'qa'/'regression';out.mkdir(parents=True,exist_ok=True);H=P/'Rift_Laboratory_v1_1_preview.html'
def run(f):
 with (out/(f.stem+'.log')).open('w') as log:
  r=subprocess.run([sys.executable,str(f)],stdout=log,stderr=subprocess.STDOUT)
 (out/(f.stem+'.status')).write_text(str(r.returncode)+'\n');print(f.name,r.returncode,flush=True);return f.name,r.returncode
with ThreadPoolExecutor(max_workers=3) as ex:status=dict(ex.map(run,sorted((P/'dev'/'regression').glob('qa*.py'))))
(out/'status.json').write_text(json.dumps(status,indent=2));sys.exit(int(any(status.values())))
