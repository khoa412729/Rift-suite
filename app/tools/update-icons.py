"""Ghép ảnh tướng thành một tấm assets/faces.webp. Chạy tay khi game có tướng mới.

    python3 app/tools/update-icons.py THU_MUC_TAM [phiên bản ddragon]

Ảnh lấy từ bộ ảnh Riot phát cho cộng đồng (Data Dragon). Tướng không có trong bộ đó thì app hiện chữ cái đầu.
"""
import io, json, pathlib, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

SIZE, COLS = 96, 12
IDS = {'Wukong': 'MonkeyKing', 'Nunu & Willump': 'Nunu', "K'Santé": 'KSante', "Kha'Zix": 'Khazix', "Cho'Gath": 'Chogath', "Kai'Sa": 'Kaisa',
       "Vel'Koz": 'Velkoz', 'Dr. Mundo': 'DrMundo', "Rek'Sai": 'RekSai', "Kog'Maw": 'KogMaw', 'Fiddlesticks': 'Fiddlesticks'}
app = pathlib.Path(__file__).resolve().parent.parent
cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True)
version = sys.argv[2] if len(sys.argv) > 2 else '16.24.1'
names = list(json.loads((app / 'data/champions.json').read_text()))


def face(name):
    key = IDS.get(name) or re.sub(r'[^A-Za-z]', '', name)
    path = cache / f'{key}.png'
    if not path.exists():
        r = subprocess.run(['curl', '-sf', '-o', path, f'https://ddragon.leagueoflegends.com/cdn/{version}/img/champion/{key}.png'])
        if r.returncode:
            path.unlink(missing_ok=True)
            return None
    # Cắt bớt viền đen quanh ảnh gốc.
    im = Image.open(io.BytesIO(path.read_bytes())).convert('RGB')
    m = round(im.width * .06)
    return im.crop((m, m, im.width - m, im.height - m)).resize((SIZE, SIZE), Image.LANCZOS)


with ThreadPoolExecutor(8) as pool:
    faces = list(pool.map(face, names))
sheet = Image.new('RGB', (COLS * SIZE, -(-len(names) // COLS) * SIZE), '#124149')
for i, im in enumerate(faces):
    if im:
        sheet.paste(im, (i % COLS * SIZE, i // COLS * SIZE))
(app / 'assets').mkdir(exist_ok=True)
sheet.save(app / 'assets/faces.webp', quality=70, method=6)
missing = [n for n, im in zip(names, faces) if not im]
(app / 'assets/faces.json').write_text(json.dumps({'cols': COLS, 'order': names, 'missing': missing}, ensure_ascii=False) + '\n')
print(f'{len(names) - len(missing)} ảnh, thiếu: {missing}')
