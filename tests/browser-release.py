"""Exercise production assets over the same HTTP and WebSocket server shipped in dist."""
import os
from pathlib import Path
import subprocess
import sys
from time import sleep
from urllib.request import urlopen

root = Path(__file__).resolve().parents[1]
port = os.getenv('KINGDOMS_TEST_PORT', '5198')
url = 'http://127.0.0.1:' + port + '/'
server = subprocess.Popen(['node', 'scripts/serve.mjs'], cwd=root / 'dist', env={**os.environ, 'PORT': port})
try:
    for _ in range(60):
        if server.poll() is not None:
            raise RuntimeError('Production server exited during startup')
        try:
            with urlopen(url, timeout=1) as response:
                if response.status == 200:
                    break
        except OSError:
            sleep(.25)
    for suite in ['browser-rts','browser-map-editor','browser-replay','browser-multiplayer','browser-accessibility','browser-grand-campaign','browser-wildlife','browser-layout-v16','browser-cosmetics']:
        subprocess.run([sys.executable, str(root / 'tests' / (suite+'.py'))], check=True,
                       env={**os.environ,'KINGDOMS_URL':url})
finally:
    server.terminate()
    server.wait(timeout=10)
