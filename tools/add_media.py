#!/usr/bin/env python3
"""Make web versions of a photo or timelapse and add it to the site.

  python3 tools/add_media.py photo ~/Pictures/IMG_1.jpg "Haifa"
  python3 tools/add_media.py clip ~/Videos/sunset.mp4 "Half Dome, Yosemite"

Photos join the gallery, clips join the rotation at the top of the page.
Order, captions and removals: edit media/media.json.
Needs Pillow (pip install pillow), and ffmpeg for clips.
"""
import io, json, re, subprocess, sys
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

MEDIA = Path(__file__).resolve().parent.parent / "media"
Image.MAX_IMAGE_PIXELS = None


def load(path):
    """Open upright and in sRGB, without the camera's metadata."""
    im = Image.open(path)
    icc = im.info.get("icc_profile")
    im = ImageOps.exif_transpose(im).convert("RGB")
    if icc:
        im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile("sRGB"))
    im.info.clear()
    return im


def photo(src, name):
    im = load(src)
    for width in (800, 2000):
        # Panoramas keep a useful height.
        w = min(im.width, max(width, round(width * 0.4 * im.width / im.height)))
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(MEDIA / f"{name}-{width}.webp", quality=80, method=6)
    return {"name": name, "w": im.width, "h": im.height}


def clip(src, name):
    out = MEDIA / f"{name}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-an", "-vf",
                    "scale=w='min(1920,iw)':h=-2,fps=30", "-c:v", "libx264", "-crf", "25", "-preset", "slow",
                    "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out), "-frames:v", "1", "-q:v", "4",
                    str(MEDIA / f"{name}.jpg")], check=True)
    return {"name": name, "type": "video"}


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[1] not in ("photo", "clip"):
        sys.exit(__doc__)
    kind, src, caption = sys.argv[1:]
    listing = MEDIA / "media.json"
    data = json.loads(listing.read_text())
    key = {"photo": "photos", "clip": "hero"}[kind]
    slug = re.sub(r"[^a-z0-9]+", "-", caption.lower()).strip("-") or kind
    used = {x["name"] for x in data["photos"] + data["hero"]}
    name, n = slug, 2
    while name in used:
        name, n = f"{slug}-{n}", n + 1
    item = {**(photo if kind == "photo" else clip)(Path(src).expanduser(), name), "caption": caption}
    data[key].append(item)
    rows = lambda k: ",\n".join("    " + json.dumps(x, ensure_ascii=False) for x in data[k])
    listing.write_text('{\n  "hero": [\n%s\n  ],\n  "photos": [\n%s\n  ]\n}\n' % (rows("hero"), rows("photos")))
    print("Added", name)
