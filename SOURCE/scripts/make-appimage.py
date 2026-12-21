#!/usr/bin/env python3
"""Turns the self-contained Linux launcher into an AppImage-style single file.

The launcher binary is used as the AppImage "runtime": it already contains the
whole game, so it simply runs. Appended after the end of the ELF is a squashfs
image of a standard AppDir (desktop entry, icons, AppStream data and a copy of
the program), and the ELF identification carries the AppImage type-2 magic, so
desktop-integration tools such as AppImageLauncher recognise it.

usage: make-appimage.py <launcher-binary> <appdir> <output.AppImage>
"""
import os
import shutil
import struct
import subprocess
import sys
import tempfile


def elf_end(data: bytes) -> int:
    if data[:4] != b'\x7fELF' or data[4] != 2 or data[5] != 1:
        raise SystemExit('not a 64-bit little-endian ELF file')
    e_shoff = struct.unpack_from('<Q', data, 0x28)[0]
    e_shentsize, e_shnum = struct.unpack_from('<HH', data, 0x3A)
    end = e_shoff + e_shentsize * e_shnum
    for i in range(e_shnum):
        off = e_shoff + i * e_shentsize
        sh_type = struct.unpack_from('<I', data, off + 4)[0]
        sh_offset, sh_size = struct.unpack_from('<QQ', data, off + 24)
        if sh_type != 8:  # SHT_NOBITS occupies no file space
            end = max(end, sh_offset + sh_size)
    # program segments may in theory extend further; take the max
    e_phoff = struct.unpack_from('<Q', data, 0x20)[0]
    e_phentsize, e_phnum = struct.unpack_from('<HH', data, 0x36)
    for i in range(e_phnum):
        off = e_phoff + i * e_phentsize
        p_offset = struct.unpack_from('<Q', data, off + 8)[0]
        p_filesz = struct.unpack_from('<Q', data, off + 32)[0]
        end = max(end, p_offset + p_filesz)
    return end


def main():
    binary, appdir, out = sys.argv[1:4]
    data = bytearray(open(binary, 'rb').read())
    end = elf_end(bytes(data))
    if end != len(data):
        # keep only the ELF proper; anything after it would confuse the offset
        data = data[:end]
    data[8:11] = b'AI\x02'          # AppImage type 2 magic in e_ident padding
    with tempfile.TemporaryDirectory() as tmp:
        sq = os.path.join(tmp, 'payload.squashfs')
        subprocess.run(['mksquashfs', appdir, sq, '-root-owned', '-noappend', '-comp', 'gzip', '-quiet', '-no-progress'], check=True)
        with open(out, 'wb') as f:
            f.write(data)
            with open(sq, 'rb') as s:
                shutil.copyfileobj(s, f)
    os.chmod(out, 0o755)
    print(f'{out}: ELF {len(data)} bytes + squashfs at offset {len(data)}')


if __name__ == '__main__':
    main()
