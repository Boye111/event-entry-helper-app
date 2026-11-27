"""
Builds the Ospiti logo files in public/brand (+ the app's favicon and icons) from one drawing.
    python scripts/brand/make-brand.py
Needs Google Chrome or Microsoft Edge (renders the PNGs, with transparent backgrounds) and internet access
(the wordmark lockup loads Playfair Display from Google Fonts). Safe to run again; it overwrites the files.
"""
import os
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "brand"
APP = ROOT / "app"

GOLD = "#b08d57"        # ring on light backgrounds
GOLD_LIGHT = "#d2ae72"  # ring on dark backgrounds
INK = "#2b2622"
IVORY = "#faf7f2"
NIGHT = "#131110"


def mark(ring: str, code: str) -> str:
    """The 'Ring and code' mark on a 64x64 grid (same drawing as components/Logo.tsx)."""
    return (
        f'<circle cx="32" cy="32" r="26" fill="none" stroke="{ring}" stroke-width="5"/>'
        f'<rect x="20" y="20" width="14" height="14" rx="2" fill="none" stroke="{code}" stroke-width="3.5"/>'
        f'<rect x="24.5" y="24.5" width="5" height="5" fill="{code}"/>'
        f'<rect x="38" y="20" width="6" height="6" fill="{code}"/>'
        f'<rect x="38" y="38" width="6" height="6" fill="{code}"/>'
        f'<rect x="20" y="38" width="6" height="6" fill="{code}"/>'
        f'<rect x="29" y="38" width="5" height="5" fill="{ring}"/>'
    )


def svg(body: str, w: int = 64, h: int = 64) -> str:
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w * 8}" height="{h * 8}">{body}</svg>\n'


def app_icon(rounded: bool) -> str:
    """Dark square with the light-gold mark: phone home screens, social avatars."""
    bg = f'<rect width="64" height="64" rx="{14 if rounded else 0}" fill="{NIGHT}"/>'
    return bg + f'<g transform="translate(9 9) scale(0.71875)">{mark(GOLD_LIGHT, IVORY)}</g>'


FONT = '<style>@import url("https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@1,500&amp;display=swap");</style>'


def lockup(ring: str, code: str, text: str) -> str:
    """Mark + wordmark. The SVG names the font; the PNG has it drawn in."""
    return (
        f"{FONT}<g transform=\"translate(0 4) scale(0.875)\">{mark(ring, code)}</g>"
        f'<text x="66" y="44" font-family="Playfair Display, Georgia, serif" font-style="italic" font-weight="500" '
        f'font-size="36" fill="{text}" letter-spacing="-0.5">Ospiti</text>'
    )


FILES = {
    "ospiti-mark.svg": svg(mark(GOLD, INK)),                       # light backgrounds
    "ospiti-mark-on-dark.svg": svg(mark(GOLD_LIGHT, IVORY)),        # dark backgrounds / photos
    "ospiti-mark-gold.svg": svg(mark(GOLD, GOLD)),                  # one colour (foil, embroidery, stamps)
    "ospiti-mark-black.svg": svg(mark("#000", "#000")),             # one colour black
    "ospiti-app-icon.svg": svg(app_icon(True)),                     # rounded dark square
    "ospiti-logo.svg": svg(lockup(GOLD, INK, INK), 190, 72),        # mark + name, light backgrounds
    "ospiti-logo-on-dark.svg": svg(lockup(GOLD_LIGHT, IVORY, IVORY), 190, 72),
}

# PNGs: (source svg body, viewBox w, h, output size w, h, output path)
PNGS = [
    (mark(GOLD, INK), 64, 64, 1024, 1024, OUT / "ospiti-mark-1024.png"),
    (mark(GOLD_LIGHT, IVORY), 64, 64, 1024, 1024, OUT / "ospiti-mark-on-dark-1024.png"),
    (app_icon(True), 64, 64, 1024, 1024, OUT / "ospiti-app-icon-1024.png"),
    (lockup(GOLD, INK, INK), 190, 72, 1900, 720, OUT / "ospiti-logo-1900.png"),
    (lockup(GOLD_LIGHT, IVORY, IVORY), 190, 72, 1900, 720, OUT / "ospiti-logo-on-dark-1900.png"),
    (app_icon(False), 64, 64, 180, 180, APP / "apple-icon.png"),   # iPhone home screen (square; iOS rounds it)
    (app_icon(True), 64, 64, 512, 512, APP / "icon.png"),          # browsers / Android
]
ICO_SIZES = [16, 32, 48]


def find_browser() -> str:
    for p in [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
    ]:
        if os.path.exists(p):
            return p
    sys.exit("Chrome or Edge not found")


def render(body: str, vw: int, vh: int, w: int, h: int, out: Path, browser: str, tmp: Path):
    page = tmp / f"{out.stem}.html"
    page.write_text(
        f'<!doctype html><meta charset="utf-8"><style>html,body{{margin:0;background:transparent}}svg{{display:block}}</style>'
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vw} {vh}" width="{w}" height="{h}">{body}</svg>',
        encoding="utf8",
    )
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [browser, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000",
         f"--window-size={w},{h}", "--virtual-time-budget=3000", f"--screenshot={out}", page.as_uri()],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60,
    )


def write_ico(pngs: list[bytes], sizes: list[int], out: Path):
    """ICO file holding PNG images (supported by every current browser)."""
    header = struct.pack("<HHH", 0, 1, len(pngs))
    offset = 6 + 16 * len(pngs)
    entries, data = b"", b""
    for size, png in zip(sizes, pngs):
        entries += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(png), offset + len(data))
        data += png
    out.write_bytes(header + entries + data)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, content in FILES.items():
        (OUT / name).write_text(content, encoding="utf8")
    browser = find_browser()
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        for body, vw, vh, w, h, out in PNGS:
            render(body, vw, vh, w, h, out, browser, tmp)
        icos = []
        for s in ICO_SIZES:
            p = tmp / f"fav-{s}.png"
            render(app_icon(True), 64, 64, s, s, p, browser, tmp)
            icos.append(p.read_bytes())
        write_ico(icos, ICO_SIZES, APP / "favicon.ico")
    for f in sorted(OUT.iterdir()):
        print(f.relative_to(ROOT), f.stat().st_size)
    for f in ("favicon.ico", "icon.png", "apple-icon.png"):
        print(f"app/{f}", (APP / f).stat().st_size)


if __name__ == "__main__":
    main()
