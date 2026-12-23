"""Read the pixels of a CDP screenshot with the standard library only (ZP-RD2-1: words on a photo need a measured contrast).

brightest(cdp, rect) takes a screenshot of one box of the page and returns the relative luminance (WCAG) of its
brightest pixel; ratio_white(l) is the contrast of white text on that pixel, the worst case inside the box.
"""
import base64
import struct
import zlib


def decode(data):
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    p, idat, w, h, ct = 8, b"", 0, 0, 2
    while p < len(data):
        n, t = struct.unpack(">I4s", data[p:p + 8])
        chunk = data[p + 8:p + 8 + n]
        p += 12 + n
        if t == b"IHDR":
            w, h, depth, ct, _, _, lace = struct.unpack(">IIBBBBB", chunk)
            assert depth == 8 and lace == 0 and ct in (2, 6)
        elif t == b"IDAT":
            idat += chunk
    bpp = 3 if ct == 2 else 4
    raw, stride, prev, rows, q = zlib.decompress(idat), w * bpp, bytearray(w * bpp), [], 0
    for _ in range(h):
        f, line = raw[q], bytearray(raw[q + 1:q + 1 + stride])
        q += 1 + stride
        for i in range(stride):
            a = line[i - bpp] if i >= bpp else 0
            b = prev[i]
            c = prev[i - bpp] if i >= bpp else 0
            if f == 1:
                line[i] = (line[i] + a) & 255
            elif f == 2:
                line[i] = (line[i] + b) & 255
            elif f == 3:
                line[i] = (line[i] + ((a + b) >> 1)) & 255
            elif f == 4:
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                line[i] = (line[i] + (a if pa <= pb and pa <= pc else (b if pb <= pc else c))) & 255
        rows.append(line)
        prev = line
    return w, bpp, rows


def luminance(r, g, b):
    def lin(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)


def brightest(cdp, rect):
    shot = cdp.call("Page.captureScreenshot", format="png", clip={"x": rect[0], "y": rect[1], "width": rect[2], "height": rect[3], "scale": 1})
    w, bpp, rows = decode(base64.b64decode(shot["data"]))
    return max(luminance(row[i], row[i + 1], row[i + 2]) for row in rows for i in range(0, w * bpp, bpp))


def ratio_white(lum):
    return 1.05 / (lum + 0.05)
