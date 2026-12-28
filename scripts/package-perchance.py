"""Bundle the native Perchance file tree deterministically, using the standard library."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import sys

source, destination = map(Path, sys.argv[1:3])
with ZipFile(destination, 'w', compression=ZIP_DEFLATED) as archive:
    for file in sorted(source.rglob('*')):
        if file.is_file():
            item = ZipInfo(file.relative_to(source).as_posix(), date_time=(2026, 12, 28, 0, 0, 0))
            item.compress_type = ZIP_DEFLATED
            archive.writestr(item, file.read_bytes())
print('Packaged portable Perchance source.')
