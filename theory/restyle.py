"""Compatibility command for the vector reference exporter.
The author's original Word exports are preserved under theory/spravka-src.
"""
import os
from pathlib import Path
import subprocess
import sys

if __name__ == '__main__':
    subprocess.run(['node', str(Path(__file__).with_name('make.js')), '--references'],
                   env={**os.environ, 'PYTHON': sys.executable}, check=True)
