"""Measures how high the buildings of the map are, for those of which the map does not say it. Needs a computer with 12 GB of memory and 10 minutes.

  python3 -m venv data/raw/venv && data/raw/venv/bin/pip install numpy pyarrow shapely pyproj rasterio
  npm run data:heights -- --list=data/raw/buildings.jsonl
  data/raw/venv/bin/python scripts/heights/measure.py data/raw
  npm run data:heights -- --pack=data/raw/heights.json
  npm run data:heights

What it loads, both under the ODbL like the map:
- Google Open Buildings 2.5D Temporal, satellite pictures of 2023: heights up to 100 m, about 4 m sharp
- Overture Maps: which buildings of OpenStreetMap have a recorded height or number of floors. Those stay as they are.

The numbers in rule() were found on 48,149 buildings with a recorded height, on every second tile of the map, and tried on the others:
docs/NEXT.md, job 10.
"""

import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq
import rasterio
import shapely
from pyarrow import fs
from pyproj import Transformer
from rasterio import Affine
from rasterio.features import geometry_mask

RAW = Path(sys.argv[1] if len(sys.argv) > 1 else 'data/raw')
LON0, LAT0, M_LON, M_LAT = 101.7116, 3.1579, 111151, 110574  # as in shared/geo.js
WORLD = [(-40000, -16000, 16000, 29000), (-9000, 29000, 6000, 50000)]
RELEASE = '2026-12-16.0'
STORE = 'https://storage.googleapis.com/open-buildings-temporal-data/v1/'
MANIFEST = 'manifests/31_EPSG_32647_2023_06_30.json'
SHARP = 2.0  # metres of one dot here. The pictures have 0.5 m, but are not sharper than 4 m
NONE = 255

if os.environ.get('SSL_CERT_FILE'):
    os.environ.setdefault('CURL_CA_BUNDLE', os.environ['SSL_CERT_FILE'])
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='2')


def to_utm(x, z):
    return Transformer.from_crs(4326, 32647, always_xy=True).transform(LON0 + np.asarray(x) / M_LON, LAT0 - np.asarray(z) / M_LAT)


def load_pictures():
    """Heights in half metres and how sure it is that a building is there (0 to 200), one byte a dot."""
    where = RAW / 'seen.json'
    if where.exists():
        return
    manifest = json.load(urllib.request.urlopen(STORE + MANIFEST, timeout=60))
    prefix = manifest['uriPrefix'].split('/v1/')[1]
    boxes = []
    for x0, z0, x1, z1 in WORLD:
        e, n = to_utm([x0, x1], [z1, z0])
        boxes.append((e[0], n[0], e[1], n[1]))
    parts = []
    for tileset in manifest['tilesets']:
        for s in tileset['sources']:
            a, d = s['affineTransform'], s['dimensions']
            e, n, w, h = a['translateX'], a['translateY'], d['width'] * a['scaleX'], -d['height'] * a['scaleY']
            if any(e < b[2] and e + w > b[0] and n - h < b[3] and n > b[1] for b in boxes):
                parts.append((s['uris'][0], e, n, w, h))
    west, north = min(p[1] for p in parts), max(p[2] for p in parts)
    size = (int((north - min(p[2] - p[4] for p in parts)) / SHARP), int((max(p[1] + p[3] for p in parts) - west) / SHARP))
    high, sure = (np.lib.format.open_memmap(RAW / f'{name}.npy', 'w+', np.uint8, size) for name in ('high', 'sure'))
    high[:] = sure[:] = NONE

    def load(part):
        uri, e, n, w, h = part
        shape, r, c = (int(h / SHARP), int(w / SHARP)), int((north - n) / SHARP), int((e - west) / SHARP)
        with rasterio.open(f'/vsicurl/{STORE}{prefix}{uri}') as picture:
            for band, to, times in ((2, high, 2), (3, sure, 200)):
                v = picture.read(band, out_shape=shape)
                to[r:r + shape[0], c:c + shape[1]] = np.where(np.isfinite(v) & (v >= 0), np.clip(np.round(v * times), 0, 200), NONE)

    with ThreadPoolExecutor(8) as pool:
        list(pool.map(load, parts))
    high.flush(), sure.flush()
    where.write_text(json.dumps([west, north]))
    print(f'{len(parts)} pictures', flush=True)


def load_recorded():
    """The outlines in OpenStreetMap that have a height, a number of floors or parts of their own."""
    file = RAW / 'recorded.parquet'
    if not file.exists():
        proxy = os.environ.get('HTTPS_PROXY')
        s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', **({'proxy_options': proxy} if proxy else {}), tls_ca_file_path=os.environ.get('SSL_CERT_FILE') or None)
        west, east = LON0 - 40100 / M_LON, LON0 + 16100 / M_LON
        south, north = LAT0 - 50100 / M_LAT, LAT0 + 16100 / M_LAT
        inside = (pc.field('bbox', 'xmax') > west) & (pc.field('bbox', 'xmin') < east) & (pc.field('bbox', 'ymax') > south) & (pc.field('bbox', 'ymin') < north)
        base = f'overturemaps-us-west-2/release/{RELEASE}/theme=buildings/type=building/'

        def load(info):
            f = pq.ParquetFile(s3.open_input_file(info.path))
            at = {f.metadata.schema.column(i).path: i for i in range(f.metadata.num_columns)}
            out = []
            for g in range(f.metadata.num_row_groups):
                lo, hi = {}, {}
                for k in ('xmin', 'xmax', 'ymin', 'ymax'):
                    s = f.metadata.row_group(g).column(at[f'bbox.{k}']).statistics
                    lo[k], hi[k] = s.min, s.max
                if hi['xmax'] > west and lo['xmin'] < east and hi['ymax'] > south and lo['ymin'] < north:
                    out.append(f.read_row_group(g, columns=['geometry', 'bbox', 'height', 'num_floors', 'has_parts', 'sources']).filter(inside))
            return out

        with ThreadPoolExecutor(32) as pool:
            tables = [t for ts in pool.map(load, s3.get_file_info(fs.FileSelector(base))) for t in ts]
        pq.write_table(pa.concat_tables(tables), file)
    t = pq.read_table(file).to_pydict()
    osm = [any(s['dataset'] == 'OpenStreetMap' and not s['property'] for s in q) for q in t['sources']]
    known = [i for i, own in enumerate(osm) if own and (t['height'][i] or t['num_floors'][i] or t['has_parts'][i])]
    shapes = shapely.from_wkb([t['geometry'][i] for i in known])
    return shapely.transform(shapes, lambda p: np.c_[(p[:, 0] - LON0) * M_LON, (LAT0 - p[:, 1]) * M_LAT])


def look(lines):
    """Of each building: a point inside, its area, the height at 25 %, 50 % and 75 % of its dots, and how sure it is."""
    high, sure = (np.load(RAW / f'{name}.npy', mmap_mode='r') for name in ('high', 'sure'))
    west, north = json.loads((RAW / 'seen.json').read_text())
    out = []
    for line in lines:
        b = json.loads(line)
        ring = np.array(b['rings'][0]).reshape(-1, 2)
        shape = shapely.Polygon(ring)
        if not shape.is_valid:
            shape = shape.buffer(0)
        inside = shape.representative_point() if not shape.is_empty else shapely.Point(ring[0])
        e, n = to_utm(ring[:, 0], ring[:, 1])
        c, r = (e - west) / SHARP, (north - n) / SHARP
        c0, c1, r0, r1 = int(c.min()), int(c.max()) + 1, int(r.min()), int(r.max()) + 1
        seen = None
        if c0 >= 0 and r0 >= 0 and c1 <= high.shape[1] and r1 <= high.shape[0]:
            v, p, outline = high[r0:r1, c0:c1], sure[r0:r1, c0:c1], shapely.Polygon(np.c_[c, r])
            for touched in (False, True):
                m = geometry_mask([outline], v.shape, Affine.translation(c0, r0), invert=True, all_touched=touched) & (v != NONE)
                if m.any():
                    seen = [float(q) / 2 for q in np.percentile(v[m], [25, 50, 75])] + [float(p[m].mean()) / 200]
                    break
        out.append((b['x'], b['z'], b['kind'], b['h'], b['min'], b['listed'], inside.x, inside.y, shape.area, seen))
    return out


def rule(kind, guess, area, seen, x, z, listed):
    """The height of a building in metres, or None when the guess of the game is as good. listed: it got its height here already."""
    p25, middle, p75, sure = seen
    if sure < 0.2 or kind in ('canopy', 'factory'):  # no building there in 2023; the guess for factories is better
        return None
    if sure < 0.35:  # not sure. But where a tower was guessed, a tower would have been seen, and the other way round
        if guess >= 25 and middle < 20 and p75 < 30:
            return p75
        if p25 < 40 or area < 200 or kind in ('house', 'parking'):
            return None
    if middle >= 95:  # higher than the satellites can tell. Such towers have 110 to 130 m, unless they were guessed higher
        return max(guess, 110 + (abs(x * 7 + z * 13) % 20)) if area >= 200 and kind != 'parking' else None
    if middle < 13:
        high = p75  # the edges of low houses melt into the street
    elif middle < 20:
        high = middle
    else:  # a tower beside it shines over
        high = p25 if area < 300 else 0.3 * p25 + 0.7 * middle
    if not listed and abs(high - guess) <= max(8 if kind == 'house' else 5, 0.3 * max(high, guess)):
        return None
    if high > guess and (kind == 'parking' or (kind == 'house' and (area < 600 or p25 < 45))):  # mostly the light of a tower next door
        return None
    return high


if __name__ == '__main__':
    load_pictures()
    known = shapely.STRtree(load_recorded())
    lines = (RAW / 'buildings.jsonl').read_text().splitlines()
    with Pool() as pool:
        found = [b for part in pool.imap(look, [lines[i:i + 4000] for i in range(0, len(lines), 4000)]) for b in part]
    recorded = set(known.query(shapely.points([(b[6], b[7]) for b in found]), predicate='intersects')[0].tolist())
    heights = []
    for i, (x, z, kind, guess, low, listed, _, _, area, seen) in enumerate(found):
        if i in recorded or low or not seen:
            continue
        high = rule(kind, guess, area, seen, x, z, listed)
        if high:
            heights.append([round(x, 1), round(z, 1), round(max(high, 3), 1)])
    (RAW / 'heights.json').write_text(json.dumps(heights))
    print(f'{len(found)} buildings, {len(recorded)} with a recorded height, {len(heights)} get a new one')
