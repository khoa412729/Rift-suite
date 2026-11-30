from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess,sys,json
p=Path(__file__).resolve().parent.parent;out=p/'qa/v11/inherited';out.mkdir(parents=True,exist_ok=True)
files=['run_regression','qa_1047','qa_dynamic_defense','qa_r2_on_r21','qa_r21','qa_off_parity']
def run(n):
 with (out/(n+'.log')).open('w') as log:r=subprocess.run([sys.executable,str(p/'dev'/ (n+'.py'))],stdout=log,stderr=subprocess.STDOUT)
 print(n,r.returncode,flush=True);return n,r.returncode
with ThreadPoolExecutor(max_workers=2) as e:status=dict(e.map(run,files))
(out/'status.json').write_text(json.dumps(status,indent=2));sys.exit(int(any(status.values())))
