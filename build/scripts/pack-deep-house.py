#!/usr/bin/env python3
"""Make DEEP HOUSE's download files from the package the game's own project makes.

A file on a GitHub release must be under 2 GiB, and the game is bigger than that. So it is cut into as few zips as will
hold it, and they all unpack into one folder called "Deep House". The file you start it with, Deep House.exe, is always in
the last one, with a two-line note in each saying so: until every part is in one folder there is nothing to start, so
nobody plays half a game.

Nothing in the game is changed and nothing is written to its project. This reads C:\\Projects\\DeepHouse\\Release\\Windows
(made there by Tools\\package.ps1) and C:\\Projects\\DeepHouse\\Licences (the fonts'), leaves out the packager's own lists
(Manifest_*.txt) and any debug files, and writes the zips to C:\\Scratch\\deep-house-site.

  py -3 build/scripts/pack-deep-house.py [package folder] [output folder]

Unpack them all into one empty folder and play that before uploading. Then:
gh release create deep-house-v<N> <the zips> ..., and point the lines in _redirects at the new tag.
"""
import hashlib
import os
import sys
import zipfile

NAME = "Deep House"
EXE = "Deep House.exe"
PROJECT = os.path.join("C:" + os.sep, "Projects", "DeepHouse")
SOURCE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(PROJECT, "Release", "Windows")
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join("C:" + os.sep, "Scratch", "deep-house-site")
LICENCES = os.path.join(PROJECT, "Licences")
LIMIT = 2 * 1024 ** 3 - 4 * 1024 ** 2  # GitHub's 2 GiB, less a little
ROOM = 2 * 1024 ** 3 - 40 * 1024 ** 2  # and a bit more for the zip's own pages
PACKED = (".ucas", ".pak", ".utoc", ".bk2", ".mp4", ".ogg")  # already packed tight: stored as they are


def find():
    """Every file in the game: (its place in the folder people get, where it is now, its size)."""
    if not os.path.isdir(SOURCE):
        raise SystemExit("No game at " + SOURCE)
    files = []
    for base, inside in ((SOURCE, ""), (LICENCES, "Licences/")):
        for folder, _, names in os.walk(base):
            for name in names:
                full = os.path.join(folder, name)
                rel = inside + os.path.relpath(full, base).replace(os.sep, "/")
                if name.startswith("Manifest_") or name.lower().endswith((".pdb", ".log")) or "/Saved/" in "/" + rel:
                    continue
                if rel == EXE:
                    continue  # somebody's renamed copy: the real one is DeepHouse.exe
                if rel == "DeepHouse.exe":
                    rel = EXE
                files.append((rel, full, os.path.getsize(full)))
    files.sort()
    if not any(r == EXE for r, _, _ in files):
        raise SystemExit("No " + EXE + " (or DeepHouse.exe) in " + SOURCE)
    return files


def share(files):
    """Which zip each file goes in: the big ones first, each into the first with room, the one you start it with last."""
    parts = [[]]
    sizes = [0]
    for f in sorted(files, key=lambda f: -f[2]):
        if f[0] == EXE:
            continue
        if f[2] >= ROOM:
            raise SystemExit("%s is %.2f GiB by itself: set a smaller MaxIoStorePartitionSizeMB." % (f[0], f[2] / 1024 ** 3))
        for i in range(len(parts)):
            if sizes[i] + f[2] < ROOM:
                break
        else:
            parts.append([])
            sizes.append(0)
            i = len(parts) - 1
        parts[i].append(f)
        sizes[i] += f[2]
    parts[-1].append(next(f for f in files if f[0] == EXE))
    return [sorted(p) for p in parts]


def main():
    files = find()
    parts = share(files)
    n = len(parts)
    os.makedirs(OUT, exist_ok=True)
    for old in os.listdir(OUT):
        if old.startswith("DEEP-HOUSE-windows") and old.endswith(".zip"):
            os.remove(os.path.join(OUT, old))
    made = []
    for i, part in enumerate(parts, 1):
        path = os.path.join(OUT, "DEEP-HOUSE-windows.zip" if n == 1 else "DEEP-HOUSE-windows-%d-of-%d.zip" % (i, n))
        with zipfile.ZipFile(path, "w", allowZip64=True) as z:
            if n > 1:
                note = (
                    "DEEP HOUSE comes as %d downloads, and this is number %d.\r\n"
                    "Unpack all of them into this same folder, so %s and everything else end up together, then open %s.\r\n"
                    "They're all at https://qualiacology.com/deep-house/\r\n" % (n, i, EXE, EXE)
                )
                z.writestr("%s/Part %d of %d - read me.txt" % (NAME, i, n), note, compress_type=zipfile.ZIP_DEFLATED)
            for rel, full, _ in part:
                stored = rel.lower().endswith(PACKED)
                z.write(full, NAME + "/" + rel, compress_type=zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED, compresslevel=None if stored else 9)
        size = os.path.getsize(path)
        if size >= LIMIT:
            raise SystemExit("%s is %d bytes: over what one release file may be." % (path, size))
        digest = hashlib.sha256()
        with open(path, "rb") as f:
            for block in iter(lambda: f.read(8 * 1024 * 1024), b""):
                digest.update(block)
        made.append((path, len(part), size, digest.hexdigest()))
    for path, count, size, sha in made:
        print("%s\n  %d files, %d bytes (%.2f GiB, %.2f GB), sha256 %s" % (path, count, size, size / 1024 ** 3, size / 1e9, sha))
    print("%d files in the game; %d in the %d zips. %.2f GB unpacked." % (len(files), sum(m[1] for m in made), n, sum(f[2] for f in files) / 1e9))


if __name__ == "__main__":
    main()
