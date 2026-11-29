"""Build the demo video from real screenshots and text cards (docs/VIDEO.md shot list).

  python3 scripts/make_video.py out/demo.mp4

Every number on screen comes from a Flagsmith screenshot in docs/img or from the
repo's own files. Simulated stages carry a SIMULATED label for their whole time.
Needs Pillow and ffmpeg.
"""
import os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
BG = (14, 18, 30)
INK = (235, 238, 245)
SOFT = (150, 160, 180)
SANS = "/System/Library/Fonts/HelveticaNeue.ttc"
MONO = "/System/Library/Fonts/Menlo.ttc"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "docs", "img")


def font(path, size):
    return ImageFont.truetype(path, size)


def wrap(draw, text, f, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=f) <= width:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def caption(img, text, label=None):
    d = ImageDraw.Draw(img)
    f = font(SANS, 40)
    lines = wrap(d, text, f, W - 200)
    bar = 40 + 54 * len(lines)
    d.rectangle([0, H - bar - 30, W, H], fill=(0, 0, 0))
    y = H - bar - 10
    for ln in lines:
        d.text((100, y), ln, font=f, fill=INK)
        y += 54
    if label:
        lf = font(SANS, 34)
        tw = d.textlength(label, font=lf)
        d.rectangle([W - tw - 80, 30, W - 30, 90], fill=(200, 40, 40))
        d.text((W - tw - 55, 40), label, font=lf, fill=(255, 255, 255))
    return img


def fit(path, box=(W, H - 160)):
    im = Image.open(path).convert("RGB")
    im.thumbnail(box, Image.LANCZOS)
    canvas = Image.new("RGB", (W, H), BG)
    canvas.paste(im, ((W - im.width) // 2, (H - 160 - im.height) // 2 + 10))
    return canvas


def side_by_side(a, b):
    canvas = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(canvas)
    for i, (p, name) in enumerate([(a, "Control (today's hero)"), (b, "Teardown")]):
        im = Image.open(p).convert("RGB")
        im.thumbnail((W // 2 - 60, H - 300), Image.LANCZOS)
        x = 40 + i * (W // 2)
        canvas.paste(im, (x, 110))
        d.text((x, 50), name, font=font(SANS, 40), fill=INK)
    return canvas


def text_card(title, body, mono=False):
    canvas = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(canvas)
    d.text((120, 110), title, font=font(SANS, 56), fill=INK)
    f = font(MONO if mono else SANS, 32 if mono else 40)
    y = 220
    for para in body:
        lines = [para] if mono else wrap(d, para, f, W - 260)
        for ln in lines:
            d.text((140, y), ln, font=f, fill=SOFT if mono else INK)
            y += 46 if mono else 56
        y += 0 if mono else 18
    return canvas


def code_lines():
    src = open(os.path.join(ROOT, "lib", "experiments", "hero-server.ts")).read().splitlines()
    i = next(n for n, l in enumerate(src) if "getIdentityFlags" in l)
    return src[i - 3 : i + 9]


SHOTS = [
    (lambda: fit(os.path.join(IMG, "hero-control-desktop.png")), 12,
     "Tug sells honest measurement: every change against a holdout, intervals that can include zero. So I tested Tug's own home page the same way.", None),
    (lambda: text_card("PREREG.md, written before any data", [
        "Hypothesis: a hero that leads with the free signup-flow teardown gets more clicks on its main button than today's hero.",
        "Metric: hero_cta_click, Occurrence per page view, higher is better. One metric decides.",
        "Minimum sample: 430 exposures in each arm before any decision.",
        "Outcome 4, Underpowered: either arm below 430. No lift is claimed, even if one is displayed.",
        "Readout frozen: Sunday 29 November 2026, 07:00 UTC."]), 18,
     "Written before any data: one hypothesis, one metric, a minimum sample, and what counts as a result. Including 'underpowered'.", None),
    (lambda: side_by_side(os.path.join(IMG, "hero-control-desktop.png"), os.path.join(IMG, "hero-teardown-desktop.png")), 18,
     "Control: today's hero. Variant: lead with the free signup teardown. Nothing else on the page changes.", None),
    (lambda: text_card("lib/experiments/hero-server.ts", code_lines(), mono=True), 18,
     "Flagsmith assigns the version on the server, per page view, before any HTML is sent. No flicker. Any failure falls back to control. Nothing is stored on your device.", None),
    (lambda: fit(os.path.join(IMG, "stage-a.png")), 22,
     "Stage A, simulated: 1,000 page views, both arms 6%. Flagsmith's counts match the simulator exactly (504 and 496). Teardown's chance to beat control: 15%. No winner, as expected.", "SIMULATED"),
    (lambda: fit(os.path.join(IMG, "stage-b.png")), 22,
     "Stage B, simulated: a planted gap, 5% vs 9%. Flagsmith finds it: over 99%, interval +26.8% to +119.3%, which contains the planted +80%. The pipeline can be trusted.", "SIMULATED"),
    (lambda: fit(os.path.join(IMG, "stage-c.png")), 16,
     "Stage C, real visitors on tughq.com at the snapshot: 4 page views (3 and 1). Underpowered: this entry demonstrates the method. No lift is claimed.", None),
    (lambda: text_card("Keeps running", [
        "The experiment stays live until both arms reach 430 page views, or 31 January 2027.",
        "One switch in Flagsmith puts everyone back on control.",
        "Code, plan and results: github.com/ubmids/tug-hero-test"]), 10,
     "One switch in Flagsmith puts everyone back on control. The test keeps running until it has enough data.", None),
]


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "out", "demo.mp4")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    tmp = tempfile.mkdtemp()
    parts = []
    for n, (make, secs, cap, label) in enumerate(SHOTS):
        png = os.path.join(tmp, f"s{n}.png")
        caption(make(), cap, label).save(png)
        mp4 = os.path.join(tmp, f"s{n}.mp4")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", png, "-t", str(secs),
                        "-r", "30", "-vf", "format=yuv420p,fade=t=in:st=0:d=0.4", "-c:v", "libx264",
                        "-preset", "medium", "-crf", "20", mp4], check=True)
        parts.append(mp4)
    lst = os.path.join(tmp, "list.txt")
    open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst,
                    "-c", "copy", "-movflags", "+faststart", out], check=True)
    print(out, sum(s for _, s, _, _ in SHOTS), "s")


if __name__ == "__main__":
    main()
