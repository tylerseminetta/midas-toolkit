#!/usr/bin/env python3
"""Read an existing .pptx so it can be rebuilt with gilded.

    python extract_deck.py old.pptx -o old_deck

Writes old_deck/content.json (every slide's title, text, tables, chart data, notes and pictures)
and saves the pictures in old_deck/images/. Prints a short audit of what makes the deck hard to read.
It only reads the deck you give it; it never changes it.
"""
import argparse
import collections
import json
import os
import re
import sys

try:
    from pptx import Presentation
    from pptx.enum.shapes import MSO_SHAPE_TYPE, PP_PLACEHOLDER
    from pptx.util import Emu
except ImportError:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from gilded import pip_hint
    sys.exit("Reading a .pptx needs python-pptx.\n" + pip_hint())

GRAYS = re.compile(r"^(000000|FFFFFF|F{2}F{2}F{2})$")


def words(s):
    return len(re.findall(r"\w+", s))


def is_grayish(h):
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return max(r, g, b) - min(r, g, b) < 24


class Reader:
    def __init__(self, path, outdir):
        self.prs = Presentation(path)
        self.outdir = outdir
        self.imgdir = os.path.join(outdir, "images")
        os.makedirs(self.imgdir, exist_ok=True)
        self.sw = Emu(self.prs.slide_width).inches
        self.sh = Emu(self.prs.slide_height).inches
        self.fonts = collections.Counter()
        self.sizes = collections.Counter()
        self.colors = collections.Counter()
        self.theme_fonts = self._theme_fonts()

    def _theme_fonts(self):
        try:
            master = self.prs.slide_masters[0]
            for rel in master.part.rels.values():
                if rel.reltype.endswith("/theme"):
                    xml = rel.target_part.blob.decode("utf8", "ignore")
                    major = re.search(r"<a:majorFont>\s*<a:latin typeface=\"([^\"]*)\"", xml)
                    minor = re.search(r"<a:minorFont>\s*<a:latin typeface=\"([^\"]*)\"", xml)
                    return (major.group(1) if major else None, minor.group(1) if minor else None)
        except Exception:
            pass
        return (None, None)

    def shapes(self, shapes):
        for shp in shapes:
            if shp.shape_type == MSO_SHAPE_TYPE.GROUP:
                yield from self.shapes(shp.shapes)
            else:
                yield shp

    def read(self):
        slides = []
        for n, slide in enumerate(self.prs.slides, 1):
            slides.append(self.read_slide(n, slide))
        return slides

    def read_slide(self, n, slide):
        out = {"slide": n, "title": "", "text": [], "tables": [], "charts": [], "images": [], "notes": ""}
        issues = []
        title_shape = None
        try:
            if slide.shapes.title is not None and slide.shapes.title.has_text_frame:
                title_shape = slide.shapes.title
                out["title"] = slide.shapes.title.text_frame.text.strip()
        except (KeyError, AttributeError):
            pass
        biggest = (0, None)
        k = 0
        for shp in self.shapes(slide.shapes):
            try:
                x, y = Emu(shp.left or 0).inches, Emu(shp.top or 0).inches
                w, h = Emu(shp.width or 0).inches, Emu(shp.height or 0).inches
            except (TypeError, ValueError):
                x = y = w = h = 0
            off = x < -0.05 or y < -0.05 or x + w > self.sw + 0.05 or y + h > self.sh + 0.05
            footer = y > self.sh * 0.9
            if off and (shp.shape_type == MSO_SHAPE_TYPE.PICTURE or (shp.has_text_frame and shp.text_frame.text.strip())):
                issues.append("something runs off the slide")
            fill = getattr(shp, "fill", None)
            try:
                if fill is not None and fill.type == 1 and fill.fore_color.type == 1:
                    c = str(fill.fore_color.rgb)
                    if not is_grayish(c):
                        self.colors[c] += 1
            except Exception:
                pass
            if shp.shape_type == MSO_SHAPE_TYPE.PICTURE:
                k += 1
                try:
                    img = shp.image
                    name = f"slide{n:02d}-{k}.{img.ext}"
                    with open(os.path.join(self.imgdir, name), "wb") as f:
                        f.write(img.blob)
                    iw, ih = img.size
                    stretched = iw and ih and w and h and abs((iw / ih) / (w / h) - 1) > 0.08 and not (
                        shp.crop_left or shp.crop_right or shp.crop_top or shp.crop_bottom)
                    if stretched:
                        issues.append("a picture is stretched")
                    out["images"].append({"file": f"images/{name}", "width_in": round(w, 2), "height_in": round(h, 2)})
                except Exception:
                    pass
                continue
            if getattr(shp, "has_table", False) and shp.has_table:
                rows = [[c.text.strip() for c in r.cells] for r in shp.table.rows]
                out["tables"].append(rows)
                continue
            if getattr(shp, "has_chart", False) and shp.has_chart:
                ch = shp.chart
                try:
                    plot = ch.plots[0]
                    cats = [str(c) for c in plot.categories]
                    series = [{"name": s.name, "values": list(s.values)} for s in plot.series]
                    out["charts"].append({"type": str(ch.chart_type).split(".")[-1].split(" ")[0].lower(),
                                          "categories": cats, "series": series})
                except Exception:
                    out["charts"].append({"type": "unknown"})
                continue
            if not getattr(shp, "has_text_frame", False) or not shp.has_text_frame:
                continue
            if footer:
                continue
            paras = []
            for p in shp.text_frame.paragraphs:
                t = "".join(r.text for r in p.runs).strip()
                if not t:
                    continue
                for r in p.runs:
                    fname = r.font.name or (self.theme_fonts[1] if shp != title_shape else self.theme_fonts[0])
                    if fname:
                        self.fonts[fname] += len(r.text)
                    if r.font.size:
                        self.sizes[round(r.font.size.pt)] += 1
                        if r.font.size.pt > biggest[0] and y < self.sh * 0.3:
                            biggest = (r.font.size.pt, t)
                        if r.font.size.pt < 14 and shp != title_shape and words(t) > 12:
                            issues.append(f"text at {r.font.size.pt:g}pt is too small to read")
                    try:
                        if r.font.color and r.font.color.type == 1:
                            c = str(r.font.color.rgb)
                            if not is_grayish(c):
                                self.colors[c] += 1
                    except Exception:
                        pass
                paras.append({"text": t, "level": p.level})
            if paras and shp != title_shape:
                out["text"].append(paras)
        if not out["title"] and biggest[1]:
            out["title"] = biggest[1]
        try:
            if slide.has_notes_slide:
                out["notes"] = slide.notes_slide.notes_text_frame.text.strip()
        except Exception:
            pass
        body_words = sum(words(p["text"]) for block in out["text"] for p in block)
        body_words += sum(words(" ".join(r)) for t in out["tables"] for r in t)
        bullets = max((len(block) for block in out["text"]), default=0)
        out["words"] = body_words + words(out["title"])
        if not out["title"]:
            issues.append("no title")
        if out["words"] > 60:
            issues.append(f"{out['words']} words, aim for about 40")
        if bullets > 6:
            issues.append(f"{bullets} lines of text, aim for five or fewer")
        if len(out["title"].split()) > 14:
            issues.append("long title")
        out["issues"] = sorted(set(issues))
        return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pptx")
    ap.add_argument("-o", "--out", help="folder for content.json and images (default: <deck>_content)")
    a = ap.parse_args()
    if not a.pptx.lower().endswith(".pptx"):
        sys.exit("This reads .pptx files. Save a .ppt, .key or Google Slides deck as .pptx first "
                 "(PowerPoint: Save As; Keynote: File, Export To, PowerPoint; Google Slides: File, Download).")
    outdir = a.out or os.path.splitext(a.pptx)[0] + "_content"
    r = Reader(a.pptx, outdir)
    slides = r.read()
    fonts = [f for f, _ in r.fonts.most_common()]
    colors = ["#" + c for c, _ in r.colors.most_common(5)]
    summary = {
        "slides": len(slides),
        "average_words": round(sum(s["words"] for s in slides) / max(1, len(slides))),
        "fonts": fonts,
        "font_sizes": sorted(r.sizes),
        "main_colors": colors,
        "slide_size_in": [round(r.sw, 2), round(r.sh, 2)],
    }
    with open(os.path.join(outdir, "content.json"), "w") as f:
        json.dump({"summary": summary, "slides": slides}, f, indent=2, ensure_ascii=False)
    print(f"Read {len(slides)} slides from {a.pptx}")
    print(f"  Average words per slide: {summary['average_words']}")
    print(f"  Fonts: {', '.join(fonts) or 'theme defaults'}" + ("  (more than two)" if len(fonts) > 2 else ""))
    if summary["font_sizes"]:
        print(f"  Text sizes used: {', '.join(str(x) for x in summary['font_sizes'])} pt")
    if colors:
        print(f"  Main colors (likely the brand): {', '.join(colors)}")
    ratio = r.sw / r.sh
    if abs(ratio - 16 / 9) > 0.05:
        print(f"  Slide shape is {r.sw:.2f} x {r.sh:.2f} in, not 16:9. The rebuild will be 16:9.")
    print("  Slides that need work:")
    flagged = 0
    for s in slides:
        if s["issues"]:
            flagged += 1
            print(f"    {s['slide']:>2}. {s['title'][:50] or '(no title)'}: {'; '.join(s['issues'])}")
    if not flagged:
        print("    none flagged")
    print(f"Saved {os.path.join(outdir, 'content.json')} and {len(os.listdir(r.imgdir))} pictures in {r.imgdir}")


if __name__ == "__main__":
    main()
