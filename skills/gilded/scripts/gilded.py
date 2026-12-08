#!/usr/bin/env python3
"""gilded: build a slide deck once, then export it as HTML, PowerPoint or PDF.

    python gilded.py build deck.json                      # deck.html, the preview you look at in Claude
    python gilded.py build deck.json -f pptx,pdf          # the files the user asked for
    python gilded.py build deck.json -f html --sheet      # plus a contact sheet image to check the slides
    python gilded.py themes                               # list the themes
    python gilded.py brand logo.png                       # suggest brand colors from a logo

The deck spec format is in reference/deck-spec.md. Needs python-pptx for PowerPoint output.
Pillow is strongly recommended: it tints icons, crops photos and measures text so nothing overflows.
"""
import argparse
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(HERE)
sys.path.insert(0, HERE)

try:
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
except ImportError:
    Image = ImageDraw = ImageFilter = ImageFont = None

from out_html import HtmlOut  # noqa: E402

W, H = 13.333, 7.5          # 16:9 slide in inches
MX = 0.75                   # side margin
TOP = 0.6                   # title top
BODY_TOP = 1.95             # content starts here at the latest
BODY_BOTTOM = H - 0.95      # content ends here
CACHE = os.path.join(tempfile.gettempdir(), "gilded-cache")
os.makedirs(CACHE, exist_ok=True)


# ---------------------------------------------------------------- colors

def hex_clean(h):
    return str(h).strip().lstrip("#").upper()


def _to_rgb(h):
    h = hex_clean(h)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def _to_hex(c):
    return "".join(f"{max(0, min(255, round(v * 255))):02X}" for v in c)


def mix(a, b, t):
    """Blend color a toward color b by t (0 to 1)."""
    ca, cb = _to_rgb(a), _to_rgb(b)
    return _to_hex(tuple(x + (y - x) * t for x, y in zip(ca, cb)))


def luminance(h):
    def ch(c):
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(c) for c in _to_rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def ink_on(fill, dark="15171C"):
    """White or dark text, whichever reads better on this fill."""
    return "FFFFFF" if contrast("FFFFFF", fill) >= contrast(dark, fill) else dark


def readable(color, bg, need):
    """The color, made just light or dark enough to reach the contrast ratio `need` on bg. If that can't
    happen on its own side (white text on a pale fill), it switches to the clean ink that reads best."""
    color = hex_clean(color)
    if contrast(color, bg) >= need:
        return color
    own = "FFFFFF" if luminance(color) >= luminance(bg) else "000000"
    if contrast(own, bg) < max(4.5, need * 1.5) and contrast(ink_on(bg), bg) > contrast(own, bg):
        own = None  # this side barely reaches; the other ink reads far better
    if own == "000000" and is_warm(color):
        # orange and amber turn brown when simply darkened, so deepen them toward red instead
        import colorsys
        h, l, sat = colorsys.rgb_to_hls(*_to_rgb(color))
        for k in range(1, 30):
            c = _to_hex(colorsys.hls_to_rgb(((h * 360 - min(22, 2 * k)) % 360) / 360, l * (1 - 0.03 * k), sat))
            if contrast(c, bg) >= need:
                return c
    for k in range(1, 21 if own else 0):
        c = mix(color, own, k * 0.05)
        if contrast(c, bg) >= need:
            return c
    ink = ink_on(bg)
    for k in range(0, 21):
        c = mix(ink, "000000" if ink != "FFFFFF" else "FFFFFF", k * 0.05)
        if contrast(c, bg) >= need:
            return c
    return ink


def is_warm(color):
    """A saturated orange, amber or yellow."""
    import colorsys
    h, l, sat = colorsys.rgb_to_hls(*_to_rgb(color))
    return 15 <= h * 360 <= 75 and sat > 0.4


def is_brown(color):
    """Dark, dull orange or yellow: what warm colors turn into when darkened the plain way."""
    import colorsys
    h, l, sat = colorsys.rgb_to_hls(*_to_rgb(color))
    return 24 <= h * 360 <= 60 and sat > 0.25 and 0.1 < l < 0.42


def item_title(it):
    """Agenda items can be plain text or {"title", "text", "icon"}."""
    return it.get("title", "") if isinstance(it, dict) else str(it)


def ramp_from(accent):
    """Six steps from light to deep around one accent color. Warm accents turn brown when simply darkened,
    so their deep steps lean toward red instead."""
    import colorsys
    h, l, sat = colorsys.rgb_to_hls(*_to_rgb(accent))
    if 15 <= h * 360 <= 75 and sat > 0.4:
        def deeper(dh, k):
            return _to_hex(colorsys.hls_to_rgb(((h * 360 - dh) % 360) / 360, l * k, sat))
        return [mix(accent, "FFFFFF", 0.62), mix(accent, "FFFFFF", 0.4), mix(accent, "FFFFFF", 0.2),
                hex_clean(accent), deeper(10, 0.88), deeper(20, 0.72)]
    return [mix(accent, "FFFFFF", 0.62), mix(accent, "FFFFFF", 0.4), mix(accent, "FFFFFF", 0.2),
            hex_clean(accent), mix(accent, "000000", 0.25), mix(accent, "000000", 0.45)]


# ---------------------------------------------------------------- geometry for freeform shapes

def arc_pts(cx, cy, r, a0, a1, step=3.0, ry=None):
    """Points along a circle from angle a0 to a1 in degrees (clockwise on screen, 0 is to the right)."""
    ry = r if ry is None else ry
    n = max(2, int(abs(a1 - a0) / step) + 1)
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / (n - 1))),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * k / (n - 1)))) for k in range(n)]


def ring_seg(cx, cy, ro, ri, a0, a1, tip=0.0):
    """One piece of a thick ring. With tip, its leading end points forward like an arrow and its trailing
    end is notched, so the pieces read as a loop that turns."""
    rm = (ro + ri) / 2
    pts = arc_pts(cx, cy, ro, a0, a1)
    if tip:
        pts.append((cx + rm * math.cos(math.radians(a1 + tip)), cy + rm * math.sin(math.radians(a1 + tip))))
    pts += arc_pts(cx, cy, ri, a1, a0)
    if tip:
        pts.append((cx + rm * math.cos(math.radians(a0 + tip)), cy + rm * math.sin(math.radians(a0 + tip))))
    return pts


def band_pts(line, thick):
    """A ribbon of even thickness along a center line."""
    left, right = [], []
    for i, (x, y) in enumerate(line):
        x0, y0 = line[max(0, i - 1)]
        x1, y1 = line[min(len(line) - 1, i + 1)]
        dx, dy = x1 - x0, y1 - y0
        L = math.hypot(dx, dy) or 1
        nx, ny = -dy / L * thick / 2, dx / L * thick / 2
        left.append((x + nx, y + ny))
        right.append((x - nx, y - ny))
    return left + right[::-1]


def round_rect_pts(x, y, w, h, radii):
    """A rectangle whose corners (top left, top right, bottom right, bottom left) each have their own radius."""
    tl, tr, br, bl = [min(r, w / 2, h / 2) for r in radii]
    pts = []
    for (cx, cy, r, a0) in ((x + tl, y + tl, tl, 180), (x + w - tr, y + tr, tr, 270),
                            (x + w - br, y + h - br, br, 0), (x + bl, y + h - bl, bl, 90)):
        pts += arc_pts(cx, cy, r, a0, a0 + 90, step=6) if r > 0.001 else [(cx, cy)]
    return pts


def inside_poly(px, py, pts):
    """Even odd test: is the point inside the outline."""
    hit = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > py) != (yj > py) and px < (xj - xi) * (py - yi) / ((yj - yi) or 1e-9) + xi:
            hit = not hit
        j = i
    return hit


# ---------------------------------------------------------------- theme

SAFE_FONTS = {"Arial", "Arial Black", "Georgia", "Verdana", "Trebuchet MS", "Tahoma"}
MONO_FONTS = {"courier", "courier new", "consolas", "menlo", "monaco", "lucida console", "andale mono",
              "sf mono", "source code pro", "fira code", "jetbrains mono", "roboto mono", "ubuntu mono"}

def theme_names():
    return sorted(f[:-5] for f in os.listdir(os.path.join(SKILL, "themes")) if f.endswith(".json"))


def load_theme(name_or_path, brand=None, base_dir="."):
    path = name_or_path
    if not os.path.exists(path):
        path = os.path.join(SKILL, "themes", f"{name_or_path}.json")
    if not os.path.exists(path):
        sys.exit(f"Theme '{name_or_path}' not found. Pick one of: {', '.join(theme_names())}")
    with open(path) as f:
        t = json.load(f)
    c = t["colors"]
    brand = brand or {}
    bc = brand.get("colors") or {}
    for k, v in bc.items():
        c[k] = [hex_clean(x) for x in v] if isinstance(v, list) else hex_clean(v)
    if "accent" in bc and "ramp" not in bc:
        c["ramp"] = ramp_from(c["accent"])
    if brand.get("fonts"):
        t["fonts"].update(brand["fonts"])
    t["font_notes"] = []
    for role, fallback in (("heading", "Arial"), ("body", "Arial")):
        f = t["fonts"].get(role, fallback)
        if f not in SAFE_FONTS:
            why = "a typewriter or terminal style font" if f.lower() in MONO_FONTS or "mono" in f.lower() else \
                "not on every computer"
            t["font_notes"].append(f"{role} font {f} is {why}, so {fallback} is used instead")
            t["fonts"][role] = fallback
    c["ramp"] = [hex_clean(x) for x in c["ramp"]]
    # Quiet text must stay readable on the slide and on cards; every other pairing is checked as it's drawn.
    for key, grounds in (("muted", ("bg", "surface")), ("dark_muted", ("dark_bg",))):
        for g in grounds:
            if c.get(key) and c.get(g):
                c[key] = readable(c[key], c[g], 4.6)
    # The accent used for words must stay readable on the background.
    c["accent_text"] = readable(c["accent"], c["bg"], 3.0)
    c["on_accent"] = ink_on(c["accent"], min(c["text"], c["dark_bg"], key=luminance))
    al = c["accent"]
    while contrast(al, c["dark_bg"]) < 3.0 and luminance(al) < 0.9:
        al = mix(al, "FFFFFF", 0.15)
    c["accent_on_dark"] = al
    t.setdefault("style", {})
    logo = brand.get("logo")
    if logo and not os.path.isabs(logo):
        logo = os.path.join(base_dir, logo)
    t["logo"] = logo if logo and os.path.exists(logo) else None
    return t


# ---------------------------------------------------------------- text measuring

FONT_FILES = {
    "Arial": ("Arial.ttf", "arial.ttf", "LiberationSans-Regular.ttf"),
    "Arial-b": ("Arial Bold.ttf", "arialbd.ttf", "LiberationSans-Bold.ttf"),
    "Georgia": ("Georgia.ttf", "georgia.ttf", "DejaVuSerif.ttf"),
    "Georgia-b": ("Georgia Bold.ttf", "georgiab.ttf", "DejaVuSerif-Bold.ttf"),
    "Verdana": ("Verdana.ttf", "verdana.ttf", "DejaVuSans.ttf"),
    "Verdana-b": ("Verdana Bold.ttf", "verdanab.ttf", "DejaVuSans-Bold.ttf"),
    "Trebuchet MS": ("Trebuchet MS.ttf", "trebuc.ttf", "DejaVuSans.ttf"),
    "Trebuchet MS-b": ("Trebuchet MS Bold.ttf", "trebucbd.ttf", "DejaVuSans-Bold.ttf"),
    "Tahoma": ("Tahoma.ttf", "tahoma.ttf", "DejaVuSans.ttf"),
    "Tahoma-b": ("Tahoma Bold.ttf", "tahomabd.ttf", "DejaVuSans-Bold.ttf"),
    "Arial Black": ("Arial Black.ttf", "ariblk.ttf", "DejaVuSans-Bold.ttf"),
    "Arial Black-b": ("Arial Black.ttf", "ariblk.ttf", "DejaVuSans-Bold.ttf"),
}
FONT_DIRS = ["/System/Library/Fonts/Supplemental", "/Library/Fonts", os.path.expanduser("~/Library/Fonts"),
             "C:/Windows/Fonts", "/usr/share/fonts", "/usr/local/share/fonts"]
WIDTH_FACTOR = {"Arial Black": 0.66, "Arial": 0.52, "Georgia": 0.55, "Verdana": 0.62, "Trebuchet MS": 0.52, "Tahoma": 0.53}
_font_cache = {}


def _find_font_file(fname):
    for d in FONT_DIRS:
        if not os.path.isdir(d):
            continue
        p = os.path.join(d, fname)
        if os.path.exists(p):
            return p
        for root, _, files in os.walk(d):
            if fname in files:
                return os.path.join(root, fname)
    return None


def _pil_font(font, bold):
    key = (font, bold)
    if key not in _font_cache:
        f = None
        if ImageFont is not None:
            for fname in FONT_FILES.get(font + ("-b" if bold else ""), ()):
                p = _find_font_file(fname)
                if p:
                    try:
                        f = ImageFont.truetype(p, 100)
                        break
                    except OSError:
                        pass
        _font_cache[key] = f
    return _font_cache[key]


def text_width(s, font, size, bold=False):
    """Width of a string in inches."""
    f = _pil_font(font, bold)
    if f is not None:
        return f.getlength(s) / 100 * size / 72
    return len(s) * WIDTH_FACTOR.get(font, 0.55) * (1.07 if bold else 1) * size / 72


def count_lines(text, font, size, width, bold=False):
    lines = 0
    for para in str(text).split("\n"):
        words = para.split()
        if not words:
            lines += 1
            continue
        cur, n = "", 1
        for w in words:
            trial = (cur + " " + w).strip()
            if text_width(trial, font, size, bold) <= width or not cur:
                cur = trial
            else:
                n += 1
                cur = w
        lines += n
    return lines


def strip_marks(s):
    return str(s).replace("[", "").replace("]", "")


def runs_of(s):
    """'Grow [faster] now' -> [('Grow ', False), ('faster', True), (' now', False)]"""
    import re
    out = []
    for part in re.split(r"(\[[^\]]*\])", str(s)):
        if part:
            out.append((part[1:-1], True) if part.startswith("[") and part.endswith("]") else (part, False))
    return out


# ---------------------------------------------------------------- engine

def strings_in(v):
    if isinstance(v, str):
        yield v
    elif isinstance(v, dict):
        for x in v.values():
            yield from strings_in(x)
    elif isinstance(v, list):
        for x in v:
            yield from strings_in(x)


PLACEHOLDER = re.compile(r"^(your|add|insert|tbd|todo|name|date|xx)\b|placeholder", re.I)


class Deck:
    """Lays out slides and sends every shape to each output (HTML, PowerPoint)."""

    def __init__(self, theme, spec, outs, base_dir="."):
        self.t = theme
        self.c = theme["colors"]
        self.spec = spec
        self.outs = outs
        self.hfont = theme["fonts"]["heading"]
        self.bfont = theme["fonts"]["body"]
        self.page = 0
        self.base_dir = base_dir
        self.warnings = []
        sh = theme["style"].get("shadow")
        self.shadows = "lift" if sh == "lift" else bool(sh)
        self.layers = []        # what has been painted on this slide, for the contrast check
        self.icon_crowded = []  # icons that touch the edge of the shape they sit on
        self.geo = {}           # where each shape handle sits, so text placed inside it can be checked
        self.round_shapes = set()  # handles whose text area in PowerPoint and Keynote is the box inside them
        self.contrast_fixes = []
        self.contrast_checked = 0
        self.fonts_used = {}        # font: pieces of text, for the proof
        self.type_fixes = []        # (page, what) when a font or spacing rule was enforced
        self.small_text = []        # (page, size, words) for text set under 10 pt
        self.shape_notes = []       # (page, what) for shapes that blend in or turn muddy
        self.rasters = []           # (page, kind, name, pixels per inch where shown), for the sharpness proof
        self.slide_bg = hex_clean(self.c["bg"])
        import colorsys
        hue = colorsys.rgb_to_hls(*_to_rgb(self.c["accent"]))[0] * 360
        # light orange, amber and yellow accents go brown when blended with dark colors or darkened
        self.warm = 15 <= hue <= 75 and contrast("FFFFFF", self.c["accent"]) < 3.5
        # a theme whose own accent is brown may use brown on purpose
        _, al, asat = colorsys.rgb_to_hls(*_to_rgb(self.c["accent"]))
        self.warm_brown = 18 <= hue <= 60 and al < 0.42

    # ---- primitives

    def radius(self, w, h):
        style = self.t["style"].get("corners", "soft")
        ss = min(w, h)
        if style == "pill":
            return ss / 2 if ss < 1.2 else 0.32
        return {"square": 0.0, "soft": 0.1, "round": 0.2}.get(style, 0.1)

    def box(self, x, y, w, h, fill=None, shape="rect", line=None, line_w=1.0, shadow=False, alpha=None,
            rotation=0, radius=None, **extra):
        if shape == "pill":
            shape, radius = "rounded", min(w, h) / 2
        elif shape == "rounded" and radius is None:
            radius = self.radius(w, h)
        b = dict(x=x, y=y, w=w, h=h, fill=fill, shape=shape, line=line, line_w=line_w, shadow=shadow,
                 alpha=alpha, rotation=rotation, radius=radius or 0, **extra)
        self._paint(b)
        handles = [o.box(b) for o in self.outs]
        self.geo[id(handles)] = (x, y, w, h, rotation)
        if shape in ("circle", "donut", "hexagon", "diamond", "triangle"):
            self.round_shapes.add(id(handles))
        else:  # a freed handle's id can come back for a new shape
            self.round_shapes.discard(id(handles))
        return handles

    def poly(self, pts, fill=None, line=None, line_w=1.0, shadow=False, alpha=None, closed=True, **extra):
        """A freeform outline from points in inches: filled, or a stroked line when closed is False."""
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        x, y = min(xs), min(ys)
        w, h = max(0.01, max(xs) - x), max(0.01, max(ys) - y)
        b = dict(x=x, y=y, w=w, h=h, fill=fill if closed else None, shape="poly", pts=[tuple(p) for p in pts],
                 closed=closed, line=line, line_w=line_w, shadow=shadow, alpha=alpha, rotation=0, radius=0, **extra)
        if closed:
            self._paint(b)
        handles = [o.box(b) for o in self.outs]
        self.geo[id(handles)] = (x, y, w, h, 0)
        self.round_shapes.discard(id(handles))
        return handles

    def stroke(self, pts, color, width=2.0, alpha=None):
        """A smooth open line through the points, width in points."""
        return self.poly(pts, None, line=color, line_w=width, closed=False, alpha=alpha)

    # ---- contrast: every piece of text and every icon is checked against what is really under it

    def _proof_shape(self, b):
        """Flag a filled shape that vanishes into what is behind it, or a fill that turns muddy brown."""
        fill = b.get("fill")
        if not fill or b.get("gradient") or b.get("decor") or b["shape"] in ("arc", "donut"):
            return
        fill = hex_clean(fill)
        import colorsys
        h, l, sat = colorsys.rgb_to_hls(*_to_rgb(fill))
        palette = {hex_clean(v) for v in self.c.values() if isinstance(v, str)}
        if fill not in palette and is_brown(fill) and not self.warm_brown:
            self.shape_notes.append((self.page, f"#{fill} reads as muddy brown"))
        if b.get("alpha") is not None or b.get("line") or b.get("shadow") or min(b["w"], b["h"]) < 0.35:
            return
        under = self.bg_at(b["x"] + b["w"] / 2, b["y"] + b["h"] / 2)
        if under and under[0] == fill and fill != self.slide_bg:
            return  # pieces of one shape in one color, like an arrow's head on its shaft
        if under and contrast(fill, under[0]) < 1.04:
            self.shape_notes.append((self.page, f"a #{fill} shape almost vanishes on #{under[0]}"))

    def _paint(self, b):
        """Remember a filled shape as a background that text may later sit on."""
        self._proof_shape(b)
        if b["shape"] in ("arc", "donut") or min(b["w"], b["h"]) < 0.12:
            return
        cols = list(b["gradient"]) if b.get("gradient") else ([b["fill"]] if b.get("fill") else [])
        if not cols:
            return
        cx, cy = b["x"] + b["w"] / 2, b["y"] + b["h"] / 2
        if b.get("alpha") is not None and b["alpha"] < 100:
            under = self.bg_at(cx, cy)
            if under is None:
                cols = None
            else:
                cols = [mix(u, c, b["alpha"] / 100) for u in under for c in cols]
        self.layers.append((b["x"], b["y"], b["w"], b["h"], b["shape"], b.get("rotation") or 0,
                            [hex_clean(c) for c in cols] if cols else None, b.get("pts")))

    @staticmethod
    def _in_layer(layer, px, py):
        x, y, w, h, shape, rot = layer[:6]
        if shape == "poly":
            return inside_poly(px, py, layer[7])
        dx, dy = px - (x + w / 2), py - (y + h / 2)
        if rot:
            a = math.radians(rot)
            dx, dy = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a)
        hw, hh = w / 2, h / 2
        if shape == "circle":
            return (dx / hw) ** 2 + (dy / hh) ** 2 <= 1
        if shape == "diamond":
            return abs(dx) / hw + abs(dy) / hh <= 1
        return abs(dx) <= hw and abs(dy) <= hh

    def bg_at(self, px, py):
        """The colors under a point: the topmost filled shape there, or the slide. None over a photo."""
        for layer in reversed(self.layers):
            if self._in_layer(layer, px, py):
                return layer[6]
        return [self.slide_bg]

    def _check_icon_room(self, name, x, y, size):
        """An icon drawn on a shape needs room on every side. Lucide icons fill a circle about 0.92 of their
        box, so that circle plus a margin of a tenth of the icon must stay inside the shape behind its center."""
        cx, cy = x + size / 2, y + size / 2
        under = next((ly for ly in reversed(self.layers) if self._in_layer(ly, cx, cy)), None)
        if under is None or under[6] is None:
            return
        r = size * 0.56
        for k in range(16):
            a = 2 * math.pi * k / 16
            if not self._in_layer(under, cx + r * math.cos(a), cy + r * math.sin(a)):
                self.icon_crowded.append((self.page, name))
                return

    def _worst_bg(self, color, points):
        worst = None
        for px, py in points:
            cols = self.bg_at(px, py)
            if cols is None:
                return None
            for c in cols:
                if worst is None or contrast(color, c) < contrast(color, worst):
                    worst = c
        return worst

    def _legible(self, color, need, points, what):
        bg = self._worst_bg(color, points)
        if bg is None:
            return color
        self.contrast_checked += 1
        fixed = readable(color, bg, need)
        if fixed != hex_clean(color):
            self.contrast_fixes.append((self.page, what, hex_clean(color), bg, fixed))
        if is_brown(fixed) and not self.warm_brown and fixed not in {hex_clean(v) for v in self.c.values()
                                                                     if isinstance(v, str)}:
            self.shape_notes.append((self.page, f"{what} #{fixed} reads as muddy brown"))
        return fixed

    def text(self, x, y, w, h, content, size=18, color=None, font=None, bold=False, align="l", anchor="t",
             minimum=None, spacing=1.12, accent=None, bullets=False, italic=False, gap=0.35, letter=0,
             fit=True, into=None, bullet_color=None, rotation=0, check=True):
        """Add text that fits its box. content is a string or a list of paragraphs.
        Words in [brackets] get the accent color."""
        font = font or self.bfont
        # the proof: only the theme's two fonts, and never spaced out letters (they read like a terminal)
        if font not in (self.hfont, self.bfont):
            self.type_fixes.append((self.page, f"{font} swapped for {self.bfont}"))
            font = self.bfont
        if letter:
            self.type_fixes.append((self.page, "letter spacing removed"))
            letter = 0
        if font == "Arial Black":
            bold = False  # the face is already black; asking for bold makes apps fake an even heavier one
        paras = content if isinstance(content, list) else [content]
        paras = [str(p) for p in paras if p is not None and str(p) != ""]
        if not paras:
            return
        indent = 0.32 * size / 20 if bullets else 0
        use_gap = gap if (bullets or len(paras) > 1) else 0
        if fit:
            minimum = minimum or max(12, int(size * 0.7))
            while size > minimum and self._height(paras, font, size, w - indent, bold, spacing, use_gap) > h:
                size -= 1
            if bullets:
                indent = 0.32 * size / 20
            if self._height(paras, font, size, w - indent, bold, spacing, use_gap) > h * 1.08:
                self.warnings.append(f"slide {self.page}: text may overflow: '{strip_marks(paras[0])[:50]}'")
        # Never let an app break a word: PowerPoint and Keynote split any word wider than its box.
        longest = max((wd for p in paras for wd in strip_marks(p).split()),
                      key=lambda wd: text_width(wd, font, size, bold), default="")
        room = (w - indent) * 0.92  # Keynote and PowerPoint measure a little wider than the browser
        if longest and text_width(longest, font, size, bold) > room:
            floor = 8
            while size > floor and text_width(longest, font, size, bold) > room:
                size -= 1
            if minimum and size < minimum:
                self.warnings.append(f"slide {self.page}: the word '{longest}' is too long for its space, so its "
                                     f"text was made smaller; use a shorter word")
        self.fonts_used[font] = self.fonts_used.get(font, 0) + 1
        if size < 10:
            self.small_text.append((self.page, size, strip_marks(paras[0])[:40]))
        color = color or self.c["text"]
        accent = accent or self.c["accent_text"]
        if into is not None and id(into) in self.geo:
            gx, gy, gw, gh, _ = self.geo[id(into)]
            pts = [(gx + gw / 2, gy + gh / 2)]
        else:
            th = min(h, self._height(paras, font, size, w - indent, bold, spacing, use_gap))
            tw = min(w, max(text_width(strip_marks(p), font, size, bold) for p in paras))
            tx = x + {"l": 0, "c": (w - tw) / 2, "r": w - tw}.get(align, 0)
            ty = y + {"t": 0, "m": (h - th) / 2, "b": h - th}.get(anchor, 0)
            if rotation:  # turn the text block about the box center
                cx, cy = x + w / 2, y + h / 2
                a = math.radians(rotation)
                def rot(px, py):
                    dx, dy = px - cx, py - cy
                    return cx + dx * math.cos(a) - dy * math.sin(a), cy + dx * math.sin(a) + dy * math.cos(a)
            else:
                def rot(px, py):
                    return px, py
            pts = [rot(tx + tw * f, ty + th / 2) for f in (0.15, 0.5, 0.85)]
        heavy = bold or font == "Arial Black"
        need = 3.0 if (size >= 24 or (heavy and size >= 18.5)) else 4.5
        kind = "large text" if need == 3.0 else "text"
        if check:
            color = self._legible(color, need, pts, kind)
        if check and any("[" in p for p in paras):
            accent = self._legible(accent, need, pts, "highlighted " + kind)
        t = dict(x=x, y=y, w=w, h=h, paras=[runs_of(p) for p in paras], size=size,
                 color=color, accent=accent, font=font, bold=bold,
                 italic=italic, align=align, anchor=anchor, spacing=spacing, gap=use_gap, bullets=bullets,
                 indent=indent, bullet_color=bullet_color or self.c["accent"], letter=letter, rotation=rotation)
        for i, o in enumerate(self.outs):
            o.text(t, into=into[i] if into else None)

    @staticmethod
    def _height(paras, font, size, width, bold, spacing, gap):
        lines = sum(count_lines(strip_marks(p), font, size, width, bold) for p in paras)
        return lines * size * 1.2 * spacing / 72 + gap * size / 72 * max(0, len(paras) - 1)

    def label_in(self, handle, w, h, content, size, color, bold=True, font=None, minimum=None):
        """Centered text inside a shape made by box(). PowerPoint and Keynote lay out text in a circle or a
        hexagon only within the box that fits inside it, about 70% of its width, so it is measured that way."""
        k = 0.7 if id(handle) in self.round_shapes else 0.86
        self.text(0, 0, w * k, h * k, content, size, color, font=font or self.hfont, bold=bold, align="c",
                  anchor="m", minimum=minimum, into=handle)

    def image(self, path, x, y, w, h, shape="rect", radius=0):
        self.layers.append((x, y, w, h, "diamond" if shape == "diamond" else ("circle" if shape == "circle" else "rect"),
                            0, None))
        for o in self.outs:
            o.image(path, x, y, w, h, shape, radius)

    def icon(self, name, x, y, size, color):
        if not name:
            return
        src = os.path.join(SKILL, "icons", f"{name}.png")
        if not os.path.exists(src):
            self.warnings.append(f"slide {self.page}: no icon called '{name}' (see the icons folder)")
            return
        c0 = (x + size / 2, y + size / 2)
        self._check_icon_room(name, x, y, size)
        color = self._legible(color, 3.0, [c0, (x + size * 0.25, y + size / 2), (x + size * 0.75, y + size / 2)],
                              "icon")
        tinted = None
        if Image is not None:
            tinted = os.path.join(CACHE, f"icon-{name}-{color}.png")
            if not os.path.exists(tinted):
                im = Image.open(src).convert("RGBA")
                solid = Image.new("RGBA", im.size, tuple(int(color[i:i + 2], 16) for i in (0, 2, 4)) + (255,))
                solid.putalpha(im.getchannel("A"))
                solid.save(tinted)
        if Image is not None:
            with Image.open(src) as im:
                self._note_raster("icon", name, im.size[0] / max(size, 0.01))
        for o in self.outs:
            o.icon(src, tinted, x, y, size, color)

    def _note_raster(self, kind, name, ppi, *rest):
        """Remember a picture and how many of its pixels land on each inch of the slide. Below about 150 it
        looks soft on a projector or a sharp laptop screen; below 100 it looks blurry anywhere."""
        self.rasters.append((self.page, kind, name, ppi))

    def resolve(self, path):
        if not path:
            return None
        p = path if os.path.isabs(path) else os.path.join(self.base_dir, path)
        return p if os.path.exists(p) else None

    def picture(self, path, x, y, w, h, shape="rect", placeholder_icon="image"):
        """A photo cropped to fill its frame, clipped to a shape. A tinted frame with an icon when there is none."""
        real = self.resolve(path)
        if shape == "pill":
            shape_r = ("rounded", min(w, h) / 2)
        elif shape == "rounded":
            shape_r = ("rounded", self.radius(w, h))
        else:
            shape_r = (shape, 0)
        if not real:
            if path:
                self.warnings.append(f"slide {self.page}: image not found: {path}")
            self.box(x, y, w, h, mix(self.c["accent"], self.c["bg"], 0.82),
                     shape="rounded" if shape == "rect" else shape)
            s = min(w, h) * 0.3
            self.icon(placeholder_icon, x + (w - s) / 2, y + (h - s) / 2, s, self.c["accent"])
            return
        crop = real
        if Image is not None:
            im = Image.open(real).convert("RGB")
            target = w / h
            iw, ih = im.size
            if iw / ih > target:
                nw = int(ih * target)
                im = im.crop(((iw - nw) // 2, 0, (iw - nw) // 2 + nw, ih))
            else:
                nh = int(iw / target)
                top = max(0, int((ih - nh) * 0.35))
                im = im.crop((0, top, iw, top + nh))
            # keep up to 260 pixels per inch of the frame: sharp on a 4K screen, and never scaled up
            cap = int(w * 260)
            if im.size[0] > cap:
                im = im.resize((cap, max(1, int(cap / target))), Image.LANCZOS)
                # shrinking softens fine detail a little; a light unsharp mask brings it back
                im = im.filter(ImageFilter.UnsharpMask(radius=1.0, percent=55, threshold=2))
            self._note_raster("photo", os.path.basename(real), im.size[0] / w, x, y, w, h, im)
            key = hashlib.md5(f"{real}{os.path.getmtime(real)}{w:.2f}{h:.2f}".encode()).hexdigest()[:12]
            crop = os.path.join(CACHE, f"img2-{key}.jpg")
            im.save(crop, quality=92, subsampling=0)
        self.image(crop, x, y, w, h, shape_r[0], shape_r[1])

    def ramp(self, n):
        """n colors from the theme ramp, light to deep."""
        r = self.c["ramp"]
        if n == 1:
            return [self.c["accent"]]
        if n <= len(r):
            start = 0 if n >= 5 else 1
            return [r[round(start + i * (len(r) - 1 - start) / (n - 1))] for i in range(n)]
        return [r[i % len(r)] for i in range(n)]

    def spectrum(self, n):
        """n colors that drift from a lighter, cooler take on the accent to a deeper one, like the
        multi hue infographic packs. Warm accents drift toward red so they never turn brown."""
        import colorsys
        h, l, sat = colorsys.rgb_to_hls(*_to_rgb(self.c["accent"]))
        hue = h * 360
        warm = 15 <= hue <= 75
        drift = -26 if warm else 40
        sat = max(sat, 0.45) if sat > 0.15 else sat  # grays stay gray
        out = []
        for i in range(n):
            t = i / max(1, n - 1)
            hh = ((hue + drift * t) % 360) / 360
            ll = min(0.72, max(0.22, l * (1.12 - 0.36 * t)))
            c = _to_hex(colorsys.hls_to_rgb(hh, ll, sat))
            # white icons and numbers sit on these, even at the light end of the gradient
            while contrast("FFFFFF", mix(c, "FFFFFF", 0.12)) < 3.2 and ll > 0.2:
                ll -= 0.012 if warm else 0.02
                if warm:  # darkened orange reads as brown, so lean toward red as it deepens
                    hh = (hh - 3 / 360) % 1
                c = _to_hex(colorsys.hls_to_rgb(hh, ll, sat))
            out.append(c)
        return out

    def grad(self, c, angle=135):
        """A soft two stop gradient on one color, light at the top left."""
        return dict(gradient=(mix(c, "FFFFFF", 0.12), mix(c, "000000", 0.1)), grad_angle=angle)

    def on_dark(self, t):
        """The accent blended into the dark color by t. Warm accents would turn brown, so they get a lighter
        shade of the dark color instead."""
        if self.warm:
            return mix(self.c["dark_bg"], "FFFFFF", t * 0.4)
        return mix(self.c["dark_bg"], self.c["accent"], t)

    def edge(self, bleed):
        """The leftmost x a diagram may reach when it bleeds past the margin; a rail tracker on the left keeps
        it clear."""
        if getattr(self, "track_style", None) == "rail" and self.track_names:
            return max(MX - bleed, 0.72)
        return MX - bleed

    def tint(self, color, ground, t):
        """color faded into ground by t. A warm color faded into a dark ground turns brown, so there it
        becomes a lighter step of the ground instead."""
        if luminance(ground) < 0.2 and is_warm(color):
            return mix(ground, "FFFFFF", max(0.06, (1 - t) * 0.5))
        return mix(color, ground, t)

    def card(self, x, y, w, h, **kw):
        """A floating tile: the lighter of the slide and surface colors with a shadow in themes that have
        shadows, a tinted card in flat ones."""
        light = max(self.c["bg"], self.c["surface"], key=luminance)
        return self.box(x, y, w, h, light if self.shadows else self.c["surface"], shape="rounded",
                        shadow=self.shadows or False, line=self.surface_line(), **kw)

    def band(self):
        """A soft tone, a step darker than the slide, for floating cards to sit over."""
        if luminance(self.c["surface"]) < luminance(self.c["bg"]):
            return self.c["surface"]
        return mix(self.c["bg"], self.c["line"], 0.45)

    def surface_line(self):
        """Cards need an outline when they would vanish into the background."""
        if self.shadows:
            return None
        return self.c["line"] if contrast(self.c["surface"], self.c["bg"]) < 1.08 else None

    # ---- slide frame

    def new_slide(self, s, dark=False):
        self.page += 1
        bg = self.c["dark_bg"] if dark else self.c["bg"]
        self.slide_bg = hex_clean(bg)
        self.layers = []
        self.geo = {}
        self.round_shapes = set()
        dots = (not dark) and self.t["style"].get("background") == "dots"
        dot_color = mix(self.c["line"], "000000", 0.12)
        dots_png = self._dots_png(dot_color) if dots else None
        for o in self.outs:
            o.begin_slide(bg, dots=dots_png if dots else None, notes=s.get("notes"), dot_color=dot_color)
        if not dark:
            self.backdrop()

    def backdrop(self):
        """Large soft circles bleeding off opposite corners, so the canvas and the content read as one
        surface. They swap corners from slide to slide for rhythm. A theme can turn them off with
        "backdrop": "none"."""
        if self.t["style"].get("backdrop", "orbs") == "none":
            return
        bg, acc = self.c["bg"], self.c["accent"]
        if luminance(bg) < 0.2:  # a dark canvas: a faint glow of the accent and a lighter blob
            big = mix(bg, "FFFFFF", 0.04) if self.warm else mix(bg, acc, 0.08)
            small = mix(bg, "FFFFFF", 0.04)
        elif luminance(bg) < 0.95:  # a tinted canvas: lighter blobs, like light falling on it
            big, small = mix(bg, "FFFFFF", 0.75), mix(bg, self.c["line"], 0.55)
        else:  # a white canvas: the faintest wash of the accent
            big, small = mix(bg, acc, 0.045), mix(bg, self.c["line"], 0.6)
        if self.page % 2 == 0:
            self.box(W - 0.2 - 3.5, -0.6 - 3.5, 7.0, 7.0, big, shape="circle", decor=True)
            self.box(0.3 - 1.5, H + 0.2 - 1.5, 3.0, 3.0, small, shape="circle", decor=True)
        else:
            self.box(W + 0.4 - 3.75, H + 0.3 - 3.75, 7.5, 7.5, big, shape="circle", decor=True)
            self.box(-0.2 - 1.3, -0.3 - 1.3, 2.6, 2.6, small, shape="circle", decor=True)

    def _dots_png(self, dot_color):
        if Image is None:
            return None
        path = os.path.join(CACHE, f"dots2-{self.c['bg']}-{dot_color}.png")
        if not os.path.exists(path):
            scale = 220  # pixels per inch, so the texture stays crisp on a big or sharp screen
            im = Image.new("RGB", (int(W * scale), int(H * scale)), tuple(int(self.c["bg"][i:i + 2], 16) for i in (0, 2, 4)))
            d = ImageDraw.Draw(im)
            dot = tuple(int(dot_color[i:i + 2], 16) for i in (0, 2, 4))
            step = 0.2 * scale
            yy = step / 2
            while yy < im.size[1]:
                xx = step / 2
                while xx < im.size[0]:
                    r = 1.3 * scale / 100
                    d.ellipse((xx - r, yy - r, xx + r, yy + r), fill=dot)
                    xx += step
                yy += step
            im.save(path)
        return path

    def chrome(self, dark=False):
        """Page number, footer and logo on content slides."""
        style = self.t["style"].get("chrome", "footer")
        muted = self.c["dark_muted"] if dark else self.c["muted"]
        footer = self.spec.get("footer", "")
        track = getattr(self, "track_style", None) if self.track_names else None
        if track == "bar" or style == "pill":
            # the footer in a soft pill and the page number in a disc, so neither floats on the slide
            base = mix(self.c["dark_bg"], "FFFFFF", 0.08) if dark else mix(self.c["line"], self.c["bg"], 0.35)
            d = 0.42
            disc = self.box(W - MX - d, H - 0.61, d, d, self.c["accent"], shape="circle")
            self.label_in(disc, d, d, f"{self.page:02d}", 11, self.c["on_accent"], font=self.bfont, minimum=10)
            if footer and track != "bar":
                fw = text_width(footer, self.bfont, 10, False) / 0.86 + 0.4
                pill = self.box(MX, H - 0.55, fw, 0.3, base, shape="pill")
                self.label_in(pill, fw, 0.3, footer, 10, muted, bold=False, font=self.bfont, minimum=10)
        elif style == "rail":
            if footer and track != "rail":
                self.text(0.42 - 2.5, H / 2 - 0.14, 5.0, 0.28, footer, 10, muted, bold=True,
                          align="c", anchor="m", fit=False, rotation=-90)
            self.text(W - MX - 1.2, H - 0.6, 1.2, 0.3, f"{self.page:02d}", 12, self.c["text"] if not dark
                      else self.c["dark_text"], font=self.hfont, bold=True, align="r", fit=False)
            self.box(W - MX - 0.35, H - 0.26, 0.35, 0.05, self.c["accent"])
        elif style == "tile":
            tile = self.box(0, H - 0.62, 0.62, 0.62,
                            self.c["surface"] if not dark else mix(self.c["dark_bg"], "FFFFFF", 0.08))
            self.label_in(tile, 0.62, 0.62, str(self.page), 10, muted, bold=False, font=self.bfont)
            self.box(0.28, H / 2 - 0.06, 0.3, 0.025, muted)
            self.box(0.28, H / 2 + 0.04, 0.18, 0.025, muted)
            if footer:
                self.text(0.9, H - 0.45, 6, 0.3, footer, 10, muted, fit=False)
        else:
            self.text(MX, H - 0.55, 7, 0.3, footer, 10, muted, fit=False)
            self.text(W - MX - 1, H - 0.55, 1, 0.3, str(self.page), 10, muted, align="r", fit=False)
        self.tracker(dark)
        if self.t.get("logo"):
            self.logo(W - MX, 0.5, 0.42)

    def logo(self, right, top, height, left=None):
        path = self.t["logo"]
        ratio = 3.0
        if Image is not None:
            with Image.open(path) as im:
                ratio = im.size[0] / im.size[1]
        w = min(height * ratio, 2.2)
        x = left if left is not None else right - w
        if Image is not None and not path.lower().endswith(".svg"):
            with Image.open(path) as im:
                self._note_raster("logo", os.path.basename(path), im.size[0] / w)
        self.image(path, x, top, w, w / ratio)

    def ht(self, t):
        """A title as the theme writes it: as is, or in capitals ending in a full stop."""
        t = str(t or "")
        st = self.t["style"]
        if st.get("title_case") == "upper":
            t = t.upper()
        if st.get("title_stop") and t and strip_marks(t).rstrip()[-1:] not in ".!?:":
            t = t.rstrip() + "."
        return t

    def title_bar(self, x, y, dark=False):
        if self.t["style"].get("title_bar"):
            self.box(x, y, 0.75, 0.07, self.c["accent"])
            return 0.3
        return 0

    def title(self, s, dark=False, width=None, x=MX, size=34):
        color = self.c["dark_text"] if dark else self.c["text"]
        acc = self.c["accent_on_dark"] if dark else self.c["accent_text"]
        width = width or (W - 2 * MX - (1.6 if self.t.get("logo") else 0))
        y = TOP
        if s.get("kicker") and self.t["style"].get("kicker") == "pill":
            kw = text_width(strip_marks(s["kicker"]), self.bfont, 12, True) / 0.86 + 0.3
            tag = self.box(x, y - 0.04, kw, 0.34, self.tint(self.c["accent"], self.c["dark_bg"] if dark else
                                                             self.c["bg"], 0.84), shape="pill")
            self.label_in(tag, kw, 0.34, s["kicker"], 12, acc, font=self.bfont, minimum=12)
            y += 0.44
        elif s.get("kicker"):
            self.text(x, y, width, 0.3, s["kicker"], 13, acc, bold=True, fit=False)
            y += 0.38
        t = self.ht(s.get("title", ""))
        if self.hfont == "Arial Black":
            size = round(size * 0.92)
        self.text(x, y, width, 1.15, t, size, color, font=self.hfont, bold=True, accent=acc, minimum=22, spacing=1.0)
        lines = min(2, count_lines(strip_marks(t), self.hfont, size, width, True))
        # Arial Black has tall line spacing that PowerPoint and Keynote honor, so leave room for it
        bottom = y + lines * size * (1.4 if self.hfont == "Arial Black" else 1.25) / 72
        bottom += self.title_bar(x, bottom + 0.1, dark)
        if s.get("subtitle"):
            self.text(x, bottom + 0.12, width, 0.6, s["subtitle"], 16,
                      self.c["dark_muted"] if dark else self.c["muted"], minimum=13)
            bottom += 0.6
        return max(BODY_TOP, bottom + 0.4)

    # ---- layouts

    TRACKERS = ("tabs", "steps", "bar", "rail", "line")

    def plan_tracker(self):
        """Sections for the tracker come from the agenda, the plan's tracker `sections`, or failing those the
        kickers of the content slides in order. A slide joins a section by its `section` key (a number from 1 or
        the item's text) or by a kicker that matches a section."""
        slides = self.spec["slides"]
        agenda = next((x for x in slides if x.get("layout") == "agenda"), None)
        names = [strip_marks(item_title(i)) for i in (agenda or {}).get("items", [])][:7]
        tr = self.spec.get("tracker")
        given = None
        if isinstance(tr, dict):
            style, given = tr.get("style", "tabs"), tr.get("sections")
        elif isinstance(tr, str):
            style = tr
        elif tr is None:
            # on by default once the deck has three sections, from the agenda or the slides' kickers
            kick = {strip_marks(x.get("kicker") or "") for x in slides
                    if x.get("layout") not in self.FRAMES and x.get("kicker")}
            style = self.t["style"].get("tracker", "tabs") if len(names) >= 3 or 3 <= len(kick) <= 7 else None
        else:
            style = self.t["style"].get("tracker", "tabs") if tr is True else ("tabs" if tr else None)
        if style in ("none", "off"):
            style = None
        if style and style not in self.TRACKERS:
            self.warnings.append(f"tracker: unknown style '{style}', used tabs. Pick one of: {', '.join(self.TRACKERS)}")
            style = "tabs"
        self.track_style = style
        if given:
            names = [strip_marks(item_title(x)) for x in given][:7]
        elif not names and style:
            for x in slides:
                k = strip_marks(x.get("kicker") or "")
                if x.get("layout") not in self.FRAMES and k and k not in names:
                    names.append(k)
            names = names[:7]
        self.track_names = names if style else []
        self.track_of = []
        cur = None
        keys = [n.strip().lower() for n in names]
        for x in slides:
            wants = [x.get("section"), x.get("kicker")]
            if x.get("layout") == "section":
                wants += [strip_marks(x.get("title", ""))]
            for want in wants:
                if isinstance(want, int) and 1 <= want <= len(names):
                    cur = want - 1
                    break
                if isinstance(want, str) and strip_marks(want).strip().lower() in keys:
                    cur = keys.index(strip_marks(want).strip().lower())
                    break
            if x.get("layout") in ("cover", "agenda", "closing"):
                self.track_of.append(None)
                if x.get("layout") != "agenda":
                    cur = None if x.get("layout") == "cover" else cur
            else:
                self.track_of.append(cur)
        if style and not self.track_names:
            self.warnings.append("tracker: no sections found. Add an agenda slide, tracker sections, or kickers.")
            self.track_style = style = None
        found = {t for t in self.track_of if t is not None}
        if self.track_names and len(found) < min(2, len(names)):
            self.track_of = [None] * len(slides)
            self.warnings.append("tracker: slides don't say which section they belong to, so only the progress "
                                 "shows. Give each slide a kicker that matches a section, or a `section`.")
        elif self.track_names and len(found) < len(names):
            missing = ", ".join(names[i] for i in range(len(names)) if i not in found)
            self.warnings.append(f"tracker: no slide is in these sections: {missing}")

    def tracker(self, dark=False):
        """Where the audience is in the deck, in the plan's tracker style:
        tabs   a progress line along the top and a row of section tabs, this one lit
        steps  numbered dots joined by a line at the top right, this one a pill with its name
        bar    a segmented bar along the bottom, every section named inside its segment
        rail   numbered dots down the left edge, this one larger
        line   just the progress line along the top"""
        if not self.track_names:
            return
        st = self.track_style
        n = len(self.spec["slides"])
        sec = self.track_of[self.page - 1] if self.page - 1 < len(self.track_of) else None
        bg = self.c["dark_bg"] if dark else self.c["bg"]
        muted = self.c["dark_muted"] if dark else self.c["muted"]
        faint = mix(self.c["dark_bg"], "FFFFFF", 0.14) if dark else mix(self.c["line"], self.c["bg"], 0.1)
        done = self.tint(self.c["accent"], bg, 0.55)
        logo_room = 1.8 if self.t.get("logo") else 0
        if st in ("tabs", "line"):
            self.box(0, 0, W, 0.05, faint, decor=True)
            self.box(0, 0, W * self.page / n, 0.05, self.c["accent"])
        if st == "line" or (sec is None and st != "bar"):
            return
        if st == "tabs":
            size, h, pad, gap = 10, 0.32, 0.14, 0.06
            labels = [f"{i + 1:02d}  {name}" if i == sec else f"{i + 1:02d}" for i, name in enumerate(self.track_names)]
            full = [f"{i + 1:02d}  {name}" for i, name in enumerate(self.track_names)]
            room = W - 2 * MX - logo_room
            widths = [text_width(t, self.bfont, size, True) + 2 * pad for t in full]
            if sum(widths) + gap * (len(widths) - 1) <= room * 0.7:
                labels = full
            widths = [text_width(t, self.bfont, size, True) + 2 * pad for t in labels]
            right = W - MX - logo_room
            x = right - sum(widths) - gap * (len(widths) - 1)
            y = 0.2
            for i, (t, w) in enumerate(zip(labels, widths)):
                if i == sec:
                    pill = self.box(x, y, w, h, self.c["accent"], shape="pill")
                    self.label_in(pill, w, h, t, size, self.c["on_accent"], font=self.bfont, minimum=size)
                else:
                    fill = self.tint(self.c["accent"], bg, 0.85) if i < sec else (
                        mix(self.c["dark_bg"], "FFFFFF", 0.08) if dark else max(self.c["surface"], self.c["bg"],
                                                                                key=luminance))
                    pill = self.box(x, y, w, h, fill, shape="pill", line=None if i < sec else faint, line_w=0.75)
                    self.label_in(pill, w, h, t, size, self.c["dark_text"] if dark and i < sec else muted,
                                  font=self.bfont, minimum=size)
                x += w + gap
        elif st == "steps":
            d, gap, size = 0.3, 0.3, 10
            name = f"{sec + 1:02d}  {self.track_names[sec]}"
            pw = text_width(name, self.bfont, size, True) / 0.86 + 0.24
            k = len(self.track_names)
            total = (k - 1) * (d + gap) + pw
            right = W - MX - logo_room
            x = right - total
            y = 0.24
            self.box(x + d / 2, y + d / 2 - 0.0125, total - d, 0.025, faint, decor=True)
            if sec > 0:
                self.box(x + d / 2, y + d / 2 - 0.0125, sec * (d + gap), 0.025, done, decor=True)
            for i in range(k):
                if i == sec:
                    pill = self.box(x, y - 0.03, pw, d + 0.06, self.c["accent"], shape="pill",
                                    shadow=bool(self.shadows))
                    self.label_in(pill, pw, d + 0.06, name, size, self.c["on_accent"], font=self.bfont, minimum=size)
                    x += pw + gap
                    continue
                fill = done if i < sec else (mix(self.c["dark_bg"], "FFFFFF", 0.1) if dark else
                                             max(self.c["surface"], self.c["bg"], key=luminance))
                dot = self.box(x, y, d, d, fill, shape="circle", line=None if i < sec else faint, line_w=1)
                ink = ink_on(fill, self.c["text"]) if i < sec else muted
                self.label_in(dot, d, d, str(i + 1), size, ink, font=self.bfont, minimum=size)
                x += d + gap
        elif st == "bar":
            k = len(self.track_names)
            x0, x1 = MX, W - MX - 0.75
            h, gap, y, size = 0.3, 0.06, H - 0.55, 10
            sw = (x1 - x0 - gap * (k - 1)) / k
            for i, nm in enumerate(self.track_names):
                x = x0 + i * (sw + gap)
                if sec is not None and i == sec:
                    fill, ink = self.c["accent"], self.c["on_accent"]
                elif sec is not None and i < sec:
                    fill = self.tint(self.c["accent"], bg, 0.78)
                    ink = ink_on(fill, self.c["text"])
                else:
                    fill = mix(self.c["dark_bg"], "FFFFFF", 0.08) if dark else mix(self.c["line"], self.c["bg"], 0.35)
                    ink = muted
                seg = self.box(x, y, sw, h, fill, shape="pill")
                label = f"{i + 1:02d}  {nm}"
                room = sw * 0.86 - 0.08
                if text_width(label, self.bfont, size, True) > room:
                    label = nm if text_width(nm, self.bfont, size, True) <= room else f"{i + 1:02d}"
                self.label_in(seg, sw, h, label, size, ink, font=self.bfont, minimum=size)
        elif st == "rail":
            k = len(self.track_names)
            x = 0.34
            span = min(H - 3.0, (k - 1) * 0.62)
            y0 = H / 2 - span / 2
            step = span / max(1, k - 1)
            self.box(x - 0.0125, y0, 0.025, span, faint, decor=True)
            if sec:
                self.box(x - 0.0125, y0, 0.025, sec * step, done, decor=True)
            for i in range(k):
                cy = y0 + i * step
                d = 0.46 if i == sec else 0.3
                if i == sec:
                    fill, ink = self.c["accent"], self.c["on_accent"]
                elif i < sec:
                    fill = done
                    ink = ink_on(fill, self.c["text"])
                else:
                    fill = mix(self.c["dark_bg"], "FFFFFF", 0.1) if dark else max(self.c["surface"], self.c["bg"],
                                                                                  key=luminance)
                    ink = muted
                dot = self.box(x - d / 2, cy - d / 2, d, d, fill, shape="circle",
                               line=faint if i > sec else None, line_w=1, shadow=bool(self.shadows) and i == sec)
                self.label_in(dot, d, d, str(i + 1), 12 if i == sec else 10, ink, font=self.bfont, minimum=10)

    def build(self):
        self.plan_tracker()
        for i, s in enumerate(self.spec["slides"]):
            layout = s.get("layout", "bullets")
            fn = getattr(self, "l_" + layout, None)
            if fn is None:
                self.warnings.append(f"slide {i + 1}: unknown layout '{layout}', used bullets")
                fn = self.l_bullets
            fn(s)
            for m in (m for t in strings_in(s) for m in re.findall(r"\[([^\]]+)\]", t)):
                if PLACEHOLDER.search(m):
                    self.warnings.append(f"slide {i + 1}: '[{m}]' looks like a placeholder, but square brackets "
                                         "only color words. Write placeholders in round brackets, like (Your name).")
        self.diagram_check()

    LISTS = {"bullets", "icon_tiles", "two_column", "columns", "numbered"}
    DIAGRAMS = {"cycle", "loop", "wave", "stack", "target", "honeycomb", "pillars", "climb", "petals", "process",
                "timeline", "pyramid", "venn", "hub", "funnel", "quadrant", "roadmap", "tree", "chart", "matrix",
                "mosaic"}

    FRAMES = {"cover", "closing", "section", "agenda", "statement", "quote"}

    def diagram_check(self):
        """Diagrams are the standard: at least half the content slides draw one, and no two list or tile
        slides sit side by side."""
        lay = [x.get("layout", "bullets") for x in self.spec["slides"]]
        content = [i for i, l in enumerate(lay) if l not in self.FRAMES]
        self.diagram_count = sum(1 for i in content if lay[i] in self.DIAGRAMS)
        self.content_count = len(content)
        lists = [i + 1 for i in content if lay[i] in self.LISTS]
        pairs = [i for i in range(1, len(lay)) if lay[i] in self.LISTS and lay[i - 1] in self.LISTS]
        hint = ("Turn them into diagrams: steps into process, pillars or wave; a repeating loop into cycle or loop; "
                "parts of one thing into hub, honeycomb or petals; layers into stack or pyramid; narrowing down into "
                "funnel or target; options on two scales into quadrant; a breakdown into tree; plans over time into "
                "roadmap or timeline.")
        if lists and self.diagram_count * 2 < self.content_count:
            self.warnings.append(f"only {self.diagram_count} of {self.content_count} content slides draw a diagram, "
                                 f"and slides {', '.join(map(str, lists))} are lists or tiles. {hint}")
        elif pairs:
            self.warnings.append(f"slides {', '.join(f'{i} and {i + 1}' for i in pairs)} are lists or tiles side "
                                 f"by side. {hint}")

    def _decor(self, image=None, light=False):
        """Big rotated pills on the right edge, for covers and closers."""
        a, r = self.c["accent"], self.c["ramp"]
        soft = mix(a, self.c["bg"], 0.55) if light else self.on_dark(0.45)
        self.box(8.6, -1.6, 2.4, 9.5, soft, shape="pill", rotation=35)
        if image and self.resolve(image):
            self.picture(image, 9.35, 1.0, 3.3, 5.6, shape="pill")
        else:
            self.box(10.2, -0.8, 2.6, 9.0, a, shape="pill", rotation=35)
        self.box(12.3, 4.6, 1.2, 4.2, r[1], shape="pill", rotation=35)

    def _cover_rings(self, s, dark):
        """An arrow ring like the cycle diagram, glowing on the right of the cover."""
        D = 5.5
        cx, cy = W - MX - D / 2 + 0.2, H / 2 + 0.1
        ground = self.c["dark_bg"] if dark else self.c["bg"]
        self._glow(cx, cy, D + 0.9, dark=dark, strength=0.8)
        n = 4
        cols = self.spectrum(n)
        span = 360.0 / n
        for i in range(n):
            a0, a1 = -90 + i * span + 1.6, -90 + (i + 1) * span - 1.6
            self.poly(ring_seg(cx, cy, D / 2, D / 2 * 0.6, a0, a1, 11), cols[i], shadow=bool(self.shadows),
                      **self.grad(cols[i]))
            ic = (s.get("icons") or [])[i:i + 1]
            if ic:
                mid = math.radians(-90 + (i + 0.5) * span + 5)
                rm = D / 2 * 0.8
                self.icon(ic[0], cx + rm * math.cos(mid) - 0.27, cy + rm * math.sin(mid) - 0.27, 0.54, "FFFFFF")
        dd = D * 0.6 - 0.35
        disc = mix(ground, "FFFFFF", 0.07) if dark else max(self.c["bg"], self.c["surface"], key=luminance)
        self.box(cx - dd / 2, cy - dd / 2, dd, dd, disc, shape="circle", shadow=bool(self.shadows))
        self.box(cx - dd / 2 + 0.25, cy - dd / 2 + 0.25, dd - 0.5, dd - 0.5, None, shape="circle",
                 line=self.tint(self.c["accent"], disc, 0.6), line_w=1.5)
        self.icon(s.get("icon"), cx - 0.45, cy - 0.45, 0.9, self.c["accent_on_dark"] if dark else
                  self.c["accent"])

    def _cover_tiles(self, s, dark):
        """A diagonal chain of rounded tiles turned like diamonds, each holding an icon."""
        icons = (s.get("icons") or [])[:3]
        side = 2.05
        pts = [(8.6, 5.35), (10.1, 3.85), (11.6, 2.35)]
        ground = self.c["dark_bg"] if dark else self.c["bg"]
        # the middle tile is dark on a light slide and a lifted shade on a dark one, so it never vanishes
        fills = [mix(self.c["line"], "000000", 0.45), mix(ground, "FFFFFF", 0.16) if dark else self.c["dark_bg"],
                 None]
        hero = self.spectrum(2)[0]
        for i, ((cx, cy), ic) in enumerate(zip(pts, icons + [None] * 3)):
            fill = fills[i] or hero
            kw = self.grad(hero, 135) if fills[i] is None else {}
            self.box(cx - side / 2, cy - side / 2, side, side, fill, shape="rounded", radius=0.32, rotation=45,
                     shadow=True, **kw)
            if ic:
                self.icon(ic, cx - 0.36, cy - 0.36, 0.72, "FFFFFF")

    def l_cover(self, s):
        """The opening slide. `art` picks the picture on the right: pills (rotated bars, the default), rings
        (an arrow ring that glows) or tiles (a diagonal chain of icon tiles). The subtitle can sit on a card."""
        dark = s.get("dark", self.t["style"].get("cover", "dark") == "dark")
        self.new_slide(s, dark)
        txt = self.c["dark_text"] if dark else self.c["text"]
        acc = self.c["accent_on_dark"] if dark else self.c["accent_text"]
        muted = self.c["dark_muted"] if dark else self.c["muted"]
        art = s.get("art") or self.t["style"].get("cover_art", "pills")
        if art == "rings":
            self._cover_rings(s, dark)
        elif art == "tiles":
            self._cover_tiles(s, dark)
        else:
            self._decor(s.get("image"), light=not dark)
        ground = self.c["dark_bg"] if dark else self.c["bg"]
        if self.t.get("logo"):
            self.logo(0, 0.6, 0.5, left=MX)
        elif s.get("kicker"):
            kw = text_width(strip_marks(s["kicker"]), self.bfont, 13, True) / 0.86 + 0.34
            tag = self.box(MX, 0.62, kw, 0.38, self.tint(self.c["accent"], ground, 0.82 if not dark else 0.7),
                           shape="pill")
            self.label_in(tag, kw, 0.38, s["kicker"], 13, acc, font=self.bfont, minimum=12)
        tw = 7.0 if art in ("rings", "tiles") else 7.4
        self.text(MX, 1.6, tw, 2.75, self.ht(s.get("title", "")), 58, txt, font=self.hfont, bold=True, accent=acc,
                  minimum=36, anchor="b", spacing=0.95)
        self.box(MX, 4.6, 0.9, 0.06, self.c["accent"])
        if s.get("subtitle"):
            # the subtitle rides on a card with a strip of the accent, so it never floats loose
            cw = min(6.0, tw, text_width(s["subtitle"], self.bfont, 17, False) + 0.9)
            need = self._height([s["subtitle"]], self.bfont, 17, cw - 0.75, False, 1.12, 0)
            ch = min(1.4, need + 0.44)
            card = mix(ground, "FFFFFF", 0.07) if dark else max(self.c["bg"], self.c["surface"], key=luminance)
            self.box(MX, 4.95, cw, ch, card, shape="rounded", shadow=bool(self.shadows) and not dark,
                     line=None if (dark or self.shadows) else self.c["line"])
            self.box(MX + 0.2, 4.95 + 0.18, 0.07, ch - 0.36, self.c["accent"], shape="rounded", radius=0.03)
            self.text(MX + 0.45, 4.95 + 0.22, cw - 0.7, ch - 0.44, s["subtitle"], 17,
                      self.c["dark_text"] if dark else self.c["text"], minimum=13, anchor="m")
        if s.get("byline"):
            bw = text_width(s["byline"], self.bfont, 12, False) / 0.86 + 0.4
            pill = self.box(MX, H - 0.85, bw, 0.36, mix(ground, "FFFFFF", 0.07) if dark else
                            mix(self.c["line"], self.c["bg"], 0.35), shape="pill")
            self.label_in(pill, bw, 0.36, s["byline"], 12, muted, bold=False, font=self.bfont, minimum=11)

    def l_closing(self, s):
        """The last slide, built like the cover so the deck ends where it began: the same art (and the cover's
        icons unless the slide gives its own), the title over an accent bar, the subtitle on a card and each
        contact line in its own pill."""
        cover = next((x for x in self.spec["slides"] if x.get("layout") == "cover"), {})
        self.new_slide(s, True)
        ground = self.c["dark_bg"]
        acc = self.c["accent_on_dark"]
        art = s.get("art") or cover.get("art") or self.t["style"].get("cover_art", "pills")
        if s.get("image") and self.resolve(s["image"]):
            art = "pills"
        look = dict(s)
        for k in ("icon", "icons"):
            if not look.get(k) and cover.get(k):
                look[k] = cover[k]
        if art == "rings":
            self._cover_rings(look, True)
        elif art == "tiles":
            self._cover_tiles(look, True)
        else:
            self._decor(s.get("image"))
        tw = 6.0  # clear of the ring's glow, the tiles and the pills
        lines = list(s.get("contact") or [])
        # contact lines sit in pills along the bottom, in rows that fit the text column; plan them first so the
        # subtitle card and the title make room above them
        rows, row, used = [], [], 0.0
        for ln in lines:
            bw = min(tw, text_width(ln, self.bfont, 12, False) / 0.86 + 0.4)
            if row and used + bw > tw:
                rows.append(row)
                row, used = [], 0.0
            row.append((ln, bw))
            used += bw + 0.14
        if row:
            rows.append(row)
        pills_top = H - 0.85 - (len(rows) - 1) * 0.46 if rows else H - 0.55
        card = mix(ground, "FFFFFF", 0.07)
        ch = 0
        if s.get("subtitle"):
            cw = min(tw, text_width(s["subtitle"], self.bfont, 17, False) + 0.9)
            need = self._height([s["subtitle"]], self.bfont, 17, cw - 0.75, False, 1.12, 0)
            ch = min(1.5, need + 0.44)
        top = min(4.95, pills_top - 0.3 - ch)
        self.text(MX, 1.1, tw, top - 0.35 - 1.1 - 0.2, self.ht(s.get("title", "Thank [you]")), 60,
                  self.c["dark_text"], font=self.hfont, bold=True, accent=acc, anchor="b", minimum=36, spacing=0.95)
        self.box(MX, top - 0.35, 0.9, 0.06, self.c["accent"])
        if s.get("subtitle"):
            self.box(MX, top, cw, ch, card, shape="rounded")
            self.box(MX + 0.2, top + 0.18, 0.07, ch - 0.36, self.c["accent"], shape="rounded", radius=0.03)
            self.text(MX + 0.45, top + 0.22, cw - 0.7, ch - 0.44, s["subtitle"], 17, self.c["dark_text"],
                      minimum=13, anchor="m")
        for r, row in enumerate(rows):
            x, y = MX, pills_top + r * 0.46
            for ln, bw in row:
                pill = self.box(x, y, bw, 0.36, card, shape="pill")
                self.label_in(pill, bw, 0.36, ln, 12, self.c["dark_muted"], bold=False, font=self.bfont,
                              minimum=10)
                x += bw + 0.14

    def l_section(self, s):
        self.new_slide(s, True)
        self.box(W - 4.6, 0, 4.6, H, self.on_dark(0.18))
        if s.get("image") and self.resolve(s["image"]):
            self.picture(s["image"], W - 4.6, 0, 4.6, H)
        else:
            self.box(W - 3.4, 1.4, 4.4, 4.4, self.c["accent"], shape="circle", alpha=85)
            self.box(W - 4.4, 4.2, 2.2, 2.2, self.c["ramp"][1], shape="circle", alpha=80)
        if s.get("number"):
            self.text(MX, 1.2, 4, 1.6, str(s["number"]), 110, self.c["accent_on_dark"], font=self.hfont, bold=True,
                      fit=False, spacing=0.9)
        self.text(MX, 3.15, 7.4, 1.8, self.ht(s.get("title", "")), 48, self.c["dark_text"], font=self.hfont, bold=True,
                  accent=self.c["accent_on_dark"], minimum=30, spacing=1.0)
        self.text(MX, 5.0, 7.0, 1.2, s.get("subtitle", ""), 18, self.c["dark_muted"], minimum=14)
        self.tracker(True)

    def l_agenda(self, s):
        """A dark panel with the title and a big section count, beside the sections as staggered floating cards."""
        self.new_slide(s)
        items = s.get("items", [])[:7]
        n = len(items)
        pw = 4.6
        self.box(0, 0, pw, H, self.c["dark_bg"])
        self._glow(0.9, H - 0.4, 4.6, dark=True)
        ty = 0.95
        if s.get("kicker"):
            self.text(MX, ty, pw - MX - 0.4, 0.35, s["kicker"], 12, self.c["accent_on_dark"], bold=True,
                      minimum=9)
            ty += 0.45
        title = self.ht(s.get("title", "Agenda"))
        tw = pw - MX - 0.45
        tsize = 40
        while tsize > 26 and count_lines(strip_marks(title), self.hfont, tsize, tw, True) > 3:
            tsize -= 2
        lines = count_lines(strip_marks(title), self.hfont, tsize, tw, True)
        th = lines * tsize * 1.34 / 72  # room for heavy faces, which some apps set with taller lines
        self.text(MX, ty, tw, th, title, tsize, self.c["dark_text"], font=self.hfont, bold=True,
                  accent=self.c["accent_on_dark"], fit=False, spacing=1.0)
        by = ty + th + 0.15
        self.box(MX, by, 0.8, 0.07, self.c["accent"])
        self.text(MX, by + 0.3, tw, min(1.1, H - 2.45 - by - 0.3), s.get("subtitle", ""), 15, self.c["dark_muted"],
                  minimum=11)
        # how many sections, set big at the foot of the panel
        self.text(MX, H - 2.3, 1.9, 1.2, f"{n:02d}", 72, self.c["dark_text"], font=self.hfont, bold=True,
                  anchor="b", fit=False)
        nw = text_width(f"{n:02d}", self.hfont, 72, True)
        self.text(MX + nw + 0.25, H - 1.55, pw - MX - nw - 0.6, 0.4, s.get("count_label", "Sections"), 12,
                  self.c["dark_muted"], bold=True, anchor="b", minimum=9)
        self.box(MX, H - 0.95, pw - MX - 0.45, 0.012, mix(self.c["dark_bg"], "FFFFFF", 0.18))
        # the sections, as floating cards
        x0, x1 = pw + 0.65, W - MX
        top, bottom = 0.7, H - 0.75
        gap = 0.2 if n <= 5 else 0.14
        ch = min(1.1, (bottom - top - gap * (n - 1)) / max(1, n))
        y = top + ((bottom - top) - (ch * n + gap * (n - 1))) / 2
        stagger = 0.4 if n <= 6 else 0
        cw = x1 - x0 - stagger
        hi = s.get("highlight")
        nsize = int(min(34, ch * 72 * 0.46))
        for i, it in enumerate(items):
            title = item_title(it)
            info = it if isinstance(it, dict) else {}
            x = x0 + (stagger if i % 2 else 0)
            on = hi == i
            if on:
                self.box(x, y, cw, ch, None, shape="rounded", shadow=self.shadows or False, **self._hero_fill())
            else:
                self.card(x, y, cw, ch)
            ink = "FFFFFF" if on else self.c["text"]
            self.text(x + 0.15, y, 0.95, ch, f"{i + 1:02d}", nsize, "FFFFFF" if on else self.c["accent_text"],
                      font=self.hfont, bold=True, align="c", anchor="m", fit=False)
            self.box(x + 1.15, y + ch * 0.25, 0.02, ch * 0.5, "FFFFFF" if on else self.c["line"], alpha=40 if on else None)
            icon_w = 0.9 if info.get("icon") else 0
            tx, tw = x + 1.45, cw - 1.45 - icon_w - 0.25
            if info.get("text"):
                self.text(tx, y + ch * 0.14, tw, ch * 0.42, title, 18, ink, bold=True, anchor="b", minimum=13)
                self.text(tx, y + ch * 0.58, tw, ch * 0.36, info["text"], 12,
                          mix("FFFFFF", self.c["accent"], 0.18) if on else self.c["muted"], minimum=10)
            else:
                self.text(tx, y, tw, ch, title, 20, ink, bold=True, anchor="m", minimum=14)
            if info.get("icon"):
                cs = min(0.56, ch * 0.55)
                cx = x + cw - 0.3 - cs
                self.box(cx, y + (ch - cs) / 2, cs, cs, "FFFFFF" if on else mix(self.c["accent"], "FFFFFF", 0.86),
                         shape="rounded")
                self.icon(info["icon"], cx + cs * 0.24, y + (ch - cs) / 2 + cs * 0.24, cs * 0.52, self.c["accent_text"])
            y += ch + gap
        self.chrome()

    def l_statement(self, s):
        dark = s.get("dark", False)
        self.new_slide(s, dark)
        ring = self.c["accent"]
        self.box(-1.6, H - 3.4, 4.6, 4.6, ring, shape="donut", thick=0.07, alpha=30 if dark else 22)
        self.box(-0.7, H - 2.5, 2.8, 2.8, ring, shape="circle", alpha=18 if dark else 10)
        self.box(W - 2.1, 3.3, 4.4, 4.4, ring, shape="circle", alpha=22 if dark else 12)
        self.box(W - 1.4, 4.0, 3.0, 3.0, ring, shape="donut", thick=0.08, alpha=40 if dark else 26)
        self.box(W / 2 - 0.45, 1.75, 0.9, 0.06, self.c["accent"])
        self.text(1.6, 2.1, W - 3.2, 3.1, self.ht(s.get("title", "")), 40, self.c["dark_text"] if dark else self.c["text"],
                  font=self.hfont, bold=True, align="c", anchor="m",
                  accent=self.c["accent_on_dark"] if dark else self.c["accent_text"], minimum=26, spacing=1.05)
        self.text(2.5, 5.4, W - 5, 0.9, s.get("subtitle", ""), 18, self.c["dark_muted"] if dark else self.c["muted"],
                  align="c", minimum=14)
        self.chrome(dark)

    def l_bullets(self, s):
        self.new_slide(s)
        side = bool(s.get("image") or s.get("callout"))
        top = self.title(s, width=(W - 2 * MX) * (0.6 if side else 1))
        width = 7.0 if side else W - 2 * MX - 2.5
        body = s.get("bullets") or s.get("text", [])
        self.text(MX, top, width, BODY_BOTTOM - top, body, 22, self.c["text"] if s.get("bullets") else self.c["muted"],
                  bullets=bool(s.get("bullets")), minimum=16, gap=0.55)
        if s.get("image"):
            self.picture(s["image"], W - MX - 4.2, 0.9, 4.2, BODY_BOTTOM - 0.9, shape=s.get("image_shape", "rounded"))
        elif s.get("callout"):
            co = s["callout"]
            self.box(W - MX - 3.8, top, 3.8, BODY_BOTTOM - top, self.c["accent"], shape="rounded", shadow=self.shadows)
            self.text(W - MX - 3.4, top + 0.5, 3.0, 1.6, co.get("value", ""), 60, self.c["on_accent"],
                      font=self.hfont, bold=True, minimum=32)
            self.text(W - MX - 3.4, top + 2.2, 3.0, BODY_BOTTOM - top - 2.6, co.get("text", ""), 18,
                      self.c["on_accent"], minimum=13)
        self.chrome()

    def l_two_column(self, s):
        self.new_slide(s)
        top = self.title(s)
        cols = s.get("columns", [])[:2]
        gap = 0.4
        cw = (W - 2 * MX - gap) / 2
        hi = s.get("highlight")
        for i, col in enumerate(cols):
            x = MX + i * (cw + gap)
            on = hi == i
            self.box(x, top, cw, BODY_BOTTOM - top, self.c["accent"] if on else self.c["surface"], shape="rounded",
                     shadow=self.shadows and not on, line=None if on else self.surface_line())
            tc = self.c["on_accent"] if on else self.c["text"]
            yy = top + 0.45
            if col.get("icon"):
                self.icon(col["icon"], x + 0.5, yy, 0.55, tc if on else self.c["accent"])
                yy += 0.8
            self.text(x + 0.5, yy, cw - 1.0, 0.9, col.get("heading", ""), 24, tc, font=self.hfont, bold=True,
                      minimum=18, accent=tc if on else None)
            yy += 0.85
            body = col.get("bullets") or col.get("text", "")
            self.text(x + 0.5, yy, cw - 1.0, BODY_BOTTOM - yy - 0.35, body, 18,
                      tc if (on or col.get("bullets")) else self.c["muted"], bullets=bool(col.get("bullets")),
                      minimum=14, gap=0.45, bullet_color=tc if on else None)
        self.chrome()

    def _ring(self, cx, cy, d, pct, color, track, thick=0.09):
        self.box(cx - d / 2, cy - d / 2, d, d, track, shape="donut", thick=thick)
        if pct >= 99.5:
            self.box(cx - d / 2, cy - d / 2, d, d, color, shape="donut", thick=thick)
        elif pct > 0:
            self.box(cx - d / 2, cy - d / 2, d, d, color, shape="arc", arc=(270.0, (270.0 + 3.6 * pct) % 360.0, thick))

    def l_stats(self, s):
        if s.get("style") == "bars":
            return self._stats_bars(s)
        self.new_slide(s)
        top = self.title(s)
        stats = s.get("stats", [])[:4]
        n = max(1, len(stats))
        gap = 0.45
        cw = (W - 2 * MX - gap * (n - 1)) / n
        d = min(2.3, cw * 0.7, BODY_BOTTOM - top - 2.0)
        hi = s.get("highlight")
        for i, st in enumerate(stats):
            x = MX + i * (cw + gap)
            cx, cy = x + cw / 2, top + 0.15 + d / 2
            pct = st.get("percent")
            hero = hi == i
            col = self.c["accent"] if (hero or hi is None) else self.c["ramp"][1]
            if pct is not None:
                self._ring(cx, cy, d, float(pct), col, mix(self.c["line"], self.c["bg"], 0.2))
            else:
                self.box(cx - d / 2, cy - d / 2, d, d, col if hero else self.c["surface"], shape="circle",
                         shadow=self.shadows and not hero,
                         line=None if (hero or self.shadows) else mix(self.c["line"], self.c["bg"], 0.2), line_w=6)
            vc = self.c["on_accent"] if (pct is None and hero) else self.c["text"]
            self.text(cx - d / 2 + 0.2, cy - 0.5, d - 0.4, 1.0, st.get("value", ""), 34, vc, font=self.hfont,
                      bold=True, align="c", anchor="m", minimum=18)
            ty = top + 0.15 + d + 0.35
            if self.t["style"].get("labels", "cards") == "cards":
                self._lbl(x, ty, cw, BODY_BOTTOM + 0.1 - ty, {"title": st.get("label", ""), "text": st.get("text")},
                          i, align="c", number=False, size=18, tsize=14, color=col, to=(cx, cy + d / 2 + 0.02))
                continue
            self.text(x, ty, cw, 0.5, st.get("label", ""), 19, self.c["text"], font=self.hfont, bold=True, align="c",
                      minimum=14)
            self.text(x + 0.1, ty + 0.55, cw - 0.2, BODY_BOTTOM - ty - 0.55, st.get("text", ""), 16, self.c["muted"],
                      align="c", minimum=12)
        self.chrome()

    def l_big_number(self, s):
        self.new_slide(s)
        top = self.title(s)
        d = 2.3
        cx = W / 2
        items = s.get("items", [])[:3]
        cy = top + d / 2 if items else (top + BODY_BOTTOM) / 2 - 0.3
        if items:
            self.box(cx - 2.6, cy, 5.2, 1.9, shape="triangle",
                     gradient=(mix(self.c["accent"], self.c["bg"], 0.8), self.c["bg"]))
        hero = self.spectrum(2)[0]
        circ = self.box(cx - d / 2, cy - d / 2, d, d, hero, shape="circle", shadow=True, **self.grad(hero, 135))
        self.label_in(circ, d, d * 0.8, s.get("value", ""), 40, "FFFFFF")
        if self.t["style"].get("labels", "cards") == "cards":
            if s.get("caption"):
                cw0 = min(6.0, text_width(s["caption"], self.bfont, 16, True) + 0.8)
                pill = self.box(cx - cw0 / 2, cy + d / 2 + 0.2, cw0, 0.5, mix(self.c["accent"], self.c["bg"], 0.86),
                                shape="pill")
                self.label_in(pill, cw0, 0.5, s["caption"], 16, self.c["text"], font=self.bfont, minimum=12)
            if items:
                n = len(items)
                gap = 0.4
                cw = min(3.6, (W - 2 * MX - gap * (n - 1)) / n)
                total = n * cw + (n - 1) * gap
                y = cy + d / 2 + 1.0
                cols = self.spectrum(n)
                for i, it in enumerate(items):
                    x = (W - total) / 2 + i * (cw + gap)
                    self._lbl(x, y, cw, BODY_BOTTOM + 0.1 - y, it, i, align="c", number=False, size=16, tsize=13,
                              color=cols[i])
            self.chrome()
            return
        self.text(cx - 3, cy + d / 2 + 0.2, 6, 0.8, s.get("caption", ""), 17, self.c["muted"], align="c", minimum=13)
        if items:
            n = len(items)
            gap = 0.4
            cw = min(3.6, (W - 2 * MX - gap * (n - 1)) / n)
            total = n * cw + (n - 1) * gap
            y = cy + d / 2 + 1.15
            for i, it in enumerate(items):
                x = (W - total) / 2 + i * (cw + gap)
                card = self.box(x, y, cw, 0.55, self.c["surface"], shape="pill", shadow=self.shadows,
                                line=self.surface_line())
                self.label_in(card, cw, 0.55, it.get("title", ""), 16, self.c["text"])
                self.text(x, y + 0.7, cw, BODY_BOTTOM - y - 0.6, it.get("text", ""), 15, self.c["muted"], align="c",
                          minimum=12)
        self.chrome()

    def l_icon_tiles(self, s):
        self.new_slide(s)
        top = self.title(s)
        tiles = s.get("tiles", [])[:5]
        n = max(1, len(tiles))
        gap = 0.35
        cw = (W - 2 * MX - gap * (n - 1)) / n
        d = min(1.6, cw * 0.62)
        shape = {"square": "rect"}.get(self.t["style"].get("tile_shape", "circle"), self.t["style"].get("tile_shape", "circle"))
        dh = d * (0.88 if shape == "hexagon" else 1)
        hi = s.get("highlight")
        cards = self.t["style"].get("labels", "cards") == "cards"
        for i, tl in enumerate(tiles):
            x = MX + i * (cw + gap)
            on = hi == i
            if cards:
                words = max((self._height([t.get("text", "")], self.bfont, 16, cw - 0.4, False, 1.12, 0)
                             for t in tiles), default=0)
                bottom = min(BODY_BOTTOM + 0.05, top + 0.25 + d + 0.35 + 0.6 + words + 0.4)
                self.card(x, top + 0.25 + dh / 2, cw, bottom - (top + 0.25 + dh / 2))
            ty = top + 0.25 + (-0.15 if on else 0)
            chip = self.box(x + (cw - d) / 2, ty, d, dh, self.c["accent"] if on else self.c["surface"], shape=shape,
                            shadow=True, line=None if on else self.surface_line())
            isz = d * 0.36
            ink = self.c["on_accent"] if on else self.c["accent"]
            if tl.get("icon"):
                self.icon(tl["icon"], x + (cw - isz) / 2, ty + (dh - isz) / 2, isz, ink)
            else:
                self.label_in(chip, d, dh, f"{i + 1:02d}", 24, ink, minimum=14)
            yy = top + 0.25 + d + 0.35
            self.text(x, yy, cw, 0.6, tl.get("title", ""), 19, self.c["text"], font=self.hfont, bold=True, align="c",
                      minimum=14)
            self.text(x + 0.2, yy + 0.6, cw - 0.4, BODY_BOTTOM - yy - 0.75, tl.get("text", ""), 16, self.c["muted"],
                      align="c", minimum=12)
        self.chrome()

    def _glow(self, cx, cy, d, dark=False, strength=1.0):
        """Soft rings of the accent color, for depth behind a hero element."""
        # a warm accent glowing on a dark color reads as brown, so warm themes glow in white there
        dark = dark or luminance(self.c["bg"]) < 0.2
        white = dark and self.warm
        for k, a in ((1.0, 6), (0.72, 9), (0.48, 13)):
            self.box(cx - d * k / 2, cy - d * k / 2, d * k, d * k, "FFFFFF" if white else self.c["accent"],
                     shape="circle", alpha=a * strength * (0.7 if white else (1.6 if dark else 1)))

    def _hero_fill(self):
        """A diagonal accent gradient, deep enough at its light end for white text. Warm accents (orange,
        amber, yellow) turn brown when darkened, so those get a dark card tinted with the accent instead."""
        import colorsys
        deep = self.c["ramp"][-1]
        start = self.c["accent"]
        hue = colorsys.rgb_to_hls(*_to_rgb(start))[0] * 360
        if 15 <= hue <= 75 and contrast("FFFFFF", start) < 4.5 and luminance(self.c["bg"]) < 0.2:
            # on a dark canvas a dark card would vanish, so the warm color deepens toward red instead
            c0 = readable(start, "FFFFFF", 4.6)
            return dict(gradient=(c0, mix(c0, "000000", 0.22)), grad_angle=135)
        if 15 <= hue <= 75 and contrast("FFFFFF", start) < 4.5:
            dark = self.c["dark_bg"]
            return dict(gradient=(mix(dark, "FFFFFF", 0.1), dark), grad_angle=135)
        k = 0
        while contrast("FFFFFF", start) < 4.5 and k < 12:
            start = mix(start, deep, 0.15)
            k += 1
        return dict(gradient=(start, mix(start, deep, 0.75)), grad_angle=135)

    def l_hub(self, s):
        """A center idea with up to ten parts around it, joined by spokes."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:10]
        n = max(1, len(items))
        cx, cy = W / 2, (top + BODY_BOTTOM) / 2 + 0.05
        rx = 3.55
        ry = min(2.25, (BODY_BOTTOM - top) / 2 - 0.4)
        start = -90 + (180 / n if n % 2 == 0 else 0)
        nodes = []
        for i in range(n):
            a = math.radians(start + i * 360 / n)
            nodes.append((cx + rx * math.cos(a), cy + ry * math.sin(a), math.cos(a), math.sin(a)))
        self._glow(cx, cy, 3.6)
        self.box(cx - rx, cy - ry, 2 * rx, 2 * ry, None, shape="circle",
                 line=self.tint(self.c["accent"], self.c["bg"], 0.7), line_w=1)
        for x, y, _, _ in nodes:
            L = math.hypot(x - cx, y - cy)
            ang = math.degrees(math.atan2(y - cy, x - cx))
            self.box((x + cx) / 2 - L / 2, (y + cy) / 2 - 0.01, L, 0.02, self.tint(self.c["accent"], self.c["bg"], 0.55),
                     rotation=ang)
        d = 1.9
        center = s.get("center") or {}
        if isinstance(center, str):
            center = {"title": center}
        hub = self.box(cx - d / 2, cy - d / 2, d, d, self.c["accent"], shape="circle", shadow=True, **self._hero_fill())
        if center.get("icon"):
            self.icon(center["icon"], cx - 0.22, cy - 0.62, 0.44, self.c["on_accent"])
            self.text(cx - d / 2 + 0.2, cy - 0.1, d - 0.4, 0.75, center.get("title", ""), 17, self.c["on_accent"],
                      font=self.hfont, bold=True, align="c", anchor="t", minimum=11, spacing=1.0)
        else:
            self.label_in(hub, d, d * 0.8, center.get("title", ""), 20, self.c["on_accent"])
        nd = 0.74 if n > 6 else 0.86
        for i, ((x, y, ca, sa), it) in enumerate(zip(nodes, items)):
            on = s.get("highlight") == i
            node = self.box(x - nd / 2, y - nd / 2, nd, nd, self.c["accent"] if on else self.c["surface"],
                            shape="circle", shadow=True, line=None if on else self.surface_line())
            isz = nd * 0.44
            ink = self.c["on_accent"] if on else self.c["accent"]
            if it.get("icon"):
                self.icon(it["icon"], x - isz / 2, y - isz / 2, isz, ink)
            else:
                self.label_in(node, nd, nd, str(i + 1), 15, ink, minimum=11)
            lw = 2.3
            if self.t["style"].get("labels", "cards") == "cards":
                lw = 2.5
                if abs(ca) < 0.3:
                    lx, al = x - lw / 2, "c"
                    ly, lh, va = (y + nd / 2 + 0.12, BODY_BOTTOM + 0.1 - (y + nd / 2 + 0.12), "t") if sa > 0 else \
                        (top - 0.05, y - nd / 2 - 0.12 - (top - 0.05), "b")
                elif ca > 0:
                    lx, al, ly, lh, va = x + nd / 2 + 0.16, "l", y - 0.7, 1.4, "m"
                    lw = min(lw, W - MX + 0.4 - lx)
                else:
                    lw = min(lw, x - nd / 2 - 0.16 - self.edge(0.4))
                    lx, al, ly, lh, va = x - nd / 2 - 0.16 - lw, "r", y - 0.7, 1.4, "m"
                self._lbl(lx, ly, lw, lh, it, i, align=al, number=False, size=15, tsize=11, valign=va)
                continue
            if abs(ca) < 0.3:
                lx, al, ly = x - lw / 2, "c", (y + nd / 2 + 0.08 if sa > 0 else y - nd / 2 - 0.62)
            elif ca > 0:
                lx, al, ly = x + nd / 2 + 0.14, "l", y - 0.27
                lw = min(lw, W - MX + 0.35 - lx)
            else:
                lw = min(lw, x - nd / 2 - 0.14 - (MX - 0.35))
                lx, al, ly = x - nd / 2 - 0.14 - lw, "r", y - 0.27
            self.text(lx, ly, lw, 0.3, it.get("title", ""), 15, self.c["text"], font=self.hfont, bold=True, align=al,
                      minimum=11)
            if it.get("text"):
                self.text(lx, ly + 0.3, lw, 0.42, it["text"], 11, self.c["muted"], align=al, minimum=9, spacing=1.0)
        self.chrome()

    def l_bento(self, s):
        """A grid of cards in mixed sizes: one big hero card and up to four smaller ones."""
        self.new_slide(s)
        top = self.title(s)
        cards = s.get("cards", [])[:5]
        if not cards:
            self.chrome()
            return
        gap = 0.28
        gw = (W - 2 * MX - 3 * gap) / 4
        gh = (BODY_BOTTOM - top - gap) / 2
        hero, rest = cards[0], cards[1:]
        spans = {0: [], 1: [(2, 0, 2, 2)], 2: [(2, 0, 2, 1), (2, 1, 2, 1)],
                 3: [(2, 0, 2, 1), (2, 1, 1, 1), (3, 1, 1, 1)],
                 4: [(2, 0, 1, 1), (3, 0, 1, 1), (2, 1, 1, 1), (3, 1, 1, 1)]}[len(rest)]

        def cell(c, r, cw, rh):
            return MX + c * (gw + gap), top + r * (gh + gap), cw * gw + (cw - 1) * gap, rh * gh + (rh - 1) * gap

        x, y, w, h = cell(0, 0, 2, 2)
        self.box(x, y, w, h, self.c["accent"], shape="rounded", shadow=True, **self._hero_fill())
        self.box(x + w - 2.3, y - 0.0 + 0.35, 1.9, 1.9, "FFFFFF", shape="donut", thick=0.16, alpha=14)
        self.box(x + w - 1.55, y + 1.1, 0.9, 0.9, "FFFFFF", shape="circle", alpha=10)
        if hero.get("icon"):
            self.box(x + 0.45, y + 0.45, 0.7, 0.7, "FFFFFF", shape="rounded", alpha=18)
            self.icon(hero["icon"], x + 0.6, y + 0.6, 0.4, "FFFFFF")
        yy = y + h - 0.45
        if hero.get("text"):
            th = min(0.9, self._height([hero["text"]], self.bfont, 15, w - 0.9, False, 1.12, 0) + 0.05)
            yy -= th
            self.text(x + 0.45, yy, w - 0.9, th, hero["text"], 15, "FFFFFF", minimum=12, anchor="b")
            yy -= 0.12
        if hero.get("title"):
            yy -= 0.45
            self.text(x + 0.45, yy, w - 0.9, 0.45, hero["title"], 20, "FFFFFF", font=self.hfont, bold=True,
                      minimum=14, anchor="b")
        if hero.get("value"):
            yy -= 1.25
            self.text(x + 0.45, yy, w - 0.9, 1.2, hero["value"], 72, "FFFFFF", font=self.hfont, bold=True,
                      minimum=36, anchor="b", spacing=0.95)
        dark_i = s.get("dark_card", len(rest) - 1 if len(rest) >= 3 else None)
        for k, (cd, sp) in enumerate(zip(rest, spans)):
            x, y, w, h = cell(*sp)
            dk = k == dark_i
            bg = self.c["dark_bg"] if dk else self.c["surface"]
            txt = self.c["dark_text"] if dk else self.c["text"]
            mut = self.c["dark_muted"] if dk else self.c["muted"]
            acc = self.c["accent_on_dark"] if dk else self.c["accent_text"]
            self.box(x, y, w, h, bg, shape="rounded", shadow=self.shadows and not dk,
                     line=None if dk else self.surface_line())
            yy = y + 0.3
            if cd.get("icon"):
                chip = self.tint(self.c["accent"], bg, 0.82) if not dk else self.on_dark(0.3)
                self.box(x + 0.3, yy, 0.55, 0.55, chip, shape="rounded")
                self.icon(cd["icon"], x + 0.42, yy + 0.12, 0.31, acc)
                if cd.get("value"):
                    self.text(x + 1.0, yy - 0.05, w - 1.25, 0.65, cd["value"], 30, acc, font=self.hfont, bold=True,
                              anchor="m", minimum=16, align="r")
                yy += 0.75
            elif cd.get("value"):
                self.text(x + 0.3, yy, w - 0.6, 0.7, cd["value"], 34, acc, font=self.hfont, bold=True, minimum=18)
                yy += 0.8
            self.text(x + 0.3, yy, w - 0.6, 0.45, cd.get("title", ""), 16, txt, font=self.hfont, bold=True, minimum=12)
            self.text(x + 0.3, yy + 0.42, w - 0.6, y + h - yy - 0.6, cd.get("text", ""), 12, mut, minimum=10)
        self.chrome()

    def _screen(self, kind, x, y, w, h, s):
        """Draw the inside of a mocked up screen: a chat, a picture, or a sketch of an app."""
        if s.get("image"):
            self.picture(s["image"], x, y, w, h)
            return
        bg = mix(self.c["bg"], "FFFFFF", 0.5)
        self.box(x, y, w, h, bg)
        chat = s.get("chat")
        if chat:
            pad = 0.22
            yy = y + pad
            ch = 0.42
            cy0 = y + h - pad - ch
            self.box(x + pad, cy0, w - 2 * pad, ch, self.c["surface"], shape="pill",
                     line=mix(self.c["line"], self.c["bg"], 0.1))
            self.text(x + pad + 0.22, cy0, w - 2 * pad - 0.9, ch, s.get("composer", "Message your AI"), 11,
                      self.c["muted"], anchor="m", fit=False)
            self.box(x + w - pad - ch + 0.05, cy0 + 0.05, ch - 0.1, ch - 0.1, self.c["accent"], shape="circle")
            self.icon("arrow-right", x + w - pad - ch / 2 - 0.09, cy0 + ch / 2 - 0.09, 0.18, self.c["on_accent"])
            h -= ch + 0.15
            bw = w * 0.78
            for m in chat[:4]:
                me = m.get("from", "user") == "user"
                fs = 11 if kind == "phone" else 12
                tw = bw - 0.36 - (0 if me else 0.45)
                lines = count_lines(m.get("text", ""), self.bfont, fs, tw)
                if lines == 1:
                    one = text_width(m.get("text", ""), self.bfont, fs) + 0.42 + (0 if me else 0.45)
                    bw_m = min(bw, one)
                else:
                    bw_m = bw
                bh = lines * fs * 1.25 / 72 + 0.26
                if yy + bh > y + h - pad:
                    break
                if me:
                    bx = x + w - pad - bw_m
                    self.box(bx, yy, bw_m, bh, self.c["accent"], shape="rounded", radius=0.16)
                    self.text(bx + 0.18, yy + 0.13, bw_m - 0.36, bh - 0.2, m.get("text", ""), fs, self.c["on_accent"],
                              fit=False, spacing=1.05)
                else:
                    self.box(x + pad, yy, 0.34, 0.34, self.c["accent"], shape="circle", **self._hero_fill())
                    self.icon(m.get("icon", "sparkles"), x + pad + 0.08, yy + 0.08, 0.18, self.c["on_accent"])
                    bx = x + pad + 0.45
                    self.box(bx, yy, bw_m - 0.45, bh, self.c["surface"], shape="rounded", radius=0.16,
                             line=mix(self.c["line"], self.c["bg"], 0.2))
                    self.text(bx + 0.18, yy + 0.13, bw_m - 0.81, bh - 0.2, m.get("text", ""), fs, self.c["text"],
                              fit=False, spacing=1.05)
                yy += bh + 0.18
            return
        # a sketch of an app: sidebar, header, cards and a small bar chart, with no made up numbers
        line = mix(self.c["line"], self.c["bg"], 0.1)
        sk = mix(self.c["line"], self.c["muted"], 0.25)
        side = 0.0
        if kind != "phone":
            side = min(1.1, w * 0.2)
            self.box(x, y, side, h, self.c["dark_bg"])
            for k in range(5):
                c = self.c["accent"] if k == 0 else mix(self.c["dark_bg"], "FFFFFF", 0.22)
                self.box(x + 0.22, y + 0.35 + k * 0.42, side - 0.44, 0.12, c, shape="pill")
        ix, iw = x + side + 0.28, w - side - 0.56
        self.box(ix, y + 0.3, iw * 0.38, 0.16, self.c["text"], shape="pill", alpha=80)
        self.box(ix, y + 0.56, iw * 0.25, 0.1, sk, shape="pill")
        cols = 3 if kind != "phone" else 2
        cg = 0.18
        cw = (iw - cg * (cols - 1)) / cols
        ch = min(1.0, h * 0.24)
        for k in range(cols):
            cx0 = ix + k * (cw + cg)
            hero = k == 0
            self.box(cx0, y + 0.9, cw, ch, self.c["accent"] if hero else self.c["surface"], shape="rounded",
                     radius=0.12, line=None if hero else line, **(self._hero_fill() if hero else {}))
            ink = self.c["on_accent"] if hero else sk
            self.box(cx0 + 0.16, y + 0.9 + 0.18, cw * 0.4, 0.09, ink, shape="pill", alpha=70 if hero else None)
            self.box(cx0 + 0.16, y + 0.9 + 0.42, cw * 0.62, 0.2, ink if hero else self.c["text"], shape="pill",
                     alpha=95 if hero else 75)
        py = y + 0.9 + ch + 0.22
        ph = y + h - 0.28 - py
        if ph > 0.6:
            self.box(ix, py, iw, ph, self.c["surface"], shape="rounded", radius=0.12, line=line)
            bars = [0.35, 0.55, 0.45, 0.7, 0.6, 0.85, 0.75, 0.95]
            nb = len(bars) if kind != "phone" else 5
            bwid = (iw - 0.5) / nb
            for k in range(nb):
                bh = (ph - 0.45) * bars[k]
                hi = k == nb - 1
                self.box(ix + 0.25 + k * bwid + bwid * 0.2, py + ph - 0.22 - bh, bwid * 0.6, bh,
                         self.c["accent"] if hi else mix(self.c["accent"], self.c["surface"], 0.72), shape="rounded",
                         radius=0.05)

    def l_showcase(self, s):
        """Text on the left and a product on the right, shown in a browser window or a phone."""
        self.new_slide(s)
        kind = s.get("device", "browser")
        left_w = 5.3
        top = self.title(s, width=left_w)
        body = s.get("bullets") or s.get("text", "")
        self.text(MX, top, left_w - 0.2, BODY_BOTTOM - top, body, 18, self.c["text"], bullets=bool(s.get("bullets")),
                  minimum=13, gap=0.5)
        if kind == "phone":
            pw, ph = 3.1, 6.3
            px0 = W - MX - 0.9 - pw
            py0 = (H - ph) / 2 + 0.15
            self._glow(px0 + pw / 2, py0 + ph / 2, 6.4)
            self.box(px0, py0, pw, ph, self.c["dark_bg"], shape="rounded", radius=0.45, shadow=True)
            m = 0.14
            self._screen("phone", px0 + m, py0 + m + 0.38, pw - 2 * m, ph - 2 * m - 0.62, s)
            self.box(px0 + pw / 2 - 0.45, py0 + 0.17, 0.9, 0.17, "000000", shape="pill")
            self.box(px0 + pw / 2 - 0.55, py0 + ph - 0.2, 1.1, 0.05, mix(self.c["dark_bg"], "FFFFFF", 0.5), shape="pill")
        else:
            bx0, by0 = left_w + MX + 0.25, 1.3
            bw, bh = W - 0.55 - bx0, BODY_BOTTOM - by0 + 0.35
            self._glow(bx0 + bw * 0.45, by0 + bh / 2, 6.8)
            self.box(bx0, by0, bw, bh, self.c["surface"], shape="rounded", radius=0.18, shadow=True,
                     line=mix(self.c["line"], self.c["bg"], 0.2))
            bar = 0.42
            self.box(bx0, by0, bw, bar, mix(self.c["line"], self.c["bg"], 0.45), shape="rounded", radius=0.18)
            self.box(bx0, by0 + bar - 0.18, bw, 0.18, mix(self.c["line"], self.c["bg"], 0.45))
            for k, c in enumerate(("FF5F57", "FEBC2E", "28C840")):
                self.box(bx0 + 0.22 + k * 0.22, by0 + 0.15, 0.13, 0.13, c, shape="circle")
            self.box(bx0 + 1.2, by0 + 0.09, min(3.6, bw - 1.6), 0.24, self.c["bg"], shape="pill")
            if s.get("url"):
                self.text(bx0 + 1.4, by0 + 0.09, min(3.6, bw - 1.6) - 0.4, 0.24, s["url"], 10, self.c["muted"],
                          anchor="m", fit=False)
            self._screen("browser", bx0, by0 + bar, bw, bh - bar, s)
        self.chrome()

    def _stats_bars(self, s):
        """Big heavy numbers on floating cards, each over a thin progress bar. The highlighted card is lifted
        and filled with the accent gradient."""
        self.new_slide(s)
        top = self.title(s)
        stats = s.get("stats", [])[:4]
        n = max(1, len(stats))
        gap = 0.32
        lift = 0.24
        hi = s.get("highlight")
        cw = (W - 2 * MX - gap * (n - 1)) / n
        y0 = top + 0.1 + (lift if hi is not None else 0)
        ch = BODY_BOTTOM + 0.15 - y0
        pad = 0.38
        has_icons = any(st.get("icon") for st in stats)
        size = 60 if n <= 3 else 54
        for i, st in enumerate(stats):
            on = hi == i
            x = MX + i * (cw + gap)
            y = y0 - (lift if on else 0)
            if on:
                self.box(x, y, cw, ch, None, shape="rounded", shadow=self.shadows or False, **self._hero_fill())
            else:
                self.card(x, y, cw, ch)
            ink = "FFFFFF" if on else self.c["text"]
            soft = mix("FFFFFF", self.c["accent"], 0.18) if on else self.c["muted"]
            cy = y + pad
            if has_icons:
                if st.get("icon"):
                    chip = "FFFFFF" if on else mix(self.c["accent"], "FFFFFF", 0.86)
                    self.box(x + pad, cy, 0.62, 0.62, chip, shape="rounded")
                    self.icon(st["icon"], x + pad + 0.16, cy + 0.16, 0.3, self.c["accent_text"])
                self.text(x + pad + 0.8, cy, cw - 2 * pad - 0.8, 0.62, st.get("label", ""), 14, ink,
                          bold=True, anchor="m", minimum=8)
                cy += 0.62 + 0.25
            else:
                self.text(x + pad, cy, cw - 2 * pad, 0.4, st.get("label", ""), 11, ink, bold=True,
                          minimum=8)
                cy += 0.5
            # the note at the bottom gets the room it needs first; the number takes what is left above it
            need = self._height([st.get("text", "")], self.bfont, 13, cw - 2 * pad, False, 1.12, 0) if st.get("text") else 0
            by = min(cy + 1.25, y + ch - pad - need - 0.34)
            self.text(x + pad, cy, cw - 2 * pad, max(0.6, by - 0.2 - cy), st.get("value", ""), size,
                      ink if on else self.c["text"], font=self.hfont, bold=True, minimum=24, anchor="b", spacing=0.95)
            pct = st.get("percent")
            track = "FFFFFF" if on else mix(self.c["line"], self.c["bg"], 0.1)
            fill = "FFFFFF" if on else self.c["accent"]
            if pct is not None:
                self.box(x + pad, by, cw - 2 * pad, 0.07, track, alpha=30 if on else None)
                self.box(x + pad, by, (cw - 2 * pad) * max(0, min(100, pct)) / 100, 0.07, fill)
            else:
                self.box(x + pad, by, 0.6, 0.07, fill)
            self.text(x + pad, by + 0.3, cw - 2 * pad, y + ch - pad - by - 0.3, st.get("text", ""), 14, soft,
                      minimum=12)
        self.chrome()

    def l_feature(self, s):
        """One giant word, never broken, beside a dark or photo panel and a few points."""
        self.new_slide(s)
        flip = s.get("side", "right") == "left"
        pw = 4.1
        px0 = 5.35 if not flip else MX + 2.9
        wx0, wx1 = (px0 + pw + 0.45, W - MX) if not flip else (MX, px0 - 0.4)
        lx = MX if not flip else px0 + pw + 0.5
        lw = (px0 - 0.5 - MX) if not flip else (W - MX - lx)
        # the panel: a photo with a dark wash, or a dark block with a soft glow
        py0 = 0.75 if self.track_names else 0
        if s.get("image") and self.resolve(s["image"]):
            self.picture(s["image"], px0, py0, pw, H - py0)
            self.box(px0, py0, pw, H - py0, self.c["dark_bg"], alpha=35)
        else:
            self.box(px0, py0, pw, H - py0, self.c["dark_bg"])
            self._glow(px0 + pw / 2, (H + py0) / 2, 4.0, dark=True)
            if s.get("icon"):
                self.icon(s["icon"], px0 + pw / 2 - 0.6, (H + py0) / 2 - 0.6, 1.2, self.c["accent"])
        if s.get("label"):
            self.text(px0 + 0.35 - 2.6, H / 2 - 0.15, 5.2, 0.3, s["label"], 10, self.c["dark_muted"],
                      bold=True, align="c", anchor="m", fit=False, rotation=-90)
        sq = 0.95
        sx = px0 - sq / 2 if not flip else px0 + pw - sq / 2
        self.box(sx, H - 1.75, sq, sq, self.c["accent"], shadow=True)
        self.icon(s.get("badge_icon", "arrow-right"), sx + sq / 2 - 0.22, H - 1.75 + sq / 2 - 0.22, 0.44,
                  self.c["on_accent"])
        # the giant word: whole words only, one per line, or the whole thing written up the side
        words = str(s.get("word", "IDEA")).upper().split() or ["IDEA"]
        ww = wx1 - wx0
        hh = H - 1.6
        widest = max(words, key=lambda p: text_width(p + ".", self.hfont, 100, True))
        across = min(160, int(100 * ww / max(0.01, text_width(widest + ".", self.hfont, 100, True))),
                     int(hh / len(words) / 0.95 * 72))
        line = " ".join(words) + "."
        length = H - 1.3
        up = min(200, int(100 * length / max(0.01, text_width(line, self.hfont, 100, True))), int(ww / 1.0 * 72))
        if up > across * 1.25:
            cx, cy = (wx0 + wx1) / 2, H / 2
            th = up * 1.0 / 72
            self.text(cx - length / 2, cy - th / 2, length, th, " ".join(words[:-1] + [words[-1] + "[.]"]), up,
                      self.c["text"], font=self.hfont, bold=True, align="c", anchor="m", fit=False, spacing=0.9,
                      accent=self.c["accent"], rotation=-90)
        else:
            lh = across * 0.95 / 72
            y0 = (H - lh * len(words)) / 2
            for k, p in enumerate(words):
                last = k == len(words) - 1
                self.text(wx0 - 0.2, y0 + k * lh, ww + 0.4, lh + 0.1, (p + "[.]") if last else p, across,
                          self.c["text"], font=self.hfont, bold=True, align="l" if flip else "r", anchor="m",
                          fit=False, spacing=0.9, accent=self.c["accent"])
        # the text side
        top = self.title(s, width=lw, x=lx)
        if s.get("text"):
            self.text(lx, top - 0.1, lw, 1.1, s["text"], 15, self.c["muted"], minimum=12)
            top += 1.15
        items = s.get("items", [])[:3]
        step = min(1.08, (BODY_BOTTOM + 0.25 - top) / max(1, len(items)))
        ch = step - 0.16
        for k, it in enumerate(items):
            yy = top + k * step
            if ch < 0.7:
                self.warnings.append(f"slide {self.page}: not enough room for every feature item; shorten the text")
                break
            # each item is a small floating tile
            self.card(lx, yy, lw - 0.2, ch)
            cs = 0.5
            chip = self.box(lx + 0.2, yy + (ch - cs) / 2, cs, cs, self.c["accent"] if k == 0 else self.c["dark_bg"],
                            shape="rounded")
            ink = self.c["on_accent"] if k == 0 else "FFFFFF"
            if it.get("icon"):
                self.icon(it["icon"], lx + 0.2 + 0.12, yy + (ch - cs) / 2 + 0.12, 0.26, ink)
            else:
                self.label_in(chip, cs, cs, str(k + 1), 13, ink, minimum=10)
            self.text(lx + 0.9, yy + 0.1, lw - 1.3, 0.34, it.get("title", ""), 15, self.c["text"], bold=True,
                      minimum=10)
            self.text(lx + 0.9, yy + 0.4, lw - 1.15, ch - 0.42, it.get("text", ""), 12, self.c["muted"], minimum=10)
        self.chrome()

    def l_mosaic(self, s):
        """A cluster of diamonds holding photos, icons or short labels, beside the title and text."""
        self.new_slide(s)
        tiles = s.get("tiles", [])[:5]
        n = max(1, len(tiles))
        lw = 5.4
        top = self.title(s, width=lw)
        body = s.get("bullets") or s.get("text", "")
        if body:
            self.text(MX, top, lw - 0.3, 1.9, body, 16, self.c["muted"] if s.get("text") else self.c["text"],
                      bullets=bool(s.get("bullets")), minimum=12, gap=0.45)
        if s.get("value"):
            # the number floats on its own card
            cw, chh = lw - 0.3, 1.6
            vy = BODY_BOTTOM - chh + 0.1
            self.card(MX, vy, cw, chh)
            self.text(MX + 0.35, vy + 0.15, 2.4, 0.95, s["value"], 50, self.c["text"], font=self.hfont, bold=True,
                      minimum=28, anchor="b")
            bw = 2.2
            self.box(MX + 0.35, vy + 1.2, bw, 0.07, mix(self.c["line"], self.c["bg"], 0.1))
            self.box(MX + 0.35, vy + 1.2, bw * min(1, max(0, s.get("percent", 60)) / 100), 0.07, self.c["accent"])
            if s.get("caption"):
                self.text(MX + 2.85, vy + 0.2, cw - 3.1, chh - 0.4, s["caption"], 12, self.c["text"],
                          bold=True, anchor="m", minimum=9)
        lattice = {1: [(0, 0)], 2: [(0, 0), (1, 1)], 3: [(0, 0), (1, 0), (0, 1)], 4: [(0, 0), (1, 0), (0, 1), (1, 1)],
                   5: [(0, 0), (2, 0), (1, 1), (0, 2), (2, 2)]}[n]
        span = max(i + j for i, j in lattice) + 2
        avail_h = BODY_BOTTOM - 0.45
        step = min(avail_h / span, (W - MX - lw - 0.9) / (max(i - j for i, j in lattice) - min(i - j for i, j in lattice) + 2))
        d = step * 2 - 0.12
        mid = (max(i - j for i, j in lattice) + min(i - j for i, j in lattice)) / 2
        cx = (lw + MX + 0.6 + W - MX) / 2
        cy0 = (H - span * step) / 2 + step
        fills = [self.c["accent"], self.c["dark_bg"], self.c["surface"], self.c["ramp"][1], self.c["ramp"][-1]]
        for k, ((i, j), tl) in enumerate(zip(lattice, tiles)):
            x = cx + (i - j - mid) * step
            y = cy0 + (i + j) * step
            if tl.get("image") and self.resolve(tl["image"]):
                self.picture(tl["image"], x - d / 2, y - d / 2, d, d, shape="diamond")
                continue
            f = tl.get("fill") and self.c.get(tl["fill"]) or fills[k % len(fills)]
            self.box(x - d / 2, y - d / 2, d, d, f, shape="diamond", shadow=self.shadows)
            ink = ink_on(f, self.c["text"])
            isz = d * 0.2
            ty = y - (0.25 if tl.get("title") else 0)
            if tl.get("icon"):
                self.icon(tl["icon"], x - isz / 2, ty - isz / 2, isz, ink if f != self.c["surface"] else self.c["accent"])
            if tl.get("title"):
                self.text(x - d * 0.3, ty + isz / 2 + 0.08, d * 0.6, 0.5, tl["title"], 11, ink, bold=True,
                          align="c", minimum=8)
        self.chrome()

    def l_process(self, s):
        if s.get("style") == "columns":
            return self._process_columns(s)
        self.new_slide(s)
        top = self.title(s)
        steps = s.get("steps", s.get("items", []))[:6]
        n = max(2, len(steps))
        cols = self.spectrum(n)
        tip, gap = 0.42, 0.08
        aw = (W - 2 * MX + tip * (n - 1) - gap * (n - 1)) / n
        ah = 1.95 if n <= 3 else 1.55
        lab = 1.45
        y = top + (BODY_BOTTOM - top - ah - 0.3 - lab) / 2 + 0.1
        for i in range(n):
            x = MX + i * (aw - tip + gap)
            c = cols[i]
            notch = tip if i > 0 else 0
            pts = [(x, y), (x + aw - tip, y), (x + aw, y + ah / 2), (x + aw - tip, y + ah), (x, y + ah),
                   (x + notch, y + ah / 2)]
            self.poly(pts, c, shadow=bool(self.shadows), **self.grad(c, 150))
            st = steps[i] if i < len(steps) else {}
            inner = x + notch + 0.15
            iw = aw - tip - notch - 0.15
            self.text(inner, y, iw * 0.5, ah, f"{i + 1:02d}", 30, "FFFFFF", font=self.hfont, bold=True, anchor="m",
                      fit=False)
            if st.get("icon"):
                self.icon(st["icon"], inner + iw - 0.55, y + ah / 2 - 0.25, 0.5, "FFFFFF")
            lx = x + notch / 2
            lw = aw - tip / 2 - notch / 2
            if self.t["style"].get("labels", "cards") == "cards":
                self._lbl(lx + 0.06, y + ah + 0.42, lw - 0.12, lab, st, i, align="c", number=False, size=17, tsize=13,
                          color=c, to=(lx + lw / 2, y + ah + 0.02))
            else:
                self.box(lx + lw / 2 - 0.06, y + ah + 0.18, 0.12, 0.12, c, shape="circle")
                self._lbl(lx, y + ah + 0.42, lw, lab, st, i, align="c", number=False, size=17, tsize=13)
        self.chrome()

    def _process_columns(self, s):
        self.new_slide(s)
        top = self.title(s)
        steps = s.get("steps", [])[:6]
        n = max(1, len(steps))
        ramp = self.ramp(n)
        cw = (W - 2 * MX) / n
        bh = 1.35
        by = BODY_BOTTOM - bh
        for i, st in enumerate(steps):
            x = MX + i * cw
            self.box(x, top, cw, by - top, self.c["surface"] if i % 2 == 0 else mix(self.c["surface"], self.c["line"], 0.5))
            self.text(x + 0.3, top + 0.3, cw - 0.6, 0.8, f"{i + 1:02d}", 36, self.c["accent_text"], font=self.hfont,
                      bold=True, fit=False)
            self.text(x + 0.3, top + 1.15, cw - 0.6, by - top - 1.35, st.get("text", ""), 16, self.c["muted"], minimum=12)
            self.box(x, by, cw, bh, ramp[i])
            ink = ink_on(ramp[i], self.c["text"])
            self.icon(st.get("icon"), x + (cw - 0.45) / 2, by + 0.22, 0.45, ink)
            self.text(x + 0.15, by + 0.75, cw - 0.3, 0.45, st.get("title", ""), 16, ink, font=self.hfont, bold=True,
                      align="c", minimum=11)
        self.chrome()

    def l_timeline(self, s):
        self.new_slide(s)
        top = self.title(s)
        ev = s.get("events", [])[:6]
        n = max(1, len(ev))
        ly = (top + BODY_BOTTOM) / 2
        self.box(MX, ly - 0.015, W - 2 * MX, 0.03, self.c["line"])
        cw = (W - 2 * MX) / n
        for i, e in enumerate(ev):
            cx = MX + cw * (i + 0.5)
            hero = s.get("highlight") == i
            self.box(cx - 0.2, ly - 0.2, 0.4, 0.4, self.c["accent"] if hero else self.c["bg"], shape="circle",
                     line=self.c["accent"], line_w=3)
            if self.t["style"].get("labels", "cards") == "cards":
                lw = min(2 * cw - 0.3, 3.0)
                lx = min(max(self.edge(0.1), cx - lw / 2), W - MX + 0.1 - lw)
                if i % 2 == 0:
                    self._lbl(lx, top, lw, ly - 0.42 - top, e, i, align="c", number=False, size=17, tsize=13,
                              valign="b", head=e.get("date"), to=(cx, ly - 0.22))
                else:
                    self._lbl(lx, ly + 0.42, lw, BODY_BOTTOM + 0.1 - ly - 0.42, e, i, align="c", number=False,
                              size=17, tsize=13, head=e.get("date"), to=(cx, ly + 0.22))
                continue
            y0 = ly - 1.95 if i % 2 == 0 else ly + 0.4
            self.text(cx - cw / 2 + 0.1, y0, cw - 0.2, 0.45, e.get("date", ""), 20, self.c["accent_text"],
                      font=self.hfont, bold=True, align="c", fit=False)
            self.text(cx - cw / 2 + 0.1, y0 + 0.5, cw - 0.2, 0.45, e.get("title", ""), 17, self.c["text"],
                      font=self.hfont, bold=True, align="c", minimum=12)
            self.text(cx - cw / 2 + 0.1, y0 + 0.95, cw - 0.2, 0.7, e.get("text", ""), 14, self.c["muted"], align="c",
                      minimum=12)
        self.chrome()

    def l_cycle(self, s):
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:6]
        n = max(2, len(items))
        ramp = self.ramp(n)
        d = min(4.2, BODY_BOTTOM - top - 0.1)
        cx, cy = W / 2, (top + BODY_BOTTOM) / 2
        span = 360.0 / n
        if s.get("style", "ring") != "arcs":
            self._ring_arrows(cx, cy, d, n, items, s.get("center"))
        else:
            self._cycle_arcs(cx, cy, d, n, items, ramp, s.get("center"))
        self._around(items, span, cx, d, top)
        self.chrome()

    def _ring_arrows(self, cx, cy, d, n, items, center):
        """A thick ring cut into pieces that point into each other, each in its own shade."""
        cols = self.spectrum(n)
        span = 360.0 / n
        ro, ri = d / 2, d / 2 * 0.56
        tip = min(11.0, span * 0.2)
        for i in range(n):
            a0, a1 = -90 + i * span + 1.6, -90 + (i + 1) * span - 1.6
            self.poly(ring_seg(cx, cy, ro, ri, a0, a1, tip), cols[i], shadow=bool(self.shadows), **self.grad(cols[i]))
            mid = math.radians(-90 + (i + 0.5) * span + tip / 2)
            rm = (ro + ri) / 2
            bx, by = cx + rm * math.cos(mid), cy + rm * math.sin(mid)
            if i < len(items) and items[i].get("icon"):
                self.icon(items[i]["icon"], bx - 0.24, by - 0.24, 0.48, "FFFFFF")
            else:
                self.text(bx - 0.4, by - 0.25, 0.8, 0.5, f"{i + 1:02d}", 20, "FFFFFF", font=self.hfont, bold=True,
                          align="c", anchor="m", fit=False)
        dd = ri * 2 - 0.3
        light = max(self.c["bg"], self.c["surface"], key=luminance)
        self.box(cx - dd / 2, cy - dd / 2, dd, dd, light, shape="circle", shadow=bool(self.shadows),
                 line=self.surface_line())
        if center:
            self.text(cx - dd * 0.4, cy - dd * 0.35, dd * 0.8, dd * 0.7, center, 20, self.c["text"], font=self.hfont,
                      bold=True, align="c", anchor="m", minimum=12)

    def _cycle_arcs(self, cx, cy, d, n, items, ramp, center):
        span = 360.0 / n
        pd = d + 0.75
        plate = max(self.c["bg"], self.c["surface"], key=luminance) if self.shadows else self.c["surface"]
        self.box(cx - pd / 2, cy - pd / 2, pd, pd, plate, shape="circle", shadow=self.shadows or False)
        for i in range(n):
            a0 = (270 + i * span + 2) % 360
            a1 = (270 + (i + 1) * span - 2) % 360
            self.box(cx - d / 2, cy - d / 2, d, d, ramp[i], shape="arc", arc=(a0, a1, 0.17))
            mid = math.radians(270 + (i + 0.5) * span)
            rr = d / 2 - d * 0.085
            bx, by = cx + rr * math.cos(mid), cy + rr * math.sin(mid)
            ink = ink_on(ramp[i], self.c["text"])
            if i < len(items) and items[i].get("icon"):
                self.icon(items[i]["icon"], bx - 0.22, by - 0.22, 0.44, ink)
            else:
                self.text(bx - 0.4, by - 0.25, 0.8, 0.5, f"{i + 1:02d}", 16, ink, font=self.hfont, bold=True,
                          align="c", anchor="m", fit=False)
        if center:
            self.text(cx - d * 0.3, cy - 0.6, d * 0.6, 1.2, center, 22, self.c["text"], font=self.hfont,
                      bold=True, align="c", anchor="m", minimum=13)

    def _around(self, items, span, cx, d, top):
        """Titles and text for the pieces of a ring, on the side each piece sits."""
        right = [i for i in range(len(items)) if math.cos(math.radians(270 + (i + 0.5) * span)) >= -0.01]
        left = [i for i in range(len(items)) if i not in right]
        cards = self.t["style"].get("labels", "cards") == "cards"
        colw = cx - d / 2 - MX - (0.75 if cards else 0.4)
        cy = (top + BODY_BOTTOM) / 2
        cols = self.spectrum(max(2, len(items)))
        for side, idxs in (("r", right), ("l", left)):
            idxs = sorted(idxs, key=lambda k: math.sin(math.radians(270 + (k + 0.5) * span)))
            rh = (BODY_BOTTOM - top) / max(len(idxs), 2)
            for j, k in enumerate(idxs):
                y = top + j * rh + (rh - 1.3) / 2 + (0 if len(idxs) > 1 else rh / 2)
                it = items[k]
                if cards:
                    x = cx + d / 2 + 0.75 if side == "r" else MX
                    a = math.radians(270 + (k + 0.5) * span)
                    to = (cx + d / 2 * math.cos(a) * 1.02, cy + d / 2 * math.sin(a) * 1.02)
                    self._lbl(x, y - 0.1, colw, 1.5, it, k, align="l" if side == "r" else "r", size=17, tsize=13,
                              color=cols[k], valign="m", to=to)
                    continue
                x = cx + d / 2 + 0.4 if side == "r" else MX
                head = f"[{k + 1:02d}]  {it.get('title', '')}" if side == "r" else f"{it.get('title', '')}  [{k + 1:02d}]"
                self.text(x, y, colw, 0.45, head, 18, self.c["text"], font=self.hfont, bold=True, align=side,
                          minimum=13)
                self.text(x, y + 0.48, colw, 0.85, it.get("text", ""), 15, self.c["muted"], align=side, minimum=12)

    # ---- infographic layouts: shapes drawn as native freeforms, in shades that drift across the diagram

    def _lbl(self, x, y, w, h, it, i, align="l", size=17, tsize=13, number=True, color=None, valign="t", to=None,
             head=None):
        """A numbered title over a line or two of text. In the default "cards" label style the words sit on a
        floating card sized to them, edged in the piece's color and joined to the piece by a line ending in a
        dot at `to`, so no text floats loose. valign places the card in its space: t, m or b."""
        t = it.get("title", "")
        if number:
            t = f"{t}  [{i + 1:02d}]" if align == "r" else f"[{i + 1:02d}]  {t}"
        if self.t["style"].get("labels", "cards") != "cards":
            yy = y
            if head:
                self.text(x, yy, w, 0.34, head, 14, self.c["accent_text"], font=self.hfont, bold=True, align=align,
                          fit=False)
                yy += 0.34
            self.text(x, yy, w, 0.42, t, size, self.c["text"], font=self.hfont, bold=True, align=align, minimum=12)
            if it.get("text"):
                self.text(x, yy + 0.44, w, max(0.3, h - (yy - y) - 0.44), it["text"], tsize, self.c["muted"],
                          align=align, minimum=11)
            return (x, y, w, h)
        color = color or self.c["accent"]
        pad, side = 0.18, 0.07
        iw = w - 2 * pad - (0 if align == "c" else side)
        tl = min(2, count_lines(strip_marks(t), self.hfont, size, iw, True))
        th = tl * size * 1.2 / 72
        hh = 0.3 if head else 0
        body = self._height([it["text"]], self.bfont, tsize, iw, False, 1.12, 0) if it.get("text") else 0
        need = pad + hh + th + (0.06 + body if body else 0) + pad
        ch = min(max(h, 0.6), need)
        cy = {"t": y, "m": y + (h - ch) / 2, "b": y + h - ch}.get(valign, y)
        if to:
            self._connect((x, cy, w, ch), to, color)
        self.card(x, cy, w, ch)
        # a strip of the piece's color on the side that faces it, or along the top of a centered card
        if align == "c":
            self.box(x + w / 2 - 0.3, cy, 0.6, 0.06, color, shape="rounded", radius=0.03)
            tx = x + pad
        elif align == "r":
            self.box(x + w - side, cy + 0.14, side, ch - 0.28, color, shape="rounded", radius=0.03)
            tx = x + pad
        else:
            self.box(x, cy + 0.14, side, ch - 0.28, color, shape="rounded", radius=0.03)
            tx = x + pad + side
        yy = cy + pad
        if head:
            self.text(tx, yy - 0.02, iw, 0.3, head, 12, self.c["accent_text"], bold=True, align=align, fit=False)
            yy += hh
        self.text(tx, yy, iw, th + 0.02, t, size, self.c["text"], font=self.hfont, bold=True, align=align,
                  minimum=12, spacing=1.0)
        if it.get("text"):
            self.text(tx, yy + th + 0.06, iw, max(0.3, cy + ch - pad - (yy + th + 0.06) + 0.04), it["text"], tsize,
                      self.c["muted"], align=align, minimum=10)
        return (x, cy, w, ch)

    def _connect(self, rect, to, color):
        """A thin line from the nearest edge of a card to a point on its shape, ending in a dot."""
        x, y, w, h = rect
        px, py = to
        if py < y - 0.05 and x - 0.2 <= px <= x + w + 0.2:
            sx, sy = min(max(px, x + 0.3), x + w - 0.3), y
        elif py > y + h + 0.05 and x - 0.2 <= px <= x + w + 0.2:
            sx, sy = min(max(px, x + 0.3), x + w - 0.3), y + h
        elif px >= x + w:
            sx, sy = x + w, min(max(py, y + 0.25), y + h - 0.25)
        else:
            sx, sy = x, min(max(py, y + 0.25), y + h - 0.25)
        line = mix(color, self.c["bg"], 0.35)
        if abs(sx - px) < 0.01 or abs(sy - py) < 0.01:
            self.box(min(sx, px) - (0.01 if abs(sx - px) < 0.01 else 0), min(sy, py) - (0.01 if abs(sy - py) < 0.01 else 0),
                     max(0.02, abs(px - sx)), max(0.02, abs(py - sy)), line, decor=True)
        else:
            self.stroke([(sx, sy), (px, py)], line, 1.5)
        self.box(px - 0.07, py - 0.07, 0.14, 0.14, color, shape="circle", line=self.c["bg"], line_w=1.5)

    def _badge(self, cx, cy, d, color, icon=None, label=None):
        """A white disc with a shadow, holding an icon or a number in the piece's color."""
        light = max(self.c["bg"], self.c["surface"], key=luminance)
        self.box(cx - d / 2, cy - d / 2, d, d, light, shape="circle", shadow=bool(self.shadows),
                 line=self.surface_line())
        if icon:
            self.icon(icon, cx - d * 0.27, cy - d * 0.27, d * 0.54, color)
        elif label:
            self.text(cx - d / 2, cy - d / 2, d, d, label, max(11, int(d * 26)), color, font=self.hfont, bold=True,
                      align="c", anchor="m", fit=False)

    def l_loop(self, s):
        """An infinity loop: two sides of one process that feed each other, two to six pieces."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:6]
        n = max(2, len(items))
        cols = self.spectrum(n)
        cx, cy = W / 2, (top + BODY_BOTTOM) / 2 + 0.05
        a = 2.85
        k = min(1.75, (BODY_BOTTOM - top - 0.4) / 2) / (0.354 * a)
        thick = 0.62
        # Bernoulli's lemniscate, made rounder, starting at the crossing and running round the left lobe first
        line = []
        steps = 720
        for j in range(steps + 1):
            t = math.pi / 2 + 2 * math.pi * j / steps
            den = 1 + math.sin(t) ** 2
            line.append((cx + a * math.cos(t) / den, cy + k * a * math.sin(t) * math.cos(t) / den))
        lens = [0.0]
        for j in range(1, len(line)):
            lens.append(lens[-1] + math.hypot(line[j][0] - line[j - 1][0], line[j][1] - line[j - 1][1]))
        total = lens[-1]

        def at(frac):
            target = frac * total
            j = min(range(len(lens)), key=lambda q: abs(lens[q] - target))
            return j
        mids = []
        # the pieces start a little past the crossing, so one band passes cleanly over the other there
        off = 1 / (4 * n)
        for i in range(n):
            j0, j1 = at(i / n + off), at(min(1.0, (i + 1) / n + off))
            seg = line[j0:j1 + 1]
            if i == n - 1:
                seg = seg + line[1:at(off) + 1]
            self.poly(band_pts(seg, thick), cols[i], line=self.c["bg"], line_w=2.5, shadow=bool(self.shadows),
                      **self.grad(cols[i]))
            mids.append(line[at((i + 0.5) / n + off)])
        for i, (mx, my) in enumerate(mids):
            it = items[i] if i < len(items) else {}
            self._badge(mx, my, 0.78, cols[i], icon=it.get("icon"), label=f"{i + 1:02d}")
        left = sorted([i for i in range(len(items)) if mids[i][0] < cx], key=lambda i: mids[i][1])
        right = sorted([i for i in range(len(items)) if mids[i][0] >= cx], key=lambda i: mids[i][1])
        colw = cx - a - 0.45 - MX
        for side, idxs in (("r", left), ("l", right)):
            for i in idxs:
                my = mids[i][1]
                y = min(max(top, my - 0.55), BODY_BOTTOM - 1.15)
                if len(idxs) == 1:
                    y = cy - 0.55
                x = MX if side == "r" else cx + a + 0.45
                self._lbl(x, y, colw, 1.15, items[i], i, align=side, color=cols[i], valign="m",
                          to=(cx - a - 0.31 if side == "r" else cx + a + 0.31, my))
        if s.get("center"):
            self.text(cx - 1.2, cy + 0.5, 2.4, 0.4, s["center"], 13, self.c["muted"], bold=True, align="c",
                      fit=False)
        self.chrome()

    def l_wave(self, s):
        """A journey along a wave, stops alternating above and below the line, three to six stops."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:6]
        n = max(2, len(items))
        cols = self.spectrum(n)
        step = (W - 2 * MX) / n
        x0 = MX + step / 2
        amp = 0.55
        cy = (top + BODY_BOTTOM) / 2 + 0.05
        xs = [self.edge(0.2) + (W - MX + 0.2 - self.edge(0.2)) * j / 300 for j in range(301)]
        line = [(x, cy - amp * math.cos(math.pi * (x - x0) / step)) for x in xs]
        self.poly(band_pts(line, 0.12), cols[0], gradient=(cols[0], cols[-1]), grad_angle=90)
        d = 1.0
        for i in range(n):
            x = x0 + i * step
            up = i % 2 == 0
            y = cy - amp if up else cy + amp
            it = items[i] if i < len(items) else {}
            light = max(self.c["bg"], self.c["surface"], key=luminance)
            self.box(x - d / 2, y - d / 2, d, d, light, shape="circle", shadow=bool(self.shadows))
            self.box(x - d / 2, y - d / 2, d, d, cols[i], shape="donut", thick=0.11)
            if it.get("icon"):
                self.icon(it["icon"], x - 0.22, y - 0.22, 0.44, cols[i])
            else:
                self.text(x - 0.4, y - 0.25, 0.8, 0.5, f"{i + 1:02d}", 18, cols[i], font=self.hfont, bold=True,
                          align="c", anchor="m", fit=False)
            lw = min(2 * step - 0.3, 3.0)
            lx = min(max(self.edge(0.1), x - lw / 2), W - MX + 0.1 - lw)
            if up:
                ly0 = max(top - 0.1, y - d / 2 - 1.3)
                self._lbl(lx, ly0, lw, y - d / 2 - 0.1 - ly0, it, i, align="c", size=16, tsize=12, color=cols[i],
                          valign="b")
            else:
                self._lbl(lx, y + d / 2 + 0.12, lw, BODY_BOTTOM + 0.15 - (y + d / 2 + 0.12), it, i, align="c", size=16,
                          color=cols[i],
                          tsize=12)
        self.chrome()

    def l_stack(self, s):
        """Layers stacked like plates, seen from above at an angle, two to six layers. Item 1 is the top."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:6]
        n = max(2, len(items))
        cols = self.spectrum(n)
        cx = W / 2
        hw, th = 1.85, 0.24
        hh = hw * 0.5
        avail = BODY_BOTTOM - top - 0.1
        step = min(0.8, (avail - 2 * hh - th) / max(1, n - 1))
        y0 = top + 0.05 + hh + (avail - ((n - 1) * step + 2 * hh + th)) / 2
        ys = [y0 + i * step for i in range(n)]
        for i in reversed(range(n)):
            y, c = ys[i], cols[i]
            self.poly([(cx - hw, y), (cx, y + hh), (cx, y + hh + th), (cx - hw, y + th)], mix(c, "000000", 0.18),
                      decor=True)
            self.poly([(cx, y + hh), (cx + hw, y), (cx + hw, y + th), (cx, y + hh + th)], mix(c, "000000", 0.32),
                      decor=True)
            self.poly([(cx, y - hh), (cx + hw, y), (cx, y + hh), (cx - hw, y)], c,
                      shadow=bool(self.shadows) and i == n - 1, **self.grad(c, 160))
        if items and items[0].get("icon"):
            self.icon(items[0]["icon"], cx - 0.3, ys[0] - 0.3, 0.6, "FFFFFF")
        colw = cx - hw - 0.55 - MX - 0.62
        for i, it in enumerate(items):
            y = ys[i] + th / 2
            right = i % 2 == 1
            ex = cx + hw + 0.08 if right else cx - hw - 0.08
            bx = cx + hw + 0.55 if right else cx - hw - 0.55
            self.box(min(ex, bx), y - 0.01, abs(bx - ex), 0.02, mix(cols[i], self.c["bg"], 0.35))
            self.box(ex - 0.06, y - 0.06, 0.12, 0.12, cols[i], shape="circle")
            self.box(bx - 0.28, y - 0.28, 0.56, 0.56, cols[i], shape="circle", shadow=bool(self.shadows),
                     **self.grad(cols[i]))
            if it.get("icon"):
                self.icon(it["icon"], bx - 0.15, y - 0.15, 0.3, "FFFFFF")
            else:
                self.text(bx - 0.28, y - 0.28, 0.56, 0.56, f"{i + 1}", 14, "FFFFFF", font=self.hfont, bold=True,
                          align="c", anchor="m", fit=False)
            rows = 2 * step
            ly = y - 0.24
            if right:
                self._lbl(bx + 0.42, ly, colw, rows, it, i, number=False, size=16, tsize=12, color=cols[i])
            else:
                self._lbl(MX, ly, colw, rows, it, i, align="r", number=False, size=16, tsize=12, color=cols[i])
        self.chrome()

    def l_target(self, s):
        """A bullseye: rings from the outside in, item 1 outermost and the last item the goal at the center."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:5]
        n = max(2, len(items))
        cols = self.spectrum(n)[::-1]
        D = min(4.3, BODY_BOTTOM - top - 0.05)
        cx, cy = W - MX - D / 2 - 0.35, (top + BODY_BOTTOM) / 2 + 0.05
        radii = [D / 2 * (1 - k / (n + 0.35)) for k in range(n)]
        self.box(cx - D / 2, cy - D / 2, D, D, cols[0], shape="circle", shadow=bool(self.shadows))
        for k in range(n):
            r = radii[k]
            self.box(cx - r, cy - r, 2 * r, 2 * r, cols[k], shape="circle", line=self.c["bg"], line_w=3,
                     **self.grad(cols[k], 150))
        # the arrow, coming in from the top right
        ang = math.radians(-38)
        L = D * 0.78
        ux, uy = math.cos(ang), math.sin(ang)
        tipx, tipy = cx + 0.05 * ux, cy + 0.05 * uy
        endx, endy = cx + L * ux, cy + L * uy
        ink = self.c["dark_bg"]
        self.poly(band_pts([(tipx + 0.2 * ux, tipy + 0.2 * uy), (endx, endy)], 0.075), ink)
        nx, ny = -uy, ux
        self.poly([(tipx, tipy), (tipx + 0.38 * ux + 0.16 * nx, tipy + 0.38 * uy + 0.16 * ny),
                   (tipx + 0.38 * ux - 0.16 * nx, tipy + 0.38 * uy - 0.16 * ny)], ink)
        for sgn in (1, -1):
            bx, by = endx - 0.42 * ux, endy - 0.42 * uy
            self.poly([(bx, by), (bx + 0.35 * ux + sgn * 0.28 * nx, by + 0.35 * uy + sgn * 0.28 * ny),
                       (bx + 0.62 * ux + sgn * 0.28 * nx, by + 0.62 * uy + sgn * 0.28 * ny),
                       (bx + 0.42 * ux, by + 0.42 * uy)], self.c["accent"])
        # numbers on each ring, along one ray
        ray = math.radians(152)
        for k in range(n):
            r_mid = (radii[k] + (radii[k + 1] if k + 1 < n else 0)) / 2 if k + 1 < n else radii[k] * 0.45
            px_, py_ = cx + r_mid * math.cos(ray), cy + r_mid * math.sin(ray)
            self._badge(px_, py_, 0.4, cols[k], label=str(k + 1))
        tx = MX
        tw = cx - D / 2 - 0.6 - tx
        rh = (BODY_BOTTOM - top) / max(len(items), 3)
        for i, it in enumerate(items):
            y = top + i * rh + (rh - min(rh, 1.2)) / 2
            self.box(tx, y + 0.02, 0.38, 0.38, cols[i], shape="circle", **self.grad(cols[i]))
            self.text(tx, y + 0.02, 0.38, 0.38, str(i + 1), 19, "FFFFFF", font=self.hfont, bold=True, align="c",
                      anchor="m", fit=False)
            self._lbl(tx + 0.5, y, tw - 0.5, min(rh, 1.2), it, i, number=False, color=cols[i], valign="m")
        self.chrome()

    def l_honeycomb(self, s):
        """Hexagons that lock together in a zigzag, three to seven of them, labels above and below."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:7]
        n = max(3, len(items))
        cols = self.spectrum(n)
        lab = 0.88
        avail = BODY_BOTTOM - top
        R = min(1.15, (W - 2 * MX - 0.4) / (1.5 * (n - 1) + 2), (avail - 2 * lab) / (0.866 * 3))
        g = 0.07
        span = 1.5 * R * (n - 1) + 2 * R
        x0 = (W - span) / 2 + R
        cy = top + (avail - (2 * lab + 2.6 * R)) / 2 + lab + 0.866 * R * 1.5
        for i in range(n):
            x = x0 + i * 1.5 * R
            y = cy - 0.433 * R if i % 2 == 0 else cy + 0.433 * R
            pts = [(x + (R - g) * math.cos(math.radians(60 * q)), y + (R - g) * math.sin(math.radians(60 * q)))
                   for q in range(6)]
            self.poly(pts, cols[i], shadow=bool(self.shadows), **self.grad(cols[i], 150))
            it = items[i] if i < len(items) else {}
            if it.get("icon"):
                self.icon(it["icon"], x - R * 0.24, y - R * 0.36, R * 0.48, "FFFFFF")
            self.text(x - R * 0.6, y + R * 0.16, R * 1.2, R * 0.42, f"{i + 1:02d}", 19, "FFFFFF", font=self.hfont,
                      bold=True, align="c", anchor="m", fit=False)
            lw = min(3 * R - 0.3, 3.2)
            lx = min(max(self.edge(0.2), x - lw / 2), W - MX + 0.2 - lw)
            if i % 2 == 0:
                self._lbl(lx, y - 0.866 * R - lab - 0.12, lw, lab, it, i, align="c", number=False, size=16, tsize=12,
                          color=cols[i], valign="b")
            else:
                self._lbl(lx, y + 0.866 * R + 0.12, lw, lab, it, i, align="c", number=False, size=16, tsize=12,
                          color=cols[i])
        self.chrome()

    def l_pillars(self, s):
        """Tall capsules that step up and down across the slide, three to six of them, joined by a soft line."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:6]
        n = max(3, len(items))
        cols = self.spectrum(n)
        cw = (W - 2 * MX) / n
        pw = min(1.25, cw * 0.62)
        lab = 1.3
        ph = BODY_BOTTOM - top - lab
        centers = []
        for i in range(n):
            y = top if i % 2 == 0 else top + lab
            centers.append((MX + cw * (i + 0.5), y + ph / 2))
        line = []
        for j in range(301):
            x = MX + (W - 2 * MX) * j / 300
            f = (x - centers[0][0]) / cw
            line.append((x, (top + lab / 2 + ph / 2) - lab / 2 * math.cos(math.pi * f)))
        self.stroke(line, mix(self.c["accent"], self.c["bg"], 0.55), 2.5)
        for i in range(n):
            x, yc = centers[i]
            y = yc - ph / 2
            c = cols[i]
            self.box(x - pw / 2, y, pw, ph, c, shape="pill", shadow=bool(self.shadows), **self.grad(c, 180))
            it = items[i] if i < len(items) else {}
            bd = pw * 0.74
            by = y + pw / 2 if i % 2 == 0 else y + ph - pw / 2
            self._badge(x, by, bd, c, label=f"{i + 1:02d}")
            iy = y + ph - pw * 0.9 if i % 2 == 0 else y + pw * 0.55
            if it.get("icon"):
                self.icon(it["icon"], x - 0.21, iy, 0.42, "FFFFFF")
            lw = cw - 0.1
            if i % 2 == 0:
                self._lbl(x - lw / 2, y + ph + 0.12, lw, lab - 0.12, it, i, align="c", number=False, size=16, tsize=12,
                          color=c)
            else:
                self._lbl(x - lw / 2, top, lw, lab - 0.12, it, i, align="c", number=False, size=16, tsize=12,
                          color=c, valign="b")
        self.chrome()

    def l_climb(self, s):
        """Steps that rise toward a goal, three to six of them; the last one carries a trophy unless it has an icon."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:6]
        n = max(3, len(items))
        cols = self.spectrum(n)
        gap = 0.14
        cw = (W - 2 * MX - gap * (n - 1)) / n
        lab = 1.2
        hmax = BODY_BOTTOM - top - lab
        hmin = hmax * 0.32
        for i in range(n):
            h = hmin + (hmax - hmin) * i / (n - 1)
            x = MX + i * (cw + gap)
            y = BODY_BOTTOM - h
            c = cols[i]
            self.poly(round_rect_pts(x, y, cw, h, (0.16, 0.16, 0.02, 0.02)), c, shadow=bool(self.shadows),
                      **self.grad(c, 165))
            it = items[i] if i < len(items) else {}
            self.text(x + 0.2, y + 0.15, cw - 0.4, 0.8, f"{i + 1:02d}", 34, "FFFFFF", font=self.hfont, bold=True,
                      fit=False)
            icon = it.get("icon")
            if icon:
                # level with the number, so even the shortest step has room for it
                self.icon(icon, x + cw - 0.22 - 0.44, y + 0.15 + 0.29 - 0.22, 0.44, "FFFFFF")
            self._lbl(x + 0.05, y - lab + 0.05, cw - 0.1, lab - 0.12, it, i, number=False, size=16, tsize=12, color=c,
                      valign="b")
        self.chrome()

    def l_numbered(self, s):
        """Big numbers on floating cards, two to eight points, in one or two rows."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:8]
        n = max(1, len(items))
        cols = self.spectrum(n)
        per = n if n <= 4 else math.ceil(n / 2)
        rows = 1 if n <= 4 else 2
        gap = 0.3
        cw = (W - 2 * MX - gap * (per - 1)) / per
        avail = BODY_BOTTOM - top
        ch = min(2.6, (avail - gap * (rows - 1)) / rows)
        y0 = top + (avail - (ch * rows + gap * (rows - 1))) / 2
        for i, it in enumerate(items):
            r, c = divmod(i, per)
            x, y = MX + c * (cw + gap), y0 + r * (ch + gap)
            self.card(x, y, cw, ch)
            big = 54 if rows == 1 else 44
            nw = text_width(str(i + 1), self.hfont, big, True) + 0.15
            self.text(x + 0.25, y + 0.12, nw + 0.2, big / 72 * 1.25, str(i + 1), big, cols[i], font=self.hfont,
                      bold=True, fit=False)
            tx = x + 0.25 + nw + 0.1
            self.text(tx, y + 0.3, x + cw - 0.2 - tx, 0.42, it.get("title", ""), 16, self.c["text"], font=self.hfont,
                      bold=True, minimum=11)
            ty = y + big / 72 * 1.25 + 0.2
            self.text(x + 0.25, ty, cw - 0.5, ch - (ty - y) - 0.35, it.get("text", ""), 13, self.c["muted"],
                      minimum=11)
            self.box(x + 0.25, y + ch - 0.22, cw - 0.62, 0.025, mix(cols[i], self.c["bg"], 0.55))
            self.box(x + cw - 0.37 - 0.06, y + ch - 0.22 - 0.05, 0.12, 0.12, cols[i], shape="circle")
        self.chrome()

    def l_petals(self, s):
        """Four petals around a center idea, one per point, like quarters of a flower."""
        self.new_slide(s)
        top = self.title(s)
        items = (s.get("items", []) + [{}] * 4)[:4]
        if len(s.get("items", [])) != 4:
            self.warnings.append(f"slide {self.page}: petals shows exactly four items")
        cols = self.spectrum(4)
        g = 0.12
        P = min(1.95, (BODY_BOTTOM - top - g - 0.1) / 2)
        cx, cy = W / 2, (top + BODY_BOTTOM) / 2 + 0.05
        big, small = P * 0.5, 0.08
        quads = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        # the sharp corner always points at the center
        corners = {(-1, -1): (big, big, small, big), (1, -1): (big, big, big, small),
                   (1, 1): (small, big, big, big), (-1, 1): (big, small, big, big)}
        for i, (sx, sy) in enumerate(quads):
            x = cx + (g / 2 if sx > 0 else -g / 2 - P)
            y = cy + (g / 2 if sy > 0 else -g / 2 - P)
            self.poly(round_rect_pts(x, y, P, P, corners[(sx, sy)]), cols[i], shadow=bool(self.shadows),
                      **self.grad(cols[i], 135))
            px_, py_ = x + P / 2 + sx * P * 0.06, y + P / 2 + sy * P * 0.06
            if items[i].get("icon"):
                self.icon(items[i]["icon"], px_ - 0.25, py_ - 0.38, 0.5, "FFFFFF")
            self.text(px_ - 0.5, py_ + 0.14, 1.0, 0.42, f"{i + 1:02d}", 19, "FFFFFF", font=self.hfont, bold=True,
                      align="c", anchor="m", fit=False)
            lw = cx - P - g / 2 - 0.45 - MX
            lx = MX if sx < 0 else cx + P + g / 2 + 0.45
            ly = y + 0.1 if sy < 0 else y + P - 1.25
            self._lbl(lx, ly, lw, 1.2, items[i], i, align="r" if sx < 0 else "l", color=cols[i],
                      valign="t" if sy < 0 else "b")
        dd = P * 0.62
        light = max(self.c["bg"], self.c["surface"], key=luminance)
        self.box(cx - dd / 2, cy - dd / 2, dd, dd, light, shape="circle", shadow=bool(self.shadows),
                 line=self.surface_line())
        if s.get("center"):
            self.text(cx - dd * 0.42, cy - dd * 0.4, dd * 0.84, dd * 0.8, s["center"], 15, self.c["text"],
                      font=self.hfont, bold=True, align="c", anchor="m", minimum=10)
        self.chrome()

    def l_funnel(self, s):
        """Stages that narrow from many to few, three to six of them, labels on the right."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:6]
        n = max(2, len(items))
        cols = self.spectrum(n)
        FW = 5.4
        cx = MX + 0.2 + FW / 2
        gap = 0.09
        avail = BODY_BOTTOM - top - 0.05
        sh = (avail - gap * (n - 1)) / n
        narrow = FW * 0.26
        lx = cx + FW / 2 + 0.75
        for i in range(n):
            y = top + i * (sh + gap)
            wt = FW - (FW - narrow) * i / n
            wb = FW - (FW - narrow) * (i + 1) / n
            c = cols[i]
            self.poly([(cx - wt / 2, y), (cx + wt / 2, y), (cx + wb / 2, y + sh), (cx - wb / 2, y + sh)], c,
                      shadow=bool(self.shadows), **self.grad(c, 160))
            it = items[i] if i < len(items) else {}
            if it.get("value"):
                if it.get("icon") and wb > 2.3:
                    self.icon(it["icon"], cx - wb / 2 + 0.3, y + sh / 2 - 0.19, 0.38, "FFFFFF")
                self.text(cx - wb / 2, y, wb, sh, it["value"], 22, "FFFFFF", font=self.hfont, bold=True, align="c",
                          anchor="m", minimum=14)
            elif it.get("icon"):
                self.icon(it["icon"], cx - 0.22, y + sh / 2 - 0.22, 0.44, "FFFFFF")
            ex = cx + (wt + wb) / 4 + 0.1
            ym = y + sh / 2
            self.box(ex, ym - 0.01, lx - 0.2 - ex, 0.02, mix(c, self.c["bg"], 0.4))
            self.box(lx - 0.26, ym - 0.07, 0.14, 0.14, c, shape="circle")
            self._lbl(lx, ym - min(0.6, sh / 2), W - MX - lx, max(0.75, sh), it, i, size=17, tsize=13, color=c,
                      valign="m")
        self.chrome()

    def l_quadrant(self, s):
        """A two by two grid on two axes, like effort against impact. `quadrants` go top left, top right,
        bottom left, bottom right; `highlight` fills one."""
        self.new_slide(s)
        top = self.title(s)
        quads = (s.get("quadrants", []) + [{}] * 4)[:4]
        ax = s.get("x_axis") or {}
        ay = s.get("y_axis") or {}
        ax = {"title": ax} if isinstance(ax, str) else ax
        ay = {"title": ay} if isinstance(ay, str) else ay
        cols = self.spectrum(4)
        x0, x1 = MX + 0.75, W - MX
        y0, y1 = top + 0.05, BODY_BOTTOM - 0.5
        g = 0.16
        cw, ch = (x1 - x0 - g) / 2, (y1 - y0 - g) / 2
        hi = s.get("highlight")
        for i, q in enumerate(quads):
            r, c = divmod(i, 2)
            x, y = x0 + c * (cw + g), y0 + r * (ch + g)
            on = hi == i
            if on:
                self.box(x, y, cw, ch, cols[i], shape="rounded", shadow=self.shadows or False, **self._hero_fill())
            else:
                self.box(x, y, cw, ch, mix(cols[i], max(self.c["bg"], self.c["surface"], key=luminance), 0.9),
                         shape="rounded", shadow=self.shadows or False, line=self.surface_line())
            ink = "FFFFFF" if on else self.c["text"]
            chip = 0.62
            self.box(x + 0.3, y + 0.3, chip, chip, "FFFFFF" if on else cols[i], shape="rounded",
                     **({} if on else self.grad(cols[i])))
            if q.get("icon"):
                self.icon(q["icon"], x + 0.3 + chip * 0.2, y + 0.3 + chip * 0.2, chip * 0.6,
                          cols[i] if on else "FFFFFF")
            else:
                self.text(x + 0.3, y + 0.3, chip, chip, str(i + 1), 19, cols[i] if on else "FFFFFF",
                          font=self.hfont, bold=True, align="c", anchor="m", fit=False)
            self.text(x + 0.3 + chip + 0.25, y + 0.3, cw - chip - 0.85, chip, q.get("title", ""), 19, ink,
                      font=self.hfont, bold=True, anchor="m", minimum=13)
            if q.get("text"):
                self.text(x + 0.3, y + 0.3 + chip + 0.18, cw - 0.6, ch - chip - 0.75, q["text"], 14,
                          "FFFFFF" if on else self.c["muted"], minimum=11)
        ink = self.c["muted"]
        # the axes, with arrow heads
        self.poly(band_pts([(x0 - 0.3, y1 + 0.2), (x0 - 0.3, y0 + 0.12)], 0.035), ink)
        self.poly([(x0 - 0.3, y0 - 0.02), (x0 - 0.4, y0 + 0.18), (x0 - 0.2, y0 + 0.18)], ink)
        self.poly(band_pts([(x0 - 0.3, y1 + 0.2), (x1 - 0.12, y1 + 0.2)], 0.035), ink)
        self.poly([(x1 + 0.02, y1 + 0.2), (x1 - 0.18, y1 + 0.1), (x1 - 0.18, y1 + 0.3)], ink)
        if ax.get("title"):
            self.text(x0, y1 + 0.3, x1 - x0, 0.3, ax["title"], 13, ink, bold=True, align="c",
                      fit=False)
        for key, al in (("low", "l"), ("high", "r")):
            if ax.get(key):
                self.text(x0 if al == "l" else x1 - 2.5, y1 + 0.3, 2.5, 0.3, ax[key], 11, ink, align=al, fit=False)
        if ay.get("title"):
            hh = y1 - y0
            self.text(x0 - 0.45 - hh / 2 - 0.15, (y0 + y1) / 2 - 0.15, hh, 0.3, ay["title"], 13, ink,
                      bold=True, align="c", rotation=-90, fit=False)
        for key, yy in (("high", y0 + 0.9), ("low", y1 - 0.9)):
            if ay.get(key):
                self.text(x0 - 0.45 - 0.75 - 0.15, yy - 0.15, 1.5, 0.3, ay[key], 11, ink, align="c", rotation=-90,
                          fit=False)
        self.chrome()

    def l_roadmap(self, s):
        """A straight track across the slide, one stretch of color per milestone, with a ringed disc at each
        milestone and its card above or below, joined by a short line. Two to six items, each with an optional
        `date`."""
        self.new_slide(s)
        top = self.title(s)
        items = s.get("items", [])[:6]
        n = max(2, len(items))
        cols = self.spectrum(n)
        left, right = self.edge(0.3), W - MX + 0.3
        step = (right - left) / n
        cy = (top + BODY_BOTTOM) / 2 + 0.1
        th, d, gap = 0.16, 0.86, 0.05
        for i in range(n):
            x0 = left + i * step + (gap / 2 if i else 0)
            x1 = left + (i + 1) * step - (gap / 2 if i < n - 1 else 0)
            rad = (th / 2 if i == 0 else 0, th / 2 if i == n - 1 else 0, th / 2 if i == n - 1 else 0,
                   th / 2 if i == 0 else 0)
            self.poly(round_rect_pts(x0, cy - th / 2, x1 - x0, th, rad), cols[i], **self.grad(cols[i], 0))
        lw = min(step * 2 - 0.3, 3.0)
        for i in range(n):
            x = left + (i + 0.5) * step
            c = cols[i]
            it = items[i] if i < len(items) else {}
            # the milestone: a disc ringed in the background color so it sits cleanly on the track
            self.box(x - d / 2, cy - d / 2, d, d, c, shape="circle", shadow=bool(self.shadows),
                     line=self.c["bg"], line_w=3, **self.grad(c))
            if it.get("icon"):
                self.icon(it["icon"], x - 0.2, cy - 0.2, 0.4, "FFFFFF")
            else:
                self.text(x - d / 2, cy - d / 2, d, d, f"{i + 1:02d}", 19, "FFFFFF", font=self.hfont, bold=True,
                          align="c", anchor="m", fit=False)
            lx = min(max(self.edge(0.1), x - lw / 2), W - MX + 0.1 - lw)
            head = it.get("date")
            above = i % 2 == 0
            if above:
                ly = top + 0.05
                lh = cy - d / 2 - 0.32 - ly
                self._lbl(lx, ly, lw, lh, it, i, align="c", number=False, size=16, tsize=12, color=c, valign="b",
                          head=head, to=(x, cy - d / 2 - 0.02))
            else:
                ly = cy + d / 2 + 0.32
                self._lbl(lx, ly, lw, BODY_BOTTOM + 0.1 - ly, it, i, align="c", number=False, size=16, tsize=12,
                          color=c, head=head, to=(x, cy + d / 2 + 0.02))
        self.chrome()

    def l_tree(self, s):
        """One idea that branches into two to five parts, each with up to three smaller points, like an org
        chart or a breakdown. `root` (text or {"title", "icon"}), `items`: {"icon", "title", "text", "items"}."""
        self.new_slide(s)
        top = self.title(s)
        root = s.get("root") or {}
        root = {"title": root} if isinstance(root, str) else root
        kids = s.get("items", [])[:5]
        n = max(1, len(kids))
        cols = self.spectrum(n)
        leaves = max((len(k.get("items", [])[:3]) for k in kids), default=0)
        big = n <= 3
        rh, kh, lh, lg = (0.8, 1.5, 0.5, 0.12) if big else (0.72, 1.3, 0.42, 0.1)
        need = rh + 0.55 + kh + (0.25 + leaves * (lh + lg) if leaves else 0)
        y0 = top + max(0, (BODY_BOTTOM - top - need) / 2)
        gap = 0.3
        cw = min(3.5 if big else 2.8, (W - 2 * MX - gap * (n - 1)) / n)
        xs = [W / 2 - (n * cw + (n - 1) * gap) / 2 + i * (cw + gap) for i in range(n)]
        line = mix(self.c["accent"], self.c["bg"], 0.45)
        rw = min(4.2, max(2.6, text_width(root.get("title", ""), self.hfont, 18, True) + 1.4))
        bus = y0 + rh + 0.28
        ky = y0 + rh + 0.55
        self.box(W / 2 - 0.0125, y0 + rh, 0.025, bus - y0 - rh, line)
        if n > 1:
            self.box(xs[0] + cw / 2, bus - 0.0125, xs[-1] - xs[0], 0.025, line)
        for x in xs:
            self.box(x + cw / 2 - 0.0125, bus, 0.025, ky - bus, line)
        rb = self.box(W / 2 - rw / 2, y0, rw, rh, self.c["accent"], shape="pill", shadow=self.shadows or False,
                      **self._hero_fill())
        if root.get("icon"):
            self.icon(root["icon"], W / 2 - rw / 2 + 0.28, y0 + rh / 2 - 0.18, 0.36, "FFFFFF")
            self.text(W / 2 - rw / 2 + 0.7, y0, rw - 1.0, rh, root.get("title", ""), 18, "FFFFFF",
                      font=self.hfont, bold=True, align="c", anchor="m", minimum=12)
        else:
            self.label_in(rb, rw, rh, root.get("title", ""), 18, "FFFFFF", minimum=12)
        for i, k in enumerate(kids):
            x, c = xs[i], cols[i]
            self.card(x, ky, cw, kh)
            self.box(x, ky, cw, 0.08, c, **self.grad(c, 90))
            chip = 0.58 if big else 0.5
            self.box(x + 0.22, ky + 0.28, chip, chip, c, shape="rounded", **self.grad(c))
            if k.get("icon"):
                self.icon(k["icon"], x + 0.22 + chip * 0.2, ky + 0.28 + chip * 0.2, chip * 0.6, "FFFFFF")
            else:
                self.text(x + 0.22, ky + 0.28, chip, chip, str(i + 1), 19, "FFFFFF", font=self.hfont, bold=True,
                          align="c", anchor="m", fit=False)
            self.text(x + 0.22 + chip + 0.15, ky + 0.25, cw - chip - 0.55, chip + 0.06, k.get("title", ""),
                      18 if big else 15,
                      self.c["text"], font=self.hfont, bold=True, anchor="m", minimum=11, spacing=1.0)
            if k.get("text"):
                self.text(x + 0.22, ky + 0.28 + chip + 0.1, cw - 0.44, kh - chip - 0.45, k["text"], 14 if big else 12,
                          self.c["muted"], minimum=10, spacing=1.0)
            subs = k.get("items", [])[:3]
            if subs:
                sx = x + 0.32
                ly0 = ky + kh + 0.25
                last = ly0 + (len(subs) - 1) * (lh + lg) + lh / 2
                self.box(sx - 0.0125, ky + kh, 0.025, last - ky - kh, line)
                for j, sub in enumerate(subs):
                    yy = ly0 + j * (lh + lg)
                    self.box(sx, yy + lh / 2 - 0.0125, 0.22, 0.025, line)
                    self.box(sx + 0.22, yy, cw - 0.54, lh, mix(c, max(self.c["bg"], self.c["surface"],
                                                                          key=luminance), 0.86), shape="pill")
                    self.text(sx + 0.38, yy, cw - 0.86, lh, item_title(sub), 14 if big else 12, self.c["text"],
                              anchor="m",
                              minimum=9)
        self.chrome()

    def l_pyramid(self, s):
        self.new_slide(s)
        top = self.title(s)
        levels = s.get("levels", [])[:5]
        n = max(1, len(levels))
        ramp = self.ramp(n)
        ph = BODY_BOTTOM - top - 0.1
        pw = min(5.6, ph * 1.25)
        x0 = MX + 0.2
        lh = ph / n
        gap = 0.06
        for i, lv in enumerate(levels):
            y = top + i * lh
            wt, wb = pw * i / n, pw * (i + 1) / n
            col = ramp[n - 1 - i]
            if i == 0:
                self.box(x0 + (pw - wb) / 2, y, wb, lh - gap, col, shape="triangle")
            else:
                self.box(x0 + (pw - wb) / 2, y, wb, lh - gap, col, shape="trapezoid", inset=(wb - wt) / 2)
            ink = ink_on(col, self.c["text"])
            if i == 0 and lv.get("icon"):
                self.icon(lv["icon"], x0 + pw / 2 - 0.2, y + lh * 0.45, 0.4, ink)
            elif i > 0:
                self.text(x0 + (pw - wt) / 2, y, wt, lh - gap, lv.get("label", ""), 15, ink, font=self.hfont,
                          bold=True, align="c", anchor="m", minimum=10)
            tx = x0 + pw + 0.6
            lx = x0 + pw / 2 + wb / 2 + 0.05
            self.box(lx, y + (lh - gap) / 2, tx - lx - 0.15, 0.015, self.c["line"])
            self.text(tx, y + 0.02, W - tx - MX, 0.42, lv.get("title", ""), 18, self.c["text"], font=self.hfont,
                      bold=True, minimum=13)
            self.text(tx, y + 0.44, W - tx - MX, lh - 0.5, lv.get("text", ""), 15, self.c["muted"], minimum=12)
        self.chrome()

    def l_venn(self, s):
        self.new_slide(s)
        top = self.title(s)
        sets = s.get("sets", [])[:3]
        n = max(2, len(sets))
        ramp = self.ramp(n)
        d = min(3.0, (BODY_BOTTOM - top) * 0.62)
        cx, cy = W * 0.33, (top + BODY_BOTTOM) / 2 + 0.05
        off = d * 0.32
        angles = [-90, 30, 150] if n == 3 else [180, 0]
        pts = [(cx + off * math.cos(math.radians(a)), cy + off * math.sin(math.radians(a))) for a in angles]
        for i in range(n):
            px_, py_ = pts[i]
            self.box(px_ - d / 2, py_ - d / 2, d, d, ramp[i], shape="circle", alpha=72)
        for i in range(min(n, len(sets))):
            px_, py_ = pts[i]
            lx, ly = px_ + (px_ - cx) * 0.9, py_ + (py_ - cy) * 0.9
            self.text(lx - 0.9, ly - 0.3, 1.8, 0.6, sets[i].get("title", ""), 16, ink_on(ramp[i], self.c["text"]),
                      font=self.hfont, bold=True, align="c", anchor="m", minimum=11)
        if s.get("center"):
            self.text(cx - 0.7, cy - 0.25, 1.4, 0.5, s["center"], 14, ink_on(ramp[-1], self.c["text"]),
                      font=self.hfont, bold=True, align="c", anchor="m", minimum=10)
        tx = W * 0.6
        rh = (BODY_BOTTOM - top) / max(n, 3)
        for i, st in enumerate(sets):
            y = top + i * rh + 0.1
            self.box(tx, y + 0.1, 0.22, 0.22, ramp[i], shape="circle")
            self.text(tx + 0.4, y, W - tx - MX - 0.4, 0.45, st.get("title", ""), 18, self.c["text"], font=self.hfont,
                      bold=True, minimum=13)
            self.text(tx + 0.4, y + 0.45, W - tx - MX - 0.4, rh - 0.6, st.get("text", ""), 15, self.c["muted"],
                      minimum=12)
        self.chrome()

    def l_chart(self, s):
        self.new_slide(s)
        top = self.title(s)
        ch = s.get("chart", {})
        side = s.get("takeaway") or ch.get("takeaway")
        cw = (W - 2 * MX) * (0.66 if side else 1)
        kind = ch.get("type", "column")
        cats = ch.get("categories", [])
        series = ch.get("series", [])
        hi = ch.get("highlight")
        if kind in ("pie", "doughnut"):
            base = self.ramp(len(cats))[::-1]
            pcs = [self.c["accent"] if hi == i else (base[i] if hi is None else mix(base[i], self.c["bg"], 0.45))
                   for i in range(len(cats))]
        else:
            pcs = []
        sc = [self.c["accent"]] if len(series) == 1 else self.ramp(max(2, len(series)))[::-1]
        extra = {}
        if kind == "line" and series:
            vals = [v for se in series for v in se.get("values", []) if v is not None]
            lo, hi_v = (min(vals), max(vals)) if vals else (0, 0)
            # a line shows change, so start the axis just under the data when it all sits far above zero
            if lo > 0 and lo > 0.5 * hi_v:
                rng = max(hi_v - lo, hi_v * 0.02)
                mag = 10 ** math.floor(math.log10(rng))
                extra["axis_min"] = max(0, math.floor((lo - rng * 0.6) / mag) * mag)
            n = len(cats)
            # thin out the month or year names when they would run into each other
            room = (cw - 0.8) / max(1, n)
            widest = max((text_width(str(x), self.bfont, 13, False) for x in cats), default=0) + 0.2
            if widest > room:
                extra["label_stride"] = math.ceil(widest / room)
            if len(series) == 1 and n > 7:
                # label the ends and the highlight, not every point, so the labels never pile up
                extra["label_points"] = sorted({0, n - 1} | ({hi} if isinstance(hi, int) else set()))
        cfg = dict(**extra, x=MX, y=top, w=cw, h=BODY_BOTTOM - top, kind=kind, categories=cats, series=series,
                   highlight=hi, number_format=ch.get("number_format"), font=self.bfont, text=self.c["text"],
                   muted=self.c["muted"], line=self.c["line"], bg=self.c["bg"], accent=self.c["accent"],
                   dim=mix(self.c["accent"], self.c["bg"], 0.72), series_colors=sc, point_colors=pcs)
        for o in self.outs:
            o.chart(cfg)
        if side:
            x = MX + cw + 0.4
            sw = W - MX - x
            self.box(x, top, sw, BODY_BOTTOM - top, self.c["surface"], shape="rounded", shadow=self.shadows,
                     line=self.surface_line(), radius=0.12)
            self.box(x, top + 0.35, 0.08, 1.1, self.c["accent"])
            self.text(x + 0.4, top + 0.35, sw - 0.7, 1.2, side.get("value", ""), 54, self.c["accent_text"],
                      font=self.hfont, bold=True, minimum=28, anchor="m")
            self.text(x + 0.4, top + 1.8, sw - 0.7, BODY_BOTTOM - top - 2.1, side.get("text", ""), 17, self.c["text"],
                      minimum=12)
        self.chrome()

    def l_table(self, s):
        self.new_slide(s)
        top = self.title(s)
        cols = s.get("columns", [])
        rows = s.get("rows", [])
        nr, nc = len(rows) + 1, max(1, len(cols))
        th = min(BODY_BOTTOM - top, 0.62 * nr)
        hi = s.get("highlight_column")
        fw = s.get("first_column_width")
        total = W - 2 * MX
        widths = [fw] + [(total - fw) / max(1, nc - 1)] * (nc - 1) if fw else [total / nc] * nc
        cells = []
        flat = contrast(self.c["surface"], self.c["bg"]) < 1.08
        for i in range(nr):
            row = []
            for j in range(nc):
                val = cols[j] if i == 0 else (rows[i - 1][j] if j < len(rows[i - 1]) else "")
                head = i == 0
                if head:
                    fill = self.c["accent"] if (hi is None or hi == j) else self.c["dark_bg"]
                elif hi == j:
                    fill = mix(self.c["accent"], self.c["bg"], 0.88)
                elif flat:
                    fill = mix(self.c["line"], self.c["bg"], 0.55) if i % 2 == 1 else self.c["bg"]
                else:
                    fill = self.c["surface"] if i % 2 == 1 else self.c["bg"]
                row.append(dict(runs=runs_of(val), fill=fill, font=self.hfont if head else self.bfont,
                                bold=head or j == 0, align="l" if j == 0 else "c",
                                color=ink_on(fill, self.c["text"]) if head else self.c["text"],
                                accent=self.c["accent_text"]))
            cells.append(row)
        t = dict(x=MX, y=top, w=total, h=th, cells=cells, col_widths=widths, size=15 if nr <= 6 else 13)
        for o in self.outs:
            o.table(t)
        self.chrome()

    def l_columns(self, s):
        """Side by side plans or options; one can be highlighted."""
        self.new_slide(s)
        top = self.title(s)
        cols = s.get("columns", [])[:4]
        n = max(1, len(cols))
        gap = 0.3
        cw = (W - 2 * MX - gap * (n - 1)) / n
        hi = s.get("highlight")
        ramp = self.ramp(n)
        r = min(self.radius(cw, 3), 0.2)
        for i, col in enumerate(cols):
            x = MX + i * (cw + gap)
            on = hi == i
            y0 = top - (0.15 if on else 0)
            hdr = self.c["accent"] if on else ramp[i]
            self.box(x, y0, cw, BODY_BOTTOM - y0, self.c["surface"], shape="rounded", radius=r,
                     shadow=self.shadows or on, line=None if on else self.surface_line())
            hh = 1.45
            self.box(x, y0, cw, hh, hdr, shape="rounded", radius=r)
            self.box(x, y0 + hh / 2, cw, hh / 2, hdr)
            ink = ink_on(hdr, self.c["text"])
            self.text(x + 0.3, y0 + 0.18, cw - 0.6, 0.4, col.get("title", ""), 16, ink, font=self.hfont, bold=True,
                      minimum=12)
            self.text(x + 0.3, y0 + 0.6, cw - 0.6, 0.75, col.get("value", ""), 32, ink, font=self.hfont, bold=True,
                      minimum=18)
            yy = y0 + hh + 0.3
            feats = col.get("features", [])
            fh = min(0.5, (BODY_BOTTOM - yy - (0.8 if col.get("note") else 0.2)) / max(1, len(feats)))
            for k, ft in enumerate(feats):
                self.icon("circle-check", x + 0.3, yy + k * fh + 0.04, 0.26, self.c["accent"])
                self.text(x + 0.7, yy + k * fh, cw - 1.0, fh, ft, 15, self.c["text"], minimum=12)
            if col.get("note"):
                self.text(x + 0.3, BODY_BOTTOM - 0.7, cw - 0.6, 0.5, col["note"], 13, self.c["accent_text"], bold=True,
                          minimum=11)
        self.chrome()

    def l_matrix(self, s):
        """Feature grid: rows of features, columns of options, filled dots for yes and rings for no."""
        self.new_slide(s)
        top = self.title(s)
        cols = s.get("columns", [])
        rows = s.get("rows", [])
        n = max(1, len(cols))
        lw = 3.6
        cw = (W - 2 * MX - lw) / n
        hi = s.get("highlight")
        hh = 1.0
        rh = min(0.55, (BODY_BOTTOM - top - hh - 0.15) / max(1, len(rows)))
        ramp = self.ramp(n)
        if hi is not None:
            self.box(MX + lw + hi * cw + 0.1, top, cw - 0.2, hh + 0.15 + rh * len(rows),
                     mix(self.c["accent"], self.c["bg"], 0.9), shape="rounded", radius=0.15)
        for j, c in enumerate(cols):
            x = MX + lw + j * cw
            if hi is None:
                fill = ramp[j]
            else:  # keep the accent for the highlighted column only
                fill = self.c["accent"] if hi == j else mix(self.c["dark_bg"], self.c["bg"], 0.25 * (j % 2))
            hdr = self.box(x + 0.15, top, cw - 0.3, 0.7, fill, shape="pill")
            self.label_in(hdr, cw - 0.3, 0.7, c, 15, ink_on(fill, self.c["text"]))
        stripe = self.c["surface"] if contrast(self.c["surface"], self.c["bg"]) >= 1.08 else mix(self.c["line"], self.c["bg"], 0.5)
        for i, r in enumerate(rows):
            y = top + hh + 0.15 + i * rh
            if i % 2 == 0:
                self.box(MX, y, lw - 0.1, rh, stripe, shape="rounded", radius=0.08)
            self.text(MX + 0.2, y, lw - 0.4, rh, r.get("label", ""), 15, self.c["text"], bold=True, anchor="m",
                      minimum=11)
            for j, v in enumerate(r.get("values", [])):
                cx = MX + lw + j * cw + cw / 2
                dd = 0.24
                if v in (True, 1, "yes", "y"):
                    self.box(cx - dd / 2, y + (rh - dd) / 2, dd, dd, self.c["accent"], shape="circle")
                elif v in (False, 0, "no", "n", None, ""):
                    self.box(cx - dd / 2, y + (rh - dd) / 2, dd, dd, None, shape="circle",
                             line=mix(self.c["muted"], self.c["bg"], 0.35), line_w=1.5)
                else:
                    self.text(cx - cw / 2, y, cw, rh, str(v), 14, self.c["text"], align="c", anchor="m", minimum=10)
        self.chrome()

    def l_image_text(self, s):
        self.new_slide(s)
        side = s.get("side", "right")
        shape = s.get("image_shape", "full")
        icon = s.get("icon", "image")
        if shape == "full":
            ix = W / 2 + 0.4 if side == "right" else 0
            self.picture(s.get("image"), ix, 0, W / 2 - 0.4, H, placeholder_icon=icon)
            tx = MX if side == "right" else W / 2 + MX
        else:
            ix = W - MX - 5.0 if side == "right" else MX
            ih = 5.0 if shape == "circle" else 5.4
            self.picture(s.get("image"), ix, 1.2 if shape == "circle" else 1.0, 5.0, ih, shape=shape,
                         placeholder_icon=icon)
            tx = MX if side == "right" else MX + 5.6
        tw = W / 2 - MX - 0.4
        top = self.title(s, width=tw, x=tx)
        body = s.get("bullets") or s.get("text", "")
        self.text(tx, top, tw, BODY_BOTTOM - top, body, 20, self.c["text"] if s.get("bullets") else self.c["muted"],
                  bullets=bool(s.get("bullets")), minimum=14, gap=0.5)
        self.chrome()

    def l_team(self, s):
        self.new_slide(s)
        top = self.title(s)
        people = s.get("people", [])[:5]
        n = max(1, len(people))
        gap = 0.4
        cw = (W - 2 * MX - gap * (n - 1)) / n
        d = min(2.1, cw * 0.72)
        ramp = self.ramp(n)
        for i, p in enumerate(people):
            x = MX + i * (cw + gap)
            cx = x + cw / 2
            y = top + 0.2
            self.box(cx - d / 2 - 0.08, y - 0.08, d + 0.16, d + 0.16, None, shape="circle",
                     line=self.c["accent"] if i == s.get("highlight") else self.c["line"], line_w=2)
            if p.get("photo") and self.resolve(p["photo"]):
                self.picture(p["photo"], cx - d / 2, y, d, d, shape="circle")
            else:
                circ = self.box(cx - d / 2, y, d, d, ramp[i], shape="circle")
                initials = "".join(w[0] for w in p.get("name", "?").split()[:2]).upper()
                self.label_in(circ, d, d, initials, 40, ink_on(ramp[i], self.c["text"]))
            yy = y + d + 0.35
            self.text(x, yy, cw, 0.45, p.get("name", ""), 19, self.c["text"], font=self.hfont, bold=True, align="c",
                      minimum=13)
            self.text(x, yy + 0.45, cw, 0.4, p.get("role", ""), 14, self.c["accent_text"], bold=True, align="c",
                      minimum=11)
            self.text(x + 0.1, yy + 0.9, cw - 0.2, BODY_BOTTOM - yy - 0.9, p.get("text", ""), 15, self.c["muted"],
                      align="c", minimum=12)
        self.chrome()

    def l_quote(self, s):
        dark = s.get("dark", True)
        self.new_slide(s, dark)
        acc = self.c["accent_on_dark"] if dark else self.c["accent_text"]
        if s.get("image"):
            self.picture(s["image"], W - MX - 3.2, 1.6, 3.2, 3.2, shape="circle")
            qw = W - 2 * MX - 4.0
        else:
            qw = W - 2 * MX - 1.0
        self.text(MX, 0.6, 2, 1.8, "\u201C", 160, acc, font=self.hfont, bold=True, fit=False)
        self.text(MX + 0.1, 2.2, qw, 3.0, s.get("quote", ""), 34, self.c["dark_text"] if dark else self.c["text"],
                  font=self.hfont, accent=acc, minimum=20, spacing=1.1, anchor="m")
        self.box(MX + 0.1, 5.5, 0.7, 0.05, self.c["accent"])
        self.text(MX + 0.1, 5.7, qw, 0.4, s.get("author", ""), 18, self.c["dark_text"] if dark else self.c["text"],
                  bold=True, fit=False)
        self.text(MX + 0.1, 6.1, qw, 0.4, s.get("role", ""), 14, self.c["dark_muted"] if dark else self.c["muted"],
                  fit=False)
        self.chrome(dark)


# ---------------------------------------------------------------- export helpers

def pip_hint(pkgs="python-pptx Pillow"):
    return (f"Install with:  python3 -m pip install {pkgs}\n"
            "If pip says the environment is \"externally managed\" (common with Homebrew Python on a Mac),\n"
            "use a private environment instead, then run the script with that Python:\n"
            f"    python3 -m venv ~/.gilded-env && ~/.gilded-env/bin/pip install {pkgs}\n"
            f"    ~/.gilded-env/bin/python {os.path.abspath(__file__)} doctor")

def find_chrome():
    for p in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
              "/Applications/Chromium.app/Contents/MacOS/Chromium",
              "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"):
        if os.path.exists(p):
            return p
    for name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "msedge", "chrome"):
        p = shutil.which(name)
        if p:
            return p
    return None


def find_soffice():
    for name in ("soffice", "libreoffice"):
        p = shutil.which(name)
        if p:
            return p
    mac = "/Applications/LibreOffice.app/Contents/MacOS/soffice"
    return mac if os.path.exists(mac) else None


def chrome_run(args):
    chrome = find_chrome()
    if not chrome:
        return False
    prof = tempfile.mkdtemp(prefix="gilded-chrome-")
    r = subprocess.run([chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={prof}"] + args,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=180)
    return r.returncode == 0


def pdf_export(html_path, pptx_path, pdf_path):
    """PDF from the HTML deck with Chrome, or from the PowerPoint file with LibreOffice."""
    url = "file://" + os.path.abspath(html_path) + "?print"
    if html_path and chrome_run(["--no-pdf-header-footer", "--virtual-time-budget=4000",
                                 f"--print-to-pdf={os.path.abspath(pdf_path)}", url]) and os.path.exists(pdf_path):
        return "Chrome"
    sof = find_soffice()
    if pptx_path and sof:
        outdir = tempfile.mkdtemp(prefix="gilded-pdf-")
        prof = tempfile.mkdtemp(prefix="lo-profile-")
        subprocess.run([sof, f"-env:UserInstallation=file://{prof}", "--headless", "--convert-to", "pdf",
                        "--outdir", outdir, pptx_path], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                       timeout=300)
        made = os.path.join(outdir, os.path.splitext(os.path.basename(pptx_path))[0] + ".pdf")
        if os.path.exists(made):
            shutil.move(made, pdf_path)
            return "LibreOffice"
    return None


def sheet_export(html_path, png_path, n):
    """A contact sheet of every slide, rendered at twice the size so small text and edges can be judged."""
    rows = (n + 2) // 3
    height = 16 + rows * (225 + 16)
    url = "file://" + os.path.abspath(html_path) + "?sheet"
    return chrome_run([f"--screenshot={os.path.abspath(png_path)}", f"--window-size=1264,{height}",
                       "--force-device-scale-factor=2", "--virtual-time-budget=4000", url]) and os.path.exists(png_path)


def shots_export(html_path, folder, n):
    """Every slide as its own 2560 by 1440 image, for checking that text, icons and edges are sharp."""
    os.makedirs(folder, exist_ok=True)
    made = []
    for k in range(1, n + 1):
        out = os.path.join(os.path.abspath(folder), f"slide-{k:02d}.png")
        url = "file://" + os.path.abspath(html_path) + f"?one={k}"
        if chrome_run([f"--screenshot={out}", "--window-size=1280,720", "--force-device-scale-factor=2",
                       "--virtual-time-budget=3000", url]) and os.path.exists(out):
            made.append(out)
    return made


# ---------------------------------------------------------------- commands

def cmd_build(a):
    with open(a.spec) as f:
        spec = json.load(f)
    base = os.path.dirname(os.path.abspath(a.spec))
    if a.no_notes:
        for sl in spec.get("slides", []):
            sl.pop("notes", None)
    theme = load_theme(a.theme or spec.get("theme", "cobalt"), spec.get("brand"), base)
    theme["style"].update(spec.get("style") or {})  # a plan may change how its theme looks, like the chrome
    formats = [x.strip().lower() for x in a.formats.split(",") if x.strip()]
    stem = a.out or os.path.splitext(a.spec)[0]
    if os.path.isdir(stem) or stem.endswith(("/", os.sep)):
        stem = os.path.join(stem, os.path.splitext(os.path.basename(a.spec))[0])
    if os.path.dirname(stem):
        os.makedirs(os.path.dirname(stem), exist_ok=True)
    want_pptx = "pptx" in formats or ("pdf" in formats and not find_chrome())
    want_html = True  # the preview is rebuilt on every export so it always matches the files
    outs = []
    skipped = None
    html_out = pptx_out = None
    if want_pptx:
        try:
            from out_pptx import PptxOut
        except ImportError:
            skipped = "Skipped the .pptx: PowerPoint output needs python-pptx.\n" + pip_hint()
            want_pptx = False
            if "pdf" in formats:
                want_html = True
            formats = [x for x in formats if x != "pptx"]
            if not formats and not a.sheet:
                sys.exit(skipped)
    if want_html:
        html_out = HtmlOut(W, H, title=spec.get("title") or strip_marks(spec["slides"][0].get("title", "Deck")))
        outs.append(html_out)
    if want_pptx:
        pptx_out = PptxOut(W, H)
        outs.append(pptx_out)
    deck = Deck(theme, spec, outs, base)
    deck.build()
    made = []
    scratch = tempfile.mkdtemp(prefix="gilded-")
    html_path = stem + ".html"
    pptx_path = (stem + ".pptx" if "pptx" in formats else os.path.join(scratch, "deck.pptx")) if pptx_out else None
    html_out.save(html_path)
    made.append(html_path + ("" if "html" in formats else "  (the preview, kept up to date)"))
    if pptx_out:
        pptx_out.save(pptx_path)
        if "pptx" in formats:
            made.append(pptx_path)
    if "pdf" in formats:
        how = pdf_export(html_path, pptx_path, stem + ".pdf")
        if how:
            made.append(stem + ".pdf")
        else:
            print("Could not make a PDF here: no Chrome, Edge or LibreOffice found. Open the HTML file in a browser "
                  "and print it to PDF, or export the .pptx to PDF from PowerPoint, Keynote or Google Slides.")
    if getattr(a, "shots", False):
        got = shots_export(html_path, stem + "-shots", len(spec["slides"]))
        if got:
            made.append(f"{stem}-shots/  ({len(got)} slides at 2560 by 1440, to check sharpness up close)")
        else:
            print("No headless Chrome for slide images; open the HTML file and zoom in instead.")
    if a.sheet:
        png = stem + "-sheet.png"
        if sheet_export(html_path, png, len(spec["slides"])):
            made.append(png)
        else:
            print("No headless Chrome for a contact sheet; open the HTML file and press G for the grid instead.")
    shutil.rmtree(scratch, ignore_errors=True)
    print(f"Built {len(spec['slides'])} slides in the {theme['name']} theme:")
    for m in made:
        print("  " + m)
    print("Proof of fonts, colors, sharpness and layouts:")
    used = ", ".join(f for f in sorted(deck.fonts_used, key=lambda f: -deck.fonts_used[f]))
    print(f"  Fonts: {used} only, no spaced out capitals, nothing in a typewriter or terminal style font.")
    for note in theme.get("font_notes", []):
        print(f"    {note}")
    tf = {}
    for page, what in deck.type_fixes:
        tf.setdefault(what, set()).add(page)
    for what, pages in tf.items():
        print(f"    {what} on slide{'s' if len(pages) > 1 else ''} {', '.join(map(str, sorted(pages)))}")
    if deck.small_text:
        pages = sorted({p for p, _, _ in deck.small_text})
        smallest = min(sz for _, sz, _ in deck.small_text)
        print(f"    text as small as {smallest} pt on slide{'s' if len(pages) > 1 else ''} "
              f"{', '.join(map(str, pages))}: cut words so it can be bigger")
    sn = {}
    for page, what in deck.shape_notes:
        sn.setdefault(what, set()).add(page)
    print("  Shapes: " + ("every shape stands out from what is behind it, and no fill is muddy." if not sn else
                          "check these:"))
    for what, pages in sn.items():
        print(f"    {what}, slide{'s' if len(pages) > 1 else ''} {', '.join(map(str, sorted(pages)))}")
    n_icons = sum(1 for r in deck.rasters if r[1] == "icon")
    if n_icons:
        crowd = {}
        for page, name in deck.icon_crowded:
            crowd.setdefault(name, set()).add(page)
        print(f"  Icons: {n_icons} drawn" + (", each with room on every side of the shape it sits on." if not crowd
                                             else "; these touch the edge of their shape, so give them room:"))
        for name, pages in crowd.items():
            print(f"    {name} on slide{'s' if len(pages) > 1 else ''} {', '.join(map(str, sorted(pages)))}")
    soft = [r for r in deck.rasters if r[3] < 150]
    pics = [r for r in deck.rasters if r[1] != "icon"]
    icons = [r for r in deck.rasters if r[1] == "icon"]
    line = "  Sharpness: text, shapes, charts and icons are drawn as vectors in the HTML and PDF"
    if icons:
        line += f"; icons in the .pptx have at least {min(r[3] for r in icons):.0f} pixels per inch"
    if pics:
        line += f"; {len(pics)} picture{'s' if len(pics) > 1 else ''}, the softest at {min(r[3] for r in pics):.0f}"
    print(line + ("." if not soft else ". Check these:"))
    seen = set()
    for page, kind, name, ppi in sorted(soft, key=lambda r: r[3]):
        if (kind, name) in seen:
            continue
        seen.add((kind, name))
        how = "blurry" if ppi < 100 else "soft on a projector or sharp screen"
        print(f"    {kind} {name} on slide {page} has {ppi:.0f} pixels per inch where it's shown, so it looks {how}: "
              f"use one about {150 / max(ppi, 1):.1f} times bigger, or show it smaller")
    print(f"  Layouts: {deck.diagram_count} of {deck.content_count} content slides draw a diagram"
          + (" (the standard is at least half)." if deck.diagram_count * 2 < deck.content_count else "."))
    groups = {}
    for page, what, old, bg, new in deck.contrast_fixes:
        groups.setdefault((what, old, bg, new), []).append(page)
    print(f"  Colors: checked {deck.contrast_checked} pieces of text and icons against what sits behind them"
          + (f"; adjusted {len(deck.contrast_fixes)} so they read clearly:" if groups else ", all read clearly."))
    for k, ((what, old, bg, new), pages) in enumerate(sorted(groups.items(), key=lambda g: g[1][0])):
        if k == 8:
            print(f"    and {len(groups) - 8} more kinds")
            break
        where = ", ".join(str(p) for p in sorted(set(pages)))
        print(f"    {what} #{old} on #{bg} ({contrast(old, bg):.1f}:1) is now #{new} ({contrast(new, bg):.1f}:1), "
              f"slide{'s' if len(set(pages)) > 1 else ''} {where}")
    for w in deck.warnings:
        print("WARNING:", w)
    if skipped:
        print(skipped)
        sys.exit(1)


def cmd_doctor(a):
    """Say what is installed, what is missing and what each piece is for."""
    ok = "  OK      "
    miss = "  MISSING "
    print("Gilded setup check\n")
    missing_pkgs = []
    v = sys.version_info
    print((ok if v >= (3, 9) else miss) + f"Python {v.major}.{v.minor}" +
          ("" if v >= (3, 9) else "  (needs 3.9 or newer: python.org)"))
    print(ok + "HTML preview and HTML export (needs nothing else)")
    try:
        import pptx
        print(ok + f"python-pptx {pptx.__version__}: PowerPoint export and reading old decks")
    except ImportError:
        print(miss + "python-pptx: needed for PowerPoint export and for polishing old decks.")
        missing_pkgs.append("python-pptx")
    if Image is not None:
        import PIL
        print(ok + f"Pillow {PIL.__version__}: icon colors, photo cropping, exact text fitting, logo colors")
    else:
        print(miss + "Pillow: recommended. Without it icons in PowerPoint rely on the app to recolor them,")
        print("          text fitting uses estimates, and the brand command can't read logos.")
        missing_pkgs.append("Pillow")
    chrome, sof = find_chrome(), find_soffice()
    if chrome:
        print(ok + "Chrome or Edge: PDF export and the contact sheet")
    elif sof:
        print(ok + "LibreOffice: PDF export (from the PowerPoint file)")
        print("  NOTE    No Chrome or Edge, so no contact sheet image. The HTML preview still works.")
    else:
        print(miss + "Chrome, Edge or LibreOffice: needed only for PDF export and the contact sheet.")
        print("          Everything else works. To get a PDF, open the HTML in a browser and print to PDF,")
        print("          or export the .pptx from PowerPoint, Keynote or Google Slides.")
    found = [f for f in ("Arial", "Georgia", "Verdana", "Trebuchet MS") if _pil_font(f, False) is not None]
    if Image is not None and len(found) < 4:
        print("  NOTE    Some theme fonts aren't installed here, so text fitting uses close estimates.")
        print("          The deck still uses fonts every viewer's computer has.")
    try:
        test = os.path.join(CACHE, "write-test")
        with open(test, "w") as f:
            f.write("ok")
        os.remove(test)
        print(ok + f"Cache folder is writable: {CACHE}")
    except OSError:
        print(miss + f"Can't write to {CACHE}. Set the TMPDIR environment variable to a writable folder.")
    if missing_pkgs:
        print("\n" + pip_hint(" ".join(missing_pkgs)))
    else:
        print(f"\nRun every Gilded command with this Python and path:\n    {sys.executable} {os.path.abspath(__file__)}")
    print("\nNothing was installed or changed. Ask before installing anything.")


def cmd_themes(a):
    for n in theme_names():
        with open(os.path.join(SKILL, "themes", n + ".json")) as f:
            t = json.load(f)
        c = t["colors"]
        print(f"{n:8s} {t['fonts']['heading']} / {t['fonts']['body']}  accent #{c['accent']}  bg #{c['bg']}")
        print(f"         {t.get('good_for', '')}")


def cmd_brand(a):
    """Suggest an accent color (and two more) from a logo image."""
    if Image is None:
        sys.exit("The brand command needs Pillow.\n" + pip_hint("Pillow"))
    im = Image.open(a.logo).convert("RGBA")
    im.thumbnail((200, 200))
    import colorsys
    counts = {}
    for r, g, b, al in im.getdata():
        if al < 128:
            continue
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        if s < 0.25 or l < 0.12 or l > 0.92:
            continue  # skip grays, black and white
        key = (r // 24, g // 24, b // 24)
        counts[key] = counts.get(key, 0) + 1
    if not counts:
        print("The logo looks black, white or gray. Use a theme as is, or give the brand color as a hex code.")
        return
    top = sorted(counts.items(), key=lambda kv: -kv[1])
    picks = []
    for (r, g, b), _ in top:
        hexc = "%02X%02X%02X" % (r * 24 + 12, g * 24 + 12, b * 24 + 12)
        if all(contrast(hexc, p) > 1.6 for p in picks):
            picks.append(hexc)
        if len(picks) == 3:
            break
    print("Suggested accent: #" + picks[0])
    if len(picks) > 1:
        print("Other brand colors: " + ", ".join("#" + p for p in picks[1:]))
    print('Add to the deck spec: "brand": {"logo": "%s", "colors": {"accent": "%s"}}' % (a.logo, picks[0]))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build", help="build the deck")
    b.add_argument("spec", help="deck spec JSON file")
    b.add_argument("-f", "--formats", default="html", help="comma list of html, pptx, pdf (default html)")
    b.add_argument("-o", "--out", help="output path without extension, or a folder")
    b.add_argument("--theme", help="theme name or path, overrides the spec")
    b.add_argument("--sheet", action="store_true", help="also save a contact sheet PNG of every slide")
    b.add_argument("--shots", action="store_true", help="also save each slide as a 2560 by 1440 PNG, to check sharpness")
    b.add_argument("--no-notes", action="store_true", help="leave speaker notes out (some Keynote versions refuse decks with notes)")
    b.set_defaults(fn=cmd_build)
    d = sub.add_parser("doctor", help="check what is installed and what is missing")
    d.set_defaults(fn=cmd_doctor)
    t = sub.add_parser("themes", help="list the themes")
    t.set_defaults(fn=cmd_themes)
    br = sub.add_parser("brand", help="suggest brand colors from a logo")
    br.add_argument("logo")
    br.set_defaults(fn=cmd_brand)
    a = ap.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
