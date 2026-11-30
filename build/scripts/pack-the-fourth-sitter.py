#!/usr/bin/env python3
"""Make THE FOURTH SITTER's download from the build its own launcher opens.

C:\\Projects\\FourthSitter keeps every older build in its own dated folder, and "Play The Fourth Sitter.cmd" there opens
the current one. This reads the folder's name out of that file, so the download is always the build Alex plays. It packs
that build's Windows folder into one zip with a folder called The Fourth Sitter inside, without Unreal's two Manifest
lists. It only reads the game's folder; the zip goes to C:\\Scratch\\the-fourth-sitter-site.

  py -3 build/scripts/pack-the-fourth-sitter.py [output folder]

Then: gh release create the-fourth-sitter-v<N> <the zip> ..., and point the download line in _redirects at the new tag.
One file of a release must be under 2 GiB; this stops if the zip is over.
"""
import hashlib
import os
import re
import sys
import zipfile

GAME = os.path.join("C:" + os.sep, "Projects", "FourthSitter")
LAUNCHER = os.path.join(GAME, "Play The Fourth Sitter.cmd")
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join("C:" + os.sep, "Scratch", "the-fourth-sitter-site")
TOP = "The Fourth Sitter"
NAME = "THE-FOURTH-SITTER-windows.zip"
LIMIT = 2 * 1024 ** 3 - 4 * 1024 ** 2  # GitHub's 2 GiB, less a little
STORED = (".ucas", ".pak", ".utoc")  # already packed tight
LEAVE_OUT = re.compile(r"^Manifest_\w+\.txt$")


def main():
    with open(LAUNCHER, encoding="utf-8") as f:
        found = re.search(r'%~dp0([^"\\]+)\\Windows\\FourthSitter\.exe', f.read())
    if not found:
        raise SystemExit("Could not find the build's folder in " + LAUNCHER)
    source = os.path.join(GAME, found.group(1), "Windows")
    if not os.path.isfile(os.path.join(source, "FourthSitter.exe")):
        raise SystemExit("No game at " + source)

    files = []
    for folder, _, names in os.walk(source):
        for name in names:
            rel = os.path.relpath(os.path.join(folder, name), source).replace(os.sep, "/")
            if not LEAVE_OUT.match(rel):
                files.append((rel, os.path.join(folder, name)))
    files.sort()

    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, NAME)
    if os.path.exists(path):
        os.remove(path)
    with zipfile.ZipFile(path, "w", allowZip64=True) as z:
        for rel, full in files:
            stored = rel.lower().endswith(STORED)
            z.write(full, TOP + "/" + rel, compress_type=zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED,
                    compresslevel=None if stored else 9)
    size = os.path.getsize(path)
    if size >= LIMIT:
        raise SystemExit("%s is %d bytes: over what one release file may be. Split it in two, like pack-bring-an-umbrella.py." % (path, size))
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(8 * 1024 * 1024), b""):
            digest.update(block)
    print("%s\n  from %s\n  %d files, %d bytes (%.2f GB), sha256 %s" % (path, source, len(files), size, size / 1e9, digest.hexdigest()))


if __name__ == "__main__":
    main()
