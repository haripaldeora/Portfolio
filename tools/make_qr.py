"""Make assets/contact-qr.svg: a QR code that opens the Contact section of
the site on a phone, where "Save contact" and the links are one tap away.
A short address keeps the code coarse, so any camera reads it at a glance.
Rounded modules, finder squares drawn whole. Usage: pip install segno, then python3 tools/make_qr.py assets/contact-qr.svg"""
import sys
import segno

out = sys.argv[1]
vcard = "https://haripal-deora.vercel.app/#contact"

q = segno.make(vcard, error="M", micro=False, boost_error=False)
rows = [list(r) for r in q.matrix]
n = len(rows)
QUIET = 4
size = n + 2 * QUIET
INK, FINDER = "#16132b", "#3d4fd6"

def in_finder(r, c):
    return (r < 7 and c < 7) or (r < 7 and c >= n - 7) or (r >= n - 7 and c < 7)

parts = []
for r in range(n):
    for c in range(n):
        if rows[r][c] and not in_finder(r, c):
            x, y = c + QUIET + 0.03, r + QUIET + 0.03
            parts.append(f'<rect x="{x:.2f}" y="{y:.2f}" width=".94" height=".94" rx=".2"/>')

finders = []
for (r0, c0) in ((0, 0), (0, n - 7), (n - 7, 0)):
    x, y = c0 + QUIET, r0 + QUIET
    # Outer ring (7x7, one module thick) and the 3x3 eye.
    finders.append(
        f'<path fill-rule="evenodd" d="M{x+0.9} {y}h5.2a0.9 0.9 0 0 1 0.9 0.9v5.2a0.9 0.9 0 0 1-0.9 0.9h-5.2a0.9 0.9 0 0 1-0.9-0.9v-5.2a0.9 0.9 0 0 1 0.9-0.9z'
        f'M{x+1.3} {y+1}h4.4a0.3 0.3 0 0 1 0.3 0.3v4.4a0.3 0.3 0 0 1-0.3 0.3h-4.4a0.3 0.3 0 0 1-0.3-0.3v-4.4a0.3 0.3 0 0 1 0.3-0.3z"/>'
    )
    finders.append(f'<rect x="{x+2}" y="{y+2}" width="3" height="3" rx="0.5"/>')

svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" shape-rendering="geometricPrecision">'
    f'<rect width="{size}" height="{size}" rx="2.4" fill="#ffffff"/>'
    f'<g fill="{INK}">{"".join(parts)}</g>'
    f'<g fill="{FINDER}">{"".join(finders)}</g>'
    "</svg>\n"
)
open(out, "w").write(svg)
print("version", q.version, "modules", n, "bytes", len(svg))
