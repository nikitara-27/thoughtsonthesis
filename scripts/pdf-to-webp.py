#!/usr/bin/env python3
"""
Turn the lexicon pages of the thesis PDF into public/pages/a.webp … z.webp.

  pip install pymupdf pillow
  python3 scripts/pdf-to-webp.py thoughtsonthesis.pdf

Options:
  --first 12        PDF page number (1-based) of the "A" page (default 12)
  --dpi 110         output resolution (default 110 -> ~853 x 1100 px)
  --trim 7.75x10    trim size in inches (default 7.75x10)
  --out public/pages

The PDF page includes crop marks, so each page is cropped to its TrimBox.
If the PDF has no TrimBox, the trim size is centred on the page instead.
"""
import argparse
import io
import string
import sys
from pathlib import Path

import pymupdf as fitz
from PIL import Image


def trim_rect(page, trim_w_pt, trim_h_pt):
    tb = page.trimbox
    mb = page.mediabox
    # A real TrimBox is smaller than the MediaBox; otherwise centre the trim size.
    if tb and (tb.width < mb.width - 1 or tb.height < mb.height - 1):
        return fitz.Rect(tb)
    cx = (mb.x0 + mb.x1) / 2
    cy = (mb.y0 + mb.y1) / 2
    return fitz.Rect(cx - trim_w_pt / 2, cy - trim_h_pt / 2, cx + trim_w_pt / 2, cy + trim_h_pt / 2)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('pdf')
    ap.add_argument('--first', type=int, default=12)
    ap.add_argument('--dpi', type=int, default=110)
    ap.add_argument('--trim', default='7.75x10')
    ap.add_argument('--out', default=str(Path(__file__).resolve().parent.parent / 'public' / 'pages'))
    ap.add_argument('--quality', type=int, default=88)
    a = ap.parse_args()

    tw, th = (float(v) * 72 for v in a.trim.lower().split('x'))
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(a.pdf)
    letters = string.ascii_lowercase
    last = a.first - 1 + len(letters)
    if doc.page_count < last:
        sys.exit(f'PDF has {doc.page_count} pages; expected at least {last}.')

    zoom = a.dpi / 72
    for k, letter in enumerate(letters):
        page = doc[a.first - 1 + k]
        clip = trim_rect(page, tw, th)
        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip, alpha=False)
        img = Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')
        dest = out / f'{letter}.webp'
        img.save(dest, 'WEBP', quality=a.quality, method=6)
        print(f'{letter.upper()}  PDF p.{a.first + k}  {img.width}x{img.height}  -> {dest}')


if __name__ == '__main__':
    main()
