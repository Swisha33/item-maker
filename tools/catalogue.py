"""Builds js/catalogue.js: a list of accessories made by Roblox itself (creator 1).

Only facts are written: item numbers, names, sizes and positions. The shapes and pictures stay at Roblox and are
loaded from there when somebody uses an item. Items by other creators and brand items are left out on purpose.

Run from the project folder:  python tools/catalogue.py [cache folder]
"""
import concurrent.futures, json, math, os, re, struct, sys, time, urllib.error, urllib.parse, urllib.request

CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join('android', 'build', 'catalogue-cache')
os.makedirs(CACHE, exist_ok=True)
SUBS = [54, 20, 21, 22, 23, 24, 25, 26]          # head, hair, face, neck, shoulder, front, back, waist
PER_SUB = {54: 180}                              # how many of each to look at; the others: 60
# attachment of the item -> place in Item Maker, and how far the attachment is from the yellow dot of that place
PLACE = {'HatAttachment': ('hat', 0, 0, 0), 'HairAttachment': ('hat', 0, 0, 0), 'FaceFrontAttachment': ('face', 0, 0, 0), 'FaceCenterAttachment': ('face', 0, 0, .6),
    'NeckAttachment': ('neck', 0, 0, 0), 'RightCollarAttachment': ('neck', 1, 0, 0), 'LeftCollarAttachment': ('neck', -1, 0, 0),
    'RightShoulderAttachment': ('rshoulder', 0, 0, 0), 'LeftShoulderAttachment': ('rshoulder', -3, 0, 0), 'BodyFrontAttachment': ('front', 0, 0, 0), 'BodyBackAttachment': ('back', 0, 0, 0),
    'WaistCenterAttachment': ('waist', 0, 0, 0), 'WaistFrontAttachment': ('waist', 0, 0, -.5), 'WaistBackAttachment': ('tail', 0, 0, 0)}
GROUP = {8: 'hat', 41: 'hair', 42: 'face', 43: 'neck', 44: 'shoulder', 45: 'chest', 46: 'back', 47: 'waist'}
BRANDS = re.compile(r"gucci|nike|nfl|nba|fifa|adidas|vans\b|ralph|lauren|burberry|tommy|hilfiger|forever 21|h&m|puma|crocs|barbie|mattel|lego|"
    r"marvel|avenger|spider-?man|iron ?man|captain america|black panther|thanos|star wars|jedi|sith|disney|aquaman|wonder woman|dc\b|batman|superman|"
    r"stranger things|ready player|jumanji|ghostbuster|godzilla|kong|minion|sonic|hot wheels|netflix|warner|wb\b|sony|bandai|hasbro|nerf|transformers|"
    r"lil nas|twenty one|zara larsson|royal blood|kss?i|david guetta|why don.t we|ava max|poppy|chipotle|walmart|samsung|galaxy|mercedes|mclaren|"
    r"world of tanks|rthro|bloxy|egg|gun|pistol|rifle|knife|blood|cigar|beer|skull|dead|death|kill|devil|demon|hell|satan|grammy|spotify|alo\b|"
    r"carolina|givenchy|elton|soccer federation|olympic|playstation|xbox|amazon|prime gaming|target|toys r us|jailbreak|adopt me|dominus|liga|premier|"
    r"mlb|nascar|wwe|spongebob|nickelodeon|tmnt|ninja turtle|dreamworks|shrek|trolls|angry birds|pokemon|gamestop|intel\b|google|youtube|tiktok|"
    r"jurassic|kylo|stormtrooper|ant-man|star-lord|tony.s|black widow|thor.s|rey.s|rodan|ghidorah|demogorgon|cheerios|cheestrings|liverpool|cisco|frostee|"
    r"poke.s|king julien|puss in|kuddle|goldlika|\[deleted|pigpen|pete.s dragon|mr\. robot|soviet|wizard glasses|coffin|here lies|mai.s back|anklebot|rbi special|gurt|louie|phantom of", re.I)


def get(url, name=None):
    path = name and os.path.join(CACHE, name)
    if path and os.path.exists(path):
        return open(path, 'rb').read()
    for wait in (0, 5, 15, 40):
        time.sleep(wait or 0.15)
        try:
            data = urllib.request.urlopen(url, timeout=12).read()
            break
        except urllib.error.HTTPError as e:
            if e.code != 429 and e.code < 500: return None
        except OSError:
            pass
    else:
        return None
    if path:
        open(path + '.part', 'wb').write(data); os.replace(path + '.part', path)
    return data


def asset(i): return get('https://assetdelivery.roblox.com/v1/asset/?id=%s' % i, 'a%s' % i)


def bounds(b):
    """smallest and biggest corner of a Roblox mesh file, and its number of triangles"""
    head, body = b.split(b'\n', 1); ver = head.split()[-1].decode()
    if ver.startswith('1.'):
        nums = [float(x) for x in re.findall(rb'-?\d+\.?\d*(?:[eE][-+]?\d+)?', body.split(b'\n', 1)[1])]
        k = 0.5 if ver == '1.00' else 1; pts = [[v * k for v in nums[i:i + 3]] for i in range(0, len(nums) - 8, 9)]; tris = len(pts) // 3
    elif ver[0] in '2345':
        o = len(head) + 1; hs = struct.unpack_from('<H', b, o)[0]
        if ver[0] in '23':
            vs = b[o + 2]; nv, nf = struct.unpack_from('<II', b, o + hs - 8)
        else:
            vs = 40; nv, nf = struct.unpack_from('<II', b, o + 4)
        pts = [struct.unpack_from('<3f', b, o + hs + i * vs) for i in range(nv)]; tris = nf
    else:
        return None
    if not pts: return None
    return [min(p[a] for p in pts) for a in range(3)], [max(p[a] for p in pts) for a in range(3)], tris


def tag(s, name):
    m = re.search(r'<(\w+) name="%s">(.*?)</\1>' % name, s, re.S | re.I)
    return m and m.group(2)


def nums(s, keys): return [float(re.search(r'<%s>(.*?)</%s>' % (k, k), s).group(1)) for k in keys]


def num_id(s):
    m = s and re.search(r'(?:rbxassetid://|id=)\s*(\d+)', s)
    return m and int(m.group(1))


def main():
    found, order = {}, []
    for sub in SUBS:
        cursor, left = '', PER_SUB.get(sub, 60)
        while left > 0:
            q = dict(Category=11, Subcategory=sub, CreatorTargetId=1, CreatorType='User', IncludeNotForSale='true', Limit=30, SortType=1, SortAggregation=5, Cursor=cursor)
            raw = get('https://catalog.roblox.com/v1/search/items/details?' + urllib.parse.urlencode(q), 's%d_%s' % (sub, re.sub(r'\W', '', cursor)[-24:]))
            if not raw: break
            d = json.loads(raw)
            for it in d['data']:
                if it.get('itemType') == 'Asset' and it.get('creatorTargetId') == 1 and it.get('assetType') in GROUP and it['id'] not in found:
                    found[it['id']] = it; order.append(it['id'])
            left -= 30; cursor = d.get('nextPageCursor') or ''
            if not cursor: break
    def fetch(i):      # fills the cache, four at a time
        raw = not BRANDS.search(found[i]['name']) and asset(i)
        mesh = raw and num_id(tag(raw.decode('utf-8', 'replace'), 'MeshId'))
        if mesh: asset(mesh)
    with concurrent.futures.ThreadPoolExecutor(4) as pool: list(pool.map(fetch, order))
    out, why = [], {}
    def skip(r): why[r] = why.get(r, 0) + 1
    for i in order:
        it = found[i]
        if BRANDS.search(it['name']): skip('name'); continue
        raw = asset(i)
        if not raw: skip('no file'); continue
        if raw.startswith(b'<roblox!'): skip('binary'); continue
        s = raw.decode('utf-8', 'replace')
        if s.count('class="SpecialMesh"') != 1 or 'class="Script"' in s: skip('not one simple mesh'); continue
        mesh, tex = num_id(tag(s, 'MeshId')), num_id(tag(s, 'TextureId'))
        att = re.search(r'<Item class="Attachment".*?</Properties>', s, re.S)
        place = att and PLACE.get(tag(att.group(0), 'Name'))
        if not mesh or not place: skip('no mesh or attachment'); continue
        b = asset(mesh); box = None
        try: box = b and bounds(b)
        except Exception: pass
        if not box: skip('mesh format'); continue
        lo, hi, tris = box
        if tris > 12000: skip('too big'); continue
        scale = nums(tag(s, 'Scale'), 'XYZ'); offset = nums(tag(s, 'Offset') or '<X>0</X><Y>0</Y><Z>0</Z>', 'XYZ')
        bs = [max(hi[a] - lo[a], 0.001) for a in range(3)]; bc = [(hi[a] + lo[a]) / 2 for a in range(3)]
        cf = tag(att.group(0), 'CFrame')
        p = nums(cf, 'XYZ'); r = nums(cf, ['R%d%d' % (a, c) for a in range(3) for c in range(3)])
        # the middle of the shape, seen from the attachment: inverse(attachment) * (middle * scale + offset)
        v = [bc[a] * scale[a] + offset[a] - p[a] for a in range(3)]
        pos = [sum(r[c * 3 + a] * v[c] for c in range(3)) for a in range(3)]
        pos = [pos[a] + place[a + 1] for a in range(3)]
        m = [[r[c * 3 + a] for c in range(3)] for a in range(3)]          # inverse rotation, as rows
        ry = math.asin(max(-1, min(1, m[0][2])))                           # three.js order XYZ
        rx, rz = (math.atan2(-m[1][2], m[2][2]), math.atan2(-m[0][1], m[0][0])) if abs(m[0][2]) < 0.9999 else (math.atan2(m[2][1], m[1][1]), 0)
        size = [abs(bs[a] * scale[a]) for a in range(3)]
        if max(size) > 9: skip('huge'); continue
        rd = lambda l, n=3: [round(x, n) + 0 for x in l]
        out.append([i, it['name'].strip(), GROUP[it['assetType']], place[0], mesh, tex or 0, rd(size), rd(pos), rd([math.degrees(x) for x in (rx, ry, rz)], 1), rd(bs, 4), rd(bc, 4)])
    pics = {}
    for k in range(0, len(out), 50):
        ids = ','.join(str(o[0]) for o in out[k:k + 50])
        d = json.loads(get('https://thumbnails.roblox.com/v1/assets?assetIds=%s&size=150x150&format=Png' % ids) or b'{"data":[]}')
        for t in d['data']:
            if t['state'] == 'Completed': pics[t['targetId']] = t['imageUrl'].replace('https://tr.rbxcdn.com/', '')
    for o in out: o.append(pics.get(o[0], ''))
    with open('js/catalogue.js', 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* Item Maker - accessories made by Roblox. Written by tools/catalogue.py, do not edit by hand.\n'
                '   Only numbers and names: the shapes and pictures belong to Roblox and are loaded from Roblox.\n'
                '   item, name, group, place, mesh, texture, size, position, turn, mesh size, mesh middle, picture */\n'
                'window.RIM_CATALOGUE = [\n' + ''.join('  ' + json.dumps(o, ensure_ascii=False, separators=(',', ':')) + ',\n' for o in out) + '];\n')
    print(len(order), 'found,', len(out), 'kept, left out:', why)


main()
