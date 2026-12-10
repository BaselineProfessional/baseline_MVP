"""Build the hosted staff app (app.html) from the Baseline Demo artifact's HTML.

Usage: python3 tools/build_app.py path/to/artifact.html

Keeps the artifact untouched apart from a few hooks: the sign-in gate, the shared
theme, the staff shell (staff.css, staff.js) and two small patches. Every patch must
apply exactly once, so a changed artifact fails loudly instead of shipping half-wired.
"""
import pathlib, sys

HEAD = """<meta name="robots" content="noindex">
<meta name="theme-color" content="#0B0B0C">
<link rel="icon" href="icon.svg?v=2" type="image/svg+xml">
<link rel="icon" href="icon-32.png?v=2" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="apple-touch-icon.png?v=2">
<script src="theme.js"></script>
<script src="auth.js"></script>
<script>if (!BL_AUTH.read()) location.replace('./'); else document.documentElement.classList.add('bl-wait');</script>
<link rel="stylesheet" href="staff.css">
"""

PATCHES = [
    # zone colors follow the theme instead of being fixed at load
    ("const ZC = { g: GRAD.at(.92), y: GRAD.at(.66), r: GRAD.at(.1) };",
     "const ZC = { get g() { return GRAD.at(.92); }, get y() { return GRAD.at(.66); }, get r() { return GRAD.at(.1); } };"),
    # trend charts are drawn at the width they get, so labels stay a readable size
    ("W = 320, H = 96, X0 = 2,",
     "W = (window.BL_CW ? BL_CW() : 320), H = Math.round(96 + (W - 320) * .08), X0 = 2,"),
    ("<title>Baseline Demo</title>", "<title>Baseline</title>"),
]


def build(src: str) -> str:
    for old, new in PATCHES:
        n = src.count(old)
        if n != 1:
            sys.exit(f"patch expected once, found {n}: {old[:60]}")
        src = src.replace(old, new)
    for marker in ("</head>", "</body>"):
        if src.count(marker) != 1:
            sys.exit(f"expected one {marker}")
    src = src.replace("</head>", HEAD + "</head>")
    src = src.replace("</body>", '<script src="staff.js"></script>\n</body>')
    return src


if __name__ == "__main__":
    root = pathlib.Path(__file__).resolve().parent.parent
    out = build(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    (root / "app.html").write_text(out, encoding="utf-8")
    print(f"app.html written, {len(out):,} bytes")
