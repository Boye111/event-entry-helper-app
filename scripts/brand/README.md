# Ospiti logo files

The logo is **"Ring and code"**: a gold ring framing a QR corner (the invitation and the gate in one sign).
Chosen on 2026-11-27 from six options. Everything below is made by `python scripts/brand/make-brand.py` from one
drawing, which matches `components/Logo.tsx`. Change the drawing in both places, then run the script again.

## Files in `public/brand/` (also reachable on the live site at `/brand/<file>`)

| File | Use it for |
|---|---|
| `ospiti-mark.svg`, `ospiti-mark-1024.png` | The mark on light backgrounds (gold ring, ink code) |
| `ospiti-mark-on-dark.svg`, `ospiti-mark-on-dark-1024.png` | The mark on dark backgrounds or photos (light-gold ring, ivory code) |
| `ospiti-mark-gold.svg`, `ospiti-mark-black.svg` | One colour: gold foil, embroidery, rubber stamps, faxes |
| `ospiti-logo.svg`, `ospiti-logo-1900.png` | Mark + name, light backgrounds (flyers, documents, email signature) |
| `ospiti-logo-on-dark.svg`, `ospiti-logo-on-dark-1900.png` | Mark + name, dark backgrounds |
| `ospiti-app-icon.svg`, `ospiti-app-icon-1024.png` | Rounded dark square: WhatsApp / Instagram profile picture, app stores |

The PNGs have transparent backgrounds (except the app icon, which is its own dark square). The two `ospiti-logo*`
SVGs name the Playfair Display font; on a computer without it they fall back to Georgia, so use the PNGs when the
exact lettering matters.

## Made for the app

- `app/favicon.ico` (16, 32, 48 px), `app/icon.png` (512 px) and `app/apple-icon.png` (180 px, iPhone home screen).
  Next.js links these automatically.

## Colours

| Name | Hex | Where |
|---|---|---|
| Gold | `#b08d57` | Ring on light backgrounds |
| Light gold | `#d2ae72` | Ring on dark backgrounds |
| Ink | `#2b2622` | Code and name on light backgrounds |
| Ivory | `#faf7f2` | Code and name on dark backgrounds, page background |
| Night | `#131110` | Dark backgrounds, app icon |

Leave clear space around the mark of at least a quarter of its width. Don't stretch it, recolour the ring outside
the golds above, or put the ink version on a dark photo.
