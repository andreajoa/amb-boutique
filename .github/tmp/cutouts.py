import sys
from rembg import remove, new_session
from PIL import Image
src = {
  "burgundy": "public/products/evelisse-cowl-neck-velvet-mini-dress-burgundy-style-23/front-20261026.webp",
  "emerald": "public/products/evelisse-cowl-neck-velvet-mini-dress-emerald-style-07/front-20261026.webp",
  "plum": "public/products/ameixa-velvet-cowl-dress/front-20261026.webp",
}
s = new_session(sys.argv[1] if len(sys.argv) > 1 else "birefnet-general")
outs = {}
for k, p in src.items():
    im = Image.open(p).convert("RGB")
    outs[k] = remove(im, session=s, post_process_mask=True)
# union bbox so the three colorways stay aligned to the pixel
boxes = [o.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox() for o in outs.values()]
l = min(b[0] for b in boxes) - 24; t = max(0, min(b[1] for b in boxes) - 24)
r = max(b[2] for b in boxes) + 24; b = min(1600, max(b[3] for b in boxes) + 8)
print("bbox", boxes, (l, t, r, b))
import os; os.makedirs("out", exist_ok=True)
for k, o in outs.items():
    c = o.crop((l, t, r, b))
    c.save(f"out/velvet-{k}.webp", "WEBP", quality=88, method=6)
    c.resize((c.width // 2, c.height // 2), Image.LANCZOS).save(f"out/velvet-{k}-sm.webp", "WEBP", quality=86, method=6)
    c.save(f"out/velvet-{k}.png")
