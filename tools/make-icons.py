# ゲーム内で撮った1枚（1296x1296、軽トラックが中央）から、アプリとWebのアイコン、起動画面、ストア用の画像を作る
# 使い方: python3 tools/make-icons.py 絵.png
import sys, glob, os
from PIL import Image, ImageDraw
src = Image.open(sys.argv[1]).convert('RGB'); n = src.width; R = 'android/app/src/main/res/'; L = Image.LANCZOS
m = int(n * .16); mid = src.crop((m, m, n - m, n - m)) # 端を切り、軽トラックを大きくした方
os.makedirs('docs/store', exist_ok=True)
mid.resize((1024, 1024), L).save('assets/icon-only.png'); src.resize((1024, 1024), L).save('assets/icon-background.png')
mid.resize((512, 512), L).save('docs/store/icon-512.png'); mid.resize((256, 256), L).save('assets/icon-ride.png')
def round_(s, r):
    k = Image.new('L', (s * 4, s * 4)); ImageDraw.Draw(k).rounded_rectangle((0, 0, s * 4 - 1, s * 4 - 1), r * 4, fill=255); i = mid.resize((s, s), L).convert('RGBA'); i.putalpha(k.resize((s, s), L)); return i
for f in glob.glob(R + 'mipmap-*/*.png'):
    s = Image.open(f).width; k = os.path.basename(f)
    if 'background' in k: src.resize((s, s), L).save(f)
    elif 'foreground' in k: Image.new('RGBA', (s, s)).save(f)
    else: round_(s, s // 2 if 'round' in k else s // 5).save(f)
for f in glob.glob(R + 'drawable*/splash.png'):
    w, h = Image.open(f).size; g = Image.new('RGB', (1, 3)); [g.putpixel((0, y), c) for y, c in enumerate([(10, 63, 158), (60, 130, 215), (159, 210, 245)])]
    g = g.resize((w, h), Image.BICUBIC); s = int(min(w, h) * .36); i = round_(s, s // 5); g.paste(i, ((w - s) // 2, (h - s) // 2), i); g.save(f, optimize=True)
