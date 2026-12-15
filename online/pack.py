"""Build a precompiled portable archive. Requires Python 3 and npm ci."""
from pathlib import Path
from subprocess import run
from zipfile import ZipFile, ZIP_DEFLATED
import os

base = Path(__file__).resolve().parent
os.chdir(base)
run(['node', 'build.mjs'], check=True)
output = base.parent / 'snow-online.zip'
files = [Path(name) for name in ('本机体验.cmd', '局域网同游.cmd', 'launch.mjs', 'book.mjs', 'room.mjs', 'snowfield.mjs', 'world.mjs',
                                'server.mjs', 'worker.mjs', 'wrangler.jsonc', '使用说明.txt')]
files += [Path('dist') / name for name in ('index.html', 'client.js', 'people.js', 'graduates.js', 'schoolroom.js', 'snow.js', 'sculpt.js', 'world.mjs', 'app.css',
          'three.min.js', 'three.LICENSE', 'ground.jpg', 'sky.jpg', 'snow-n.jpg', 'noise.png', 'ao.png', '_headers')]
files += [Path('node_modules/ws') / name for name in ('LICENSE', 'package.json', 'index.js', 'wrapper.mjs', 'browser.js')]
files += sorted(Path('node_modules/ws/lib').glob('*.js'))
with ZipFile(output, 'w', ZIP_DEFLATED, compresslevel=8) as z:
    for item in files:
        z.write(item, 'snow-online/' + item.as_posix())
with ZipFile(output) as z:
    if z.testzip() is not None:
        raise ValueError('ZIP integrity error')
print(output, output.stat().st_size)
