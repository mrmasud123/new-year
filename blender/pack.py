import sys
from PIL import Image, ImageFilter
frames, out = sys.argv[1], sys.argv[2]
sheet = Image.new('RGBA', (24 * 160, 4 * 160))
for row, kind in enumerate(('petal', 'heart')):
    for i in range(24):
        cell = Image.open(f'{frames}/{kind}-{i:02d}.png').convert('RGBA')
        sheet.paste(cell, (i * 160, row * 160))
        # Premultiply before blurring so the edges stay clean.
        small = cell.resize((124, 124), Image.LANCZOS)
        soft = Image.new('RGBA', (160, 160)); soft.paste(small, (18, 18))
        soft = soft.convert('RGBa').filter(ImageFilter.GaussianBlur(5)).convert('RGBA')
        sheet.paste(soft, (i * 160, (row + 2) * 160))
sheet.save(out, quality=82, method=6)
