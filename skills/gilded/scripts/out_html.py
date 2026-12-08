"""HTML output for gilded: one self contained file that works as a slide viewer,
prints to PDF one slide per page, and matches the PowerPoint export shape for shape.

Viewer keys: arrows or space to move, G for the grid, N for speaker notes, F for full screen.
Add ?print to the address to get every slide stacked for printing, or ?sheet for a contact sheet.
"""
import base64
import html
import math
import mimetypes
import os
import re

PX = 96  # pixels per inch
FALLBACK = {"Georgia": "Georgia, 'Times New Roman', serif", "Arial": "Arial, Helvetica, sans-serif",
            "Verdana": "Verdana, Geneva, sans-serif", "Trebuchet MS": "'Trebuchet MS', Helvetica, sans-serif",
            "Tahoma": "Tahoma, Verdana, sans-serif",
            "Arial Black": "'Arial Black', 'Arial Bold', Arial, sans-serif"}


def px(v):
    return f"{v * PX:.1f}px"


def pt(v):
    return f"{v * 96 / 72:.2f}px"


def css_color(h, alpha=None):
    if alpha is None:
        return f"#{h}"
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return f"rgba({r},{g},{b},{alpha / 100:.2f})"


def stack(font):
    return FALLBACK.get(font, f"'{font}', Arial, sans-serif")


def esc(s):
    return html.escape(str(s))


def fmt_number(v, f=None):
    """Format a number with a small subset of Excel number formats, like the chart labels in PowerPoint."""
    if v is None:
        return ""
    if not f or f == "General":
        return f"{v:,.0f}" if float(v).is_integer() and abs(v) >= 10000 else (
            str(int(v)) if float(v).is_integer() else f"{v:g}")
    parts = re.findall(r'"[^"]*"|\\.|[#0,.]+|.', f)
    num_done = False
    out = []
    percent = "%" in re.sub(r'"[^"]*"', "", f)
    val = v * 100 if percent else v
    for p in parts:
        if p.startswith('"'):
            out.append(p[1:-1])
        elif p.startswith("\\"):
            out.append(p[1:])
        elif re.fullmatch(r"[#0,.]+", p) and not num_done:
            dec = len(p.split(".")[1]) if "." in p else 0
            out.append(f"{val:,.{dec}f}" if "," in p else f"{val:.{dec}f}")
            num_done = True
        else:
            out.append(p)
    return "".join(out)


def nice_max(v):
    """Round an axis maximum up so four gridlines land on round numbers."""
    if v <= 0:
        return 1
    step = v / 4
    mag = 10 ** math.floor(math.log10(step))
    for m in (1, 2, 2.5, 5, 10):
        if step <= m * mag:
            return 4 * m * mag
    return v


class HtmlOut:
    def __init__(self, width, height, title="Deck"):
        self.W, self.H = width, height
        self.title = title
        self.slides = []
        self.cur = None
        self._uri_cache = {}
        self.icon_css = {}

    def data_uri(self, path):
        if path not in self._uri_cache:
            mime = mimetypes.guess_type(path)[0] or "image/png"
            with open(path, "rb") as f:
                self._uri_cache[path] = f"data:{mime};base64," + base64.b64encode(f.read()).decode()
        return self._uri_cache[path]

    def begin_slide(self, bg, dots=None, notes=None, dot_color=None):
        self.cur = {"bg": bg, "dots": dot_color if dots else None, "notes": notes or "", "els": []}
        self.slides.append(self.cur)

    def _add(self, s):
        self.cur["els"].append(s)

    # ---- shapes

    def box(self, b):
        self._box(b)
        return (b["x"] + b["w"] * 0.07, b["y"], b["w"] * 0.86, b["h"])

    def _box(self, b):
        x, y, w, h = b["x"], b["y"], b["w"], b["h"]
        shape = b["shape"]
        ss = min(w, h)
        base = f"left:{px(x)};top:{px(y)};width:{px(w)};height:{px(h)};"
        if b.get("rotation"):
            base += f"transform:rotate({b['rotation']}deg);"
        fill = "transparent"
        if b.get("gradient"):
            fill = (f"linear-gradient({b.get('grad_angle', 180)}deg,{css_color(b['gradient'][0])},"
                    f"{css_color(b['gradient'][1])})")
        elif b.get("fill"):
            fill = css_color(b["fill"], b.get("alpha"))
        lift = b.get("shadow") == "lift"
        shadow = ("filter:drop-shadow(0 14px 18px rgba(17,19,23,.16));" if lift else
                  "filter:drop-shadow(0 6px 12px rgba(26,31,54,.10));") if b.get("shadow") else ""
        line = f"box-shadow:inset 0 0 0 {pt(b.get('line_w', 1))} {css_color(b['line'])};" if b.get("line") else ""
        if shape == "poly":
            self._poly(b, base, shadow)
            return
        if shape == "arc":
            a0, a1, t = b["arc"]
            th = t * ss
            r = ss / 2 - th / 2
            cx, cy = w / 2, h / 2
            p0 = (cx + r * math.cos(math.radians(a0)), cy + r * math.sin(math.radians(a0)))
            p1 = (cx + r * math.cos(math.radians(a1)), cy + r * math.sin(math.radians(a1)))
            sweep = (a1 - a0) % 360
            large = 1 if sweep > 180 else 0
            d = (f"M {p0[0] * PX:.2f} {p0[1] * PX:.2f} A {r * PX:.2f} {r * PX:.2f} 0 {large} 1 "
                 f"{p1[0] * PX:.2f} {p1[1] * PX:.2f}")
            self._add(f'<svg class="e" style="{base}{shadow}" viewBox="0 0 {w * PX:.1f} {h * PX:.1f}">'
                      f'<path d="{d}" fill="none" stroke="{css_color(b["fill"], b.get("alpha"))}" '
                      f'stroke-width="{th * PX:.2f}"/></svg>')
            return
        if shape == "donut":
            th = b.get("thick", 0.1) * ss
            self._add(f'<div class="e" style="{base}border-radius:50%;'
                      f'box-shadow:inset 0 0 0 {px(th)} {css_color(b["fill"], b.get("alpha"))};{shadow}"></div>')
            return
        radius = ""
        clip = ""
        if shape == "rounded":
            radius = f"border-radius:{px(min(b.get('radius', 0), ss / 2))};"
        elif shape == "circle":
            radius = "border-radius:50%;"
        elif shape == "hexagon":
            dx = 0.2887 * ss / w * 100
            clip = f"clip-path:polygon({dx:.2f}% 0,{100 - dx:.2f}% 0,100% 50%,{100 - dx:.2f}% 100%,{dx:.2f}% 100%,0 50%);"
        elif shape == "triangle":
            clip = "clip-path:polygon(50% 0,100% 100%,0 100%);"
        elif shape == "trapezoid":
            dx = b.get("inset", 0) / w * 100
            clip = f"clip-path:polygon({dx:.2f}% 0,{100 - dx:.2f}% 0,100% 100%,0 100%);"
        elif shape == "arrow":
            dx = 0.5 * ss / w * 100
            clip = f"clip-path:polygon(0 0,{100 - dx:.2f}% 0,100% 50%,{100 - dx:.2f}% 100%,0 100%);"
        elif shape == "diamond":
            clip = "clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);"
        elif shape == "chevron":
            dx = 0.5 * ss / w * 100
            clip = f"clip-path:polygon(0 0,{100 - dx:.2f}% 0,100% 50%,{100 - dx:.2f}% 100%,0 100%,{dx:.2f}% 50%);"
        if clip:
            inner = f'<div style="position:absolute;inset:0;background:{fill};{clip}"></div>'
            self._add(f'<div class="e" style="{base}{shadow}">{inner}</div>')
        else:
            sh = ("box-shadow:0 2px 4px rgba(17,19,23,.06),0 18px 40px rgba(17,19,23,.15);" if lift else
                  "box-shadow:0 6px 18px rgba(26,31,54,.10);") if b.get("shadow") else ""
            if line and sh:
                sh = sh[:-1] + "," + line[len("box-shadow:"):]
                line = ""
            self._add(f'<div class="e" style="{base}background:{fill};{radius}{sh}{line}"></div>')

    def _poly(self, b, base, shadow):
        x, y = b["x"], b["y"]
        pts = b["pts"]
        d = "M " + " L ".join(f"{(px_ - x) * PX:.2f} {(py_ - y) * PX:.2f}" for px_, py_ in pts)
        if b.get("closed", True):
            d += " Z"
        defs = ""
        if b.get("gradient"):
            self.gid = getattr(self, "gid", 0) + 1
            gid = f"g{self.gid}"
            a = math.radians(b.get("grad_angle", 180))
            sx, sy = math.sin(a) / 2, -math.cos(a) / 2
            defs = (f'<defs><linearGradient id="{gid}" x1="{0.5 - sx:.3f}" y1="{0.5 - sy:.3f}" x2="{0.5 + sx:.3f}" '
                    f'y2="{0.5 + sy:.3f}"><stop offset="0" stop-color="{css_color(b["gradient"][0])}"/>'
                    f'<stop offset="1" stop-color="{css_color(b["gradient"][1])}"/></linearGradient></defs>')
            fill = f"url(#{gid})"
        elif b.get("fill"):
            fill = css_color(b["fill"], b.get("alpha"))
        else:
            fill = "none"
        stroke = ""
        if b.get("line"):
            stroke = (f' stroke="{css_color(b["line"], b.get("alpha") if fill == "none" else None)}" '
                      f'stroke-width="{b.get("line_w", 1) / 72 * PX:.2f}" stroke-linecap="round" stroke-linejoin="round"')
        self._add(f'<svg class="e" style="{base}overflow:visible;{shadow}" viewBox="0 0 {b["w"] * PX:.2f} '
                  f'{b["h"] * PX:.2f}">{defs}<path d="{d}" fill="{fill}"{stroke}/></svg>')

    def text(self, t, into=None):
        x, y, w, h = t["x"], t["y"], t["w"], t["h"]
        if into is not None:
            x, y, w, h = into
        jc = {"t": "flex-start", "m": "center", "b": "flex-end"}[t["anchor"]]
        al = {"l": "left", "c": "center", "r": "right"}[t["align"]]
        style = (f"left:{px(x)};top:{px(y)};width:{px(w)};height:{px(h)};justify-content:{jc};text-align:{al};"
                 f"font-family:{stack(t['font'])};font-size:{pt(t['size'])};color:#{t['color']};"
                 f"line-height:{1.2 * t['spacing']:.3f};font-weight:{'700' if t['bold'] else '400'};"
                 f"{'font-style:italic;' if t['italic'] else ''}"
                 f"{'letter-spacing:' + pt(t['letter']) + ';' if t.get('letter') else ''}"
                 f"{'transform:rotate(' + str(t['rotation']) + 'deg);' if t.get('rotation') else ''}")
        ps = []
        for i, runs in enumerate(t["paras"]):
            inner = "".join(f'<span style="color:#{t["accent"]}">{esc(s)}</span>' if acc else esc(s)
                            for s, acc in runs)
            pst = f"margin-top:{pt(t['size'] * t['gap'])};" if i > 0 and t["gap"] else ""
            if t["bullets"]:
                pst += f"padding-left:{px(t['indent'])};position:relative;"
                inner = (f'<span style="position:absolute;left:0;color:#{t["bullet_color"]}">•</span>'
                         + inner)
            ps.append(f'<p style="{pst}">{inner}</p>')
        self._add(f'<div class="e t" style="{style}">{"".join(ps)}</div>')

    def image(self, path, x, y, w, h, shape="rect", radius=0):
        r = ""
        if shape == "circle":
            r = "border-radius:50%;"
        elif shape == "rounded":
            r = f"border-radius:{px(min(radius, min(w, h) / 2))};"
        elif shape == "diamond":
            r = "clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);"
        self._add(f'<img class="e" alt="" src="{self.data_uri(path)}" style="left:{px(x)};top:{px(y)};'
                  f'width:{px(w)};height:{px(h)};object-fit:cover;{r}">')

    def icon(self, src, tinted, x, y, size, color):
        # A CSS mask tints the plain icon, so this works without Pillow too. The vector version is used when
        # it ships beside the PNG, so icons stay sharp at any zoom and in the PDF.
        name = "ic-" + os.path.splitext(os.path.basename(src))[0]
        if name not in self.icon_css:
            svg = os.path.splitext(src)[0] + ".svg"
            uri = self.data_uri(svg if os.path.exists(svg) else src)
            self.icon_css[name] = (f".{name}{{-webkit-mask:url({uri}) center/contain no-repeat;"
                                   f"mask:url({uri}) center/contain no-repeat}}")
        self._add(f'<div class="e {name}" style="left:{px(x)};top:{px(y)};width:{px(size)};height:{px(size)};'
                  f'background:#{color}"></div>')

    # ---- charts, drawn as SVG to match the PowerPoint chart

    def chart(self, c):
        W, H = c["w"] * PX, c["h"] * PX
        kind = c["kind"]
        f = stack(c["font"])
        nf = c.get("number_format")
        out = []

        def txt(x, y, s, size=13, color=None, anchor="middle", bold=False):
            out.append(f'<text x="{x:.1f}" y="{y:.1f}" font-family="{esc(f)}" font-size="{size * 4 / 3:.1f}" '
                       f'fill="#{color or c["muted"]}" text-anchor="{anchor}" '
                       f'font-weight="{"700" if bold else "400"}">{esc(s)}</text>')

        cats = c["categories"]
        series = c["series"]
        if kind in ("pie", "doughnut"):
            vals = [v or 0 for v in series[0]["values"]]
            tot = sum(vals) or 1
            leg_w = 200
            R = min(W - leg_w - 20, H) / 2 - 6
            cx, cy = (W - leg_w) / 2, H / 2
            a = -90.0
            inner = R * 0.62 if kind == "doughnut" else 0
            for i, v in enumerate(vals):
                sweep = 360 * v / tot
                a1 = a + sweep
                large = 1 if sweep > 180 else 0
                p = lambda ang, rr: (cx + rr * math.cos(math.radians(ang)), cy + rr * math.sin(math.radians(ang)))
                o0, o1 = p(a, R), p(a1, R)
                if inner:
                    i0, i1 = p(a1, inner), p(a, inner)
                    d = (f"M{o0[0]:.1f},{o0[1]:.1f} A{R:.1f},{R:.1f} 0 {large} 1 {o1[0]:.1f},{o1[1]:.1f} "
                         f"L{i0[0]:.1f},{i0[1]:.1f} A{inner:.1f},{inner:.1f} 0 {large} 0 {i1[0]:.1f},{i1[1]:.1f} Z")
                else:
                    d = (f"M{cx:.1f},{cy:.1f} L{o0[0]:.1f},{o0[1]:.1f} A{R:.1f},{R:.1f} 0 {large} 1 "
                         f"{o1[0]:.1f},{o1[1]:.1f} Z")
                out.append(f'<path d="{d}" fill="#{c["point_colors"][i]}" stroke="#{c["bg"]}" stroke-width="3"/>')
                mid = a + sweep / 2
                lr = (R + inner) / 2 if inner else R * 0.62
                lx, ly = p(mid, lr)
                if sweep > 12:
                    txt(lx, ly + 5, fmt_number(v, nf), 13, "FFFFFF", bold=True)
                a = a1
            ly = H / 2 - len(cats) * 14
            for i, cat in enumerate(cats):
                yy = ly + i * 28
                out.append(f'<rect x="{W - leg_w + 10:.1f}" y="{yy - 10:.1f}" width="14" height="14" rx="3" '
                           f'fill="#{c["point_colors"][i]}"/>')
                txt(W - leg_w + 32, yy + 2, cat, 14, c["text"], "start")
        else:
            multi = len(series) > 1
            grid = kind == "line" or multi
            top = 34 if multi else 26
            left = 56 if grid else 8
            if kind == "bar":
                # category names get their own column, so the bars never cover them
                left = min(W * 0.4, max(len(str(x)) for x in cats) * 13 * 4 / 3 * 0.55 + 16)
            bottom = 34
            pw, ph = W - left - 8, H - top - bottom
            if kind == "stacked":
                vmax = max(sum((s["values"][i] or 0) for s in series) for i in range(len(cats)))
            else:
                vmax = max(max((v or 0) for v in s["values"]) for s in series)
            vmin = c.get("axis_min") or 0
            vmax = vmin + nice_max((vmax - vmin) * 1.08)
            n = len(cats)
            if grid:
                for k in range(5):
                    gy = top + ph - ph * k / 4
                    out.append(f'<line x1="{left}" x2="{left + pw:.1f}" y1="{gy:.1f}" y2="{gy:.1f}" '
                               f'stroke="#{c["line"]}" stroke-width="1"/>')
                    txt(left - 8, gy + 4, fmt_number(vmin + (vmax - vmin) * k / 4, nf), 12, anchor="end")
            if multi:
                lx = left
                for si, s in enumerate(series):
                    out.append(f'<rect x="{lx:.1f}" y="6" width="12" height="12" rx="2" fill="#{c["series_colors"][si]}"/>')
                    txt(lx + 18, 17, s["name"], 13, c["text"], "start")
                    lx += 44 + len(s["name"]) * 9.5
            gapr = (60 if n > 6 else 80) / 100
            if kind == "bar":
                cat_h = ph / n
                k = 1 if not multi else len(series)
                bh = cat_h / (k + gapr)
                for i in range(n):
                    yy0 = top + i * cat_h + (cat_h - bh * k) / 2  # first category at the top, as people read
                    txt(left - 8, yy0 + bh * k / 2 + 5, cats[i], 13, c["text"], anchor="end")
                    for si, s in enumerate(series):
                        v = s["values"][i] or 0
                        col = self._bar_color(c, si, i)
                        bw = pw * v / vmax
                        out.append(f'<rect x="{left}" y="{yy0 + si * bh:.1f}" width="{bw:.1f}" height="{bh:.1f}" fill="#{col}"/>')
                        if not multi:
                            txt(left + bw + 6, yy0 + si * bh + bh / 2 + 5, fmt_number(s["values"][i], nf), 13,
                                c["text"], "start", True)
            elif kind == "line":
                step = pw / max(1, n)
                for si, s in enumerate(series):
                    pts = [(left + step * (i + 0.5), top + ph - ph * ((v or 0) - vmin) / (vmax - vmin))
                           for i, v in enumerate(s["values"])]
                    col = c["series_colors"][si]
                    out.append('<polyline fill="none" stroke="#%s" stroke-width="4" points="%s"/>' % (
                        col, " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)))
                    for i, (x, y) in enumerate(pts):
                        out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="6" fill="#{col}" stroke="#{c["bg"]}" stroke-width="2"/>')
                        keep = c.get("label_points")
                        if not multi and (keep is None or i in keep):
                            txt(x, y - 12, fmt_number(s["values"][i], nf), 13, c["text"], bold=True)
                stride = c.get("label_stride") or 1
                for i in range(n):
                    if i % stride == 0:
                        txt(left + step * (i + 0.5), H - 10, cats[i], 13)
            else:
                cat_w = pw / n
                k = 1 if (not multi or kind == "stacked") else len(series)
                bw = cat_w / (k + gapr)
                for i in range(n):
                    x0 = left + i * cat_w + (cat_w - bw * k) / 2
                    acc_y = top + ph
                    for si, s in enumerate(series):
                        v = s["values"][i] or 0
                        bh = ph * v / vmax
                        col = self._bar_color(c, si, i)
                        if kind == "stacked":
                            acc_y -= bh
                            out.append(f'<rect x="{x0:.1f}" y="{acc_y:.1f}" width="{bw:.1f}" height="{bh:.1f}" fill="#{col}"/>')
                            if bh > 18:
                                txt(x0 + bw / 2, acc_y + bh / 2 + 5, fmt_number(s["values"][i], nf), 13, "FFFFFF", bold=True)
                        else:
                            bx = x0 + si * bw
                            out.append(f'<rect x="{bx:.1f}" y="{top + ph - bh:.1f}" width="{bw:.1f}" height="{bh:.1f}" fill="#{col}"/>')
                            if not multi:
                                txt(bx + bw / 2, top + ph - bh - 8, fmt_number(s["values"][i], nf), 13, c["text"], bold=True)
                    txt(left + i * cat_w + cat_w / 2, H - 10, cats[i], 13)
            out.append(f'<line x1="{left}" x2="{left + pw:.1f}" y1="{top + ph:.1f}" y2="{top + ph:.1f}" '
                       f'stroke="#{c["line"]}" stroke-width="1.5"/>' if kind != "bar" else
                       f'<line x1="{left}" x2="{left}" y1="{top}" y2="{top + ph:.1f}" stroke="#{c["line"]}" stroke-width="1.5"/>')
        self._add(f'<svg class="e" style="left:{px(c["x"])};top:{px(c["y"])};width:{px(c["w"])};height:{px(c["h"])};'
                  f'overflow:visible" viewBox="0 0 {W:.1f} {H:.1f}">{"".join(out)}</svg>')

    @staticmethod
    def _bar_color(c, si, i):
        if len(c["series"]) == 1 and c.get("highlight") is not None:
            return c["accent"] if i == c["highlight"] else c["dim"]
        return c["series_colors"][si]

    # ---- tables

    def table(self, t):
        rows = []
        rh = t["h"] / len(t["cells"])
        for cells in t["cells"]:
            tds = []
            for cd in cells:
                inner = "".join(f'<span style="color:#{cd["accent"]};font-weight:700">{esc(s)}</span>' if acc
                                else esc(s) for s, acc in cd["runs"])
                tds.append(f'<td style="background:#{cd["fill"]};color:#{cd["color"]};font-family:{stack(cd["font"])};'
                           f'font-weight:{"700" if cd["bold"] else "400"};text-align:{"left" if cd["align"] == "l" else "center"};'
                           f'height:{px(rh)}">{inner}</td>')
            rows.append("<tr>" + "".join(tds) + "</tr>")
        cols = "".join(f'<col style="width:{px(w)}">' for w in t["col_widths"])
        self._add(f'<table class="e tb" style="left:{px(t["x"])};top:{px(t["y"])};width:{px(t["w"])};'
                  f'font-size:{pt(t["size"])}"><colgroup>{cols}</colgroup>{"".join(rows)}</table>')

    # ---- page

    def save(self, path):
        W, H = self.W * PX, self.H * PX
        secs = []
        for i, s in enumerate(self.slides):
            bg = f"background-color:#{s['bg']};"
            if s["dots"]:
                bg += (f"background-image:radial-gradient(circle, #{s['dots']} 1.3px, transparent 1.4px);"
                       f"background-size:{0.2 * PX:.1f}px {0.2 * PX:.1f}px;background-position:{0.1 * PX:.1f}px {0.1 * PX:.1f}px;")
            notes = f'<aside class="notes">{esc(s["notes"])}</aside>' if s["notes"] else ""
            secs.append(f'<section class="slide" data-n="{i + 1}" style="{bg}">{"".join(s["els"])}{notes}</section>')
        doc = PAGE.replace("{{TITLE}}", esc(self.title)).replace("{{W}}", f"{W:.0f}").replace("{{H}}", f"{H:.0f}")
        doc = doc.replace("{{WIN}}", f"{self.W}in").replace("{{HIN}}", f"{self.H}in")
        doc = doc.replace("{{SLIDES}}", "\n".join(secs))
        doc = doc.replace("{{ICONS}}", "\n".join(self.icon_css.values()))
        with open(path, "w", encoding="utf-8") as f:
            f.write(doc)


PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{TITLE}}</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; background: #202227; }
  body { font-family: Arial, Helvetica, sans-serif; overflow: hidden; }
  .slide { position: relative; width: {{W}}px; height: {{H}}px; overflow: hidden; flex: none; }
  .e { position: absolute; margin: 0; }
  .t { display: flex; flex-direction: column; overflow: visible; }
  .t p { margin: 0; }
  .tb { border-collapse: collapse; table-layout: fixed; }
  .tb td { padding: 0 17px; vertical-align: middle; border-bottom: 1px solid rgba(0,0,0,.05); }
  .notes { display: none; }
{{ICONS}}
  /* viewer */
  #stage { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
  #stage .slide { display: none; transform-origin: center center; box-shadow: 0 10px 40px rgba(0,0,0,.35); }
  #stage .slide.on { display: block; }
  #bar { position: fixed; left: 0; right: 0; bottom: 0; display: flex; gap: 14px; align-items: center;
         justify-content: center; padding: 10px; color: #c9ccd3; font: 13px Arial, sans-serif; opacity: .0;
         transition: opacity .2s; }
  body:hover #bar { opacity: 1; }
  #bar button { background: #33363d; color: #e8e9ec; border: 0; border-radius: 6px; padding: 6px 12px; cursor: pointer;
                font: 13px Arial, sans-serif; }
  #notes { position: fixed; left: 50%; bottom: 52px; transform: translateX(-50%); max-width: 900px; width: 80%;
           background: #fff; color: #222; padding: 14px 18px; border-radius: 10px; font: 16px/1.45 Arial, sans-serif;
           display: none; box-shadow: 0 8px 30px rgba(0,0,0,.4); }
  body.shownotes #notes { display: block; }
  /* grid */
  body.grid { overflow: auto; }
  body.grid #stage { position: static; display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
                     gap: 20px; padding: 24px; }
  body.grid #stage .slide { display: block; zoom: .3; cursor: pointer; transform: none !important; }
  /* contact sheet and print */
  body.sheet { background: #e2e4e8; overflow: visible; height: auto; }
  body.sheet #stage { position: static; display: grid; grid-template-columns: repeat(3, 400px); gap: 16px; padding: 16px; }
  body.sheet #stage .slide { display: block; zoom: .3125; transform: none !important; box-shadow: none; }
  body.sheet #bar, body.print #bar { display: none; }
  body.print { background: #fff; overflow: visible; height: auto; }
  body.print #stage { position: static; display: block; }
  body.print #stage .slide { display: block; transform: none !important; box-shadow: none; page-break-after: always;
                             break-after: page; }
  @page { size: {{WIN}} {{HIN}}; margin: 0; }
  @media print {
    html, body { background: #fff; overflow: visible; height: auto; }
    #bar, #notes { display: none !important; }
    #stage { position: static; display: block; }
    #stage .slide { display: block !important; transform: none !important; box-shadow: none; break-after: page; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
<div id="stage">
{{SLIDES}}
</div>
<div id="notes"></div>
<div id="bar"><button id="prev">&#8592;</button><span id="count"></span><button id="next">&#8594;</button>
<button id="gridb">Grid (G)</button><button id="notesb">Notes (N)</button><button id="fs">Full screen (F)</button></div>
<script>
(function () {
  var q = location.search;
  var slides = Array.prototype.slice.call(document.querySelectorAll('#stage .slide'));
  var i = 0;
  if (q.indexOf('print') > -1) { document.body.className = 'print'; return; }
  if (q.indexOf('sheet') > -1) { document.body.className = 'sheet'; return; }
  var one = q.match(/one=(\\d+)/);
  if (one) { document.body.className = 'print';
             slides.forEach(function (el, k) { if (k !== +one[1] - 1) el.style.display = 'none'; }); return; }
  var m = location.hash.match(/(\\d+)/); if (m) i = Math.min(slides.length - 1, Math.max(0, +m[1] - 1));
  function fit() {
    var s = Math.min(window.innerWidth / {{W}}, (window.innerHeight - 10) / {{H}}) * 0.96;
    slides.forEach(function (el) { el.style.transform = 'scale(' + s + ')'; });
  }
  function show(n) {
    i = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach(function (el, k) { el.classList.toggle('on', k === i); });
    document.getElementById('count').textContent = (i + 1) + ' / ' + slides.length;
    var nt = slides[i].querySelector('.notes');
    document.getElementById('notes').textContent = nt ? nt.textContent : 'No notes on this slide.';
    history.replaceState(null, '', '#' + (i + 1));
  }
  function grid(on) { document.body.classList.toggle('grid', on); if (!on) fit(); }
  slides.forEach(function (el, k) { el.addEventListener('click', function () {
    if (document.body.classList.contains('grid')) { grid(false); show(k); } }); });
  document.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (k === 'arrowright' || k === ' ' || k === 'pagedown') show(i + 1);
    else if (k === 'arrowleft' || k === 'pageup') show(i - 1);
    else if (k === 'home') show(0); else if (k === 'end') show(slides.length - 1);
    else if (k === 'g') grid(!document.body.classList.contains('grid'));
    else if (k === 'n') document.body.classList.toggle('shownotes');
    else if (k === 'f') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }
  });
  document.getElementById('prev').onclick = function () { show(i - 1); };
  document.getElementById('next').onclick = function () { show(i + 1); };
  document.getElementById('gridb').onclick = function () { grid(!document.body.classList.contains('grid')); };
  document.getElementById('notesb').onclick = function () { document.body.classList.toggle('shownotes'); };
  document.getElementById('fs').onclick = function () { document.documentElement.requestFullscreen(); };
  window.addEventListener('resize', fit);
  fit(); show(i);
})();
</script>
</body>
</html>
"""
