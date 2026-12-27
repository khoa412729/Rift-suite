"""Ghép ảnh cho app: ảnh tướng nhỏ, ảnh tướng lớn, hình đồ, ngọc và phép. Chạy tay khi game có tướng hoặc đồ mới.

    python3 app/tools/update-icons.py THU_MUC_TAM

Ảnh lấy từ bộ ảnh Riot phát cho cộng đồng (Data Dragon). Món chỉ có ở Tốc Chiến thì lấy ở trang của nhà phát hành Tencent.
Thứ gì không có ảnh thì app hiện chữ cái đầu.
"""
import io, json, pathlib, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

DDRAGON = 'https://ddragon.leagueoflegends.com/cdn'
TENCENT = 'https://game.gtimg.cn/images/lgamem/act/lrlib/img'
# Món đã đổi hình hoặc đã bị bỏ ở bản mới thì tìm lùi về bản cũ hơn.
VERSIONS = ['16.24.1', '15.24.1', '14.24.1', '13.24.1', '12.23.1', '11.24.1', '10.22.1', '9.24.2', '8.24.1']
IDS = {'Wukong': 'MonkeyKing', 'Nunu & Willump': 'Nunu', "K'Santé": 'KSante', "Kha'Zix": 'Khazix', "Cho'Gath": 'Chogath', "Kai'Sa": 'Kaisa',
       "Vel'Koz": 'Velkoz', 'Dr. Mundo': 'DrMundo', "Rek'Sai": 'RekSai', "Kog'Maw": 'KogMaw', 'Fiddlesticks': 'Fiddlesticks'}
ONLY_WILD_RIFT = {
    "Amaranth's Twinguard": 'EquipIcons/lol_zjtkz', 'Boots of Dynamism': 'EquipIcons/lol_ckx', 'Boots of Mana': 'EquipIcons/lol_fsx', 'Dawnshroud': 'EquipIcons/lol_bmfb',
    'Harmonic Echo': 'EquipIcons/lol_zlld', 'Infinity Orb': 'EquipIcons/lol_InfinityOrb', "Lord Dominik's Regard": 'EquipIcons/lol_dmnklz',
    'Mantle of the Twelfth Hour': 'EquipIcons/lol_wsdp', "Oceanid's Trident": 'EquipIcons/lol_fspd', 'Yordle Trap': 'EquipIcons/lol_yordle_ybq',
    'Aery': 'RuneIcons/Keystone_Aery', 'Ice Overlord': 'RuneIcons/Keystone_FrostLord', 'Chain Assault': 'RuneIcons/Domination_lp', 'Eyeball Collector': 'RuneIcons/Domination_EyeballCollection',
    'Norra': 'H_S_10166',
    'Empowerment': 'RuneIcons/Keystone_PresstheAttack', 'Empowered Attack': 'RuneIcons/Offense_EmpoweredAttack', 'Hubris': 'RuneIcons/Offense_Arrogant', 'Tyrant': 'RuneIcons/Domination_lr',
    'Battle Zeal': 'RuneIcons/Precision_572225001', 'Unshakeable': 'RuneIcons/Defense_jjbl', 'Axiom Arcanist': 'RuneIcons/Utility_glms', 'Botanist': 'RuneIcons/Utility_572416001', 'Ixtali Seedjar': 'RuneIcons/lol_seedJar_rune',
    'Ring of Revelation': 'EquipIcons/lol_fcj', 'Void Amethyst': 'EquipIcons/lol_xksj', 'Immortal Treads': 'EquipIcons/lol_bxzx', 'Armorcrusher Boots': 'EquipIcons/lol_pjzzx',
    'Whispering Circlet': 'EquipIcons/lol_eyth', "Mejai's Soulstealer": 'EquipIcons/lol_mjdqhj',
    'Brutal': 'RuneIcons/Offense_Brutal', 'Courage of the Colossus': 'RuneIcons/Defence_CourageOfTheColossus', 'Perseverance': 'RuneIcons/Defense_tenacity'}

app = pathlib.Path(__file__).resolve().parent.parent
cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True)
data = lambda t: list(json.loads((app / f'data/{t}.json').read_text()))
plain = lambda s: re.sub(r'[^a-z0-9]', '', re.sub(r'<[^>]+>', '', s).lower())


def get(url):
    path = cache / re.sub(r'\W+', '_', url)
    if not path.exists() and subprocess.run(['curl', '-sf', '-m', '40', '-o', path, url]).returncode:
        path.unlink(missing_ok=True)
        return None
    return path.read_bytes()


def picture(url):
    raw = url and get(url)
    return Image.open(io.BytesIO(raw)).convert('RGBA') if raw else None


def catalogue():
    """Tên đã giản lược → địa chỉ ảnh, bản mới nhất thắng."""
    found = {}
    for v in VERSIONS:
        load = lambda f: json.loads(get(f'{DDRAGON}/{v}/data/en_US/{f}.json'))
        for kind, f in (('item', 'item'), ('spell', 'summoner')):
            for x in load(f)['data'].values():
                found.setdefault((kind, plain(x['name'])), f"{DDRAGON}/{v}/img/{kind}/{x['image']['full']}")
        for tree in load('runesReforged'):
            for slot in tree['slots']:
                for r in slot['runes']:
                    found.setdefault(('rune', plain(r['name'])), f"{DDRAGON}/img/{r['icon']}")
    return found


def sheet(name, names, pictures, size, cols, quality):
    w, h = size
    out = Image.new('RGB', (cols * w, -(-len(names) // cols) * h), '#171d26')
    for i, im in enumerate(pictures):
        if im:
            im = im.resize(size, Image.LANCZOS)
            out.paste(im, (i % cols * w, i // cols * h), im)
    out.save(app / f'assets/{name}.webp', quality=quality, method=6)
    missing = [n for n, im in zip(names, pictures) if not im]
    print(f'{name}: {len(names) - len(missing)} ảnh, thiếu {missing}')
    return {'cols': cols, 'order': names, 'missing': missing}


def face(name):
    if name in ONLY_WILD_RIFT:
        return picture(f'{TENCENT}/HeadIcon/{ONLY_WILD_RIFT[name]}.png')
    im = picture(f'{DDRAGON}/{VERSIONS[0]}/img/champion/{key(name)}.png')
    m = im and round(im.width * .06)
    return im and im.crop((m, m, im.width - m, im.height - m))


def poster(name):
    im = picture(f'{TENCENT}/Posters/{key(name)}_0.jpg' if name in ONLY_WILD_RIFT else f'{DDRAGON}/img/champion/loading/{key(name)}_0.jpg')
    if im and im.width > im.height:  # Ảnh ngang (tướng chỉ có ở Tốc Chiến): lấy phần giữa.
        w = round(im.height * 0.8)
        return im.crop(((im.width - w) // 2, 0, (im.width + w) // 2, im.height))
    return im and im.crop((12, 14, im.width - 12, 14 + round((im.width - 24) * 1.25)))


key = lambda name: IDS.get(name) or re.sub(r'[^A-Za-z]', '', name)
with ThreadPoolExecutor(8) as pool:
    champions, items, parts, runes, spells = map(data, ['champions', 'items', 'parts', 'runes', 'spells'])
    where = catalogue()
    icon = lambda kind, n: picture(f'{TENCENT}/{ONLY_WILD_RIFT[n]}.png' if n in ONLY_WILD_RIFT else where.get((kind, plain(n))))
    icons = list(pool.map(lambda a: icon(*a), [('item', n) for n in items + parts] + [('rune', n) for n in runes] + [('spell', n) for n in spells]))
    index = {'faces': sheet('faces', champions, list(pool.map(face, champions)), (80, 80), 12, 64),
             'posters': sheet('posters', champions, list(pool.map(poster, champions)), (200, 250), 12, 48),
             'icons': sheet('icons', items + parts + runes + spells, icons, (60, 60), 16, 66)}
(app / 'assets/pictures.json').write_text(json.dumps(index, ensure_ascii=False) + '\n')
