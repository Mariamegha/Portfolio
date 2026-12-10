"""Join review renders side by side: python sheet.py <dir> <out.jpg> name1 name2 ..."""
import sys
from pathlib import Path

from PIL import Image

d, out, names = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
ims = [Image.open(d / f"{n}.png").convert("RGB") for n in names]
h = max(i.height for i in ims)
sheet = Image.new("RGB", (sum(i.width for i in ims), h), (40, 40, 40))
x = 0
for i in ims:
    sheet.paste(i, (x, 0))
    x += i.width
sheet.thumbnail((2000, 1200))
sheet.save(out, quality=88)
print("sheet", out, sheet.size)
