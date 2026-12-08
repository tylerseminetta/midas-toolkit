"""PowerPoint output for gilded. Draws what the layout engine asks for, using python-pptx.

Everything stays native and editable: shapes, text boxes, charts and tables.
"""
from lxml import etree
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import (XL_CHART_TYPE, XL_LABEL_POSITION, XL_LEGEND_POSITION, XL_TICK_LABEL_POSITION,
                             XL_TICK_MARK)
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, MSO_AUTO_SIZE, PP_ALIGN
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

SHAPES = {
    "rect": MSO_SHAPE.RECTANGLE, "rounded": MSO_SHAPE.ROUNDED_RECTANGLE, "circle": MSO_SHAPE.OVAL,
    "hexagon": MSO_SHAPE.HEXAGON, "chevron": MSO_SHAPE.CHEVRON, "arrow": MSO_SHAPE.PENTAGON,
    "trapezoid": MSO_SHAPE.TRAPEZOID, "triangle": MSO_SHAPE.ISOSCELES_TRIANGLE, "arc": MSO_SHAPE.BLOCK_ARC,
    "donut": MSO_SHAPE.DONUT, "diamond": MSO_SHAPE.DIAMOND,
}
# python-pptx stores adjustments as value * 100000, but angles are in 60000ths of a degree.
ANGLE = 0.6
FALLBACK = {"Georgia": "serif", "Arial": "sans-serif", "Arial Black": "sans-serif", "Verdana": "sans-serif", "Trebuchet MS": "sans-serif"}


def rgb(h):
    return RGBColor.from_string(h)


class PptxOut:
    def __init__(self, width, height):
        self.prs = Presentation()
        self.prs.slide_width = Inches(width)
        self.prs.slide_height = Inches(height)
        self.blank = self.prs.slide_layouts[6]
        self.slide = None

    def begin_slide(self, bg, dots=None, notes=None, dot_color=None):
        self.slide = self.prs.slides.add_slide(self.blank)
        self.slide.background.fill.solid()
        self.slide.background.fill.fore_color.rgb = rgb(bg)
        if dots:  # a dot grid picture made by the engine
            self.slide.shapes.add_picture(dots, 0, 0, self.prs.slide_width, self.prs.slide_height)
        if notes:
            self.slide.notes_slide.notes_text_frame.text = notes

    # ---- shapes

    def box(self, b):
        if b["shape"] == "poly":
            return self._poly(b)
        shp = self.slide.shapes.add_shape(SHAPES[b["shape"]], Inches(b["x"]), Inches(b["y"]),
                                          Inches(b["w"]), Inches(b["h"]))
        style = shp._element.find(qn("p:style"))
        if style is not None:
            shp._element.remove(style)
        ss = min(b["w"], b["h"])
        if b["shape"] == "rounded":
            shp.adjustments[0] = min(0.5, b.get("radius", 0) / ss) if ss else 0
        elif b["shape"] == "trapezoid":
            shp.adjustments[0] = b.get("inset", 0) / ss if ss else 0
        elif b["shape"] == "donut":
            shp.adjustments[0] = b.get("thick", 0.1)
        elif b["shape"] == "arc":
            a0, a1, t = b["arc"]
            shp.adjustments[0] = a0 * ANGLE
            shp.adjustments[1] = a1 * ANGLE
            shp.adjustments[2] = t
        return self._style(shp, b)

    def _poly(self, b):
        """A native freeform: still a shape you can recolor or reshape in PowerPoint and Keynote."""
        k = 1000  # local units per inch
        pts = [(round(x * k), round(y * k)) for x, y in b["pts"]]
        fb = self.slide.shapes.build_freeform(pts[0][0], pts[0][1], scale=Inches(1) / k)
        fb.add_line_segments(pts[1:], close=b.get("closed", True))
        shp = fb.convert_to_shape()
        style = shp._element.find(qn("p:style"))
        if style is not None:
            shp._element.remove(style)
        self._style(shp, b)
        if not b.get("closed", True):
            ln = shp._element.spPr.find(qn("a:ln"))
            if ln is not None:
                ln.set("cap", "rnd")
                if b.get("alpha") is not None:
                    clr = ln.find(qn("a:solidFill")).find(qn("a:srgbClr"))
                    etree.SubElement(clr, qn("a:alpha"), val=str(int(b["alpha"] * 1000)))
        return shp

    def _style(self, shp, b):
        if b.get("gradient"):
            c1, c2 = b["gradient"]
            shp.fill.gradient()
            shp.fill.gradient_angle = 90
            st = shp.fill.gradient_stops
            st[0].color.rgb = rgb(c1)
            st[1].color.rgb = rgb(c2)
            # Angles follow CSS (180 is top to bottom); DrawingML measures clockwise from left to right.
            lin = shp._element.spPr.find(qn("a:gradFill")).find(qn("a:lin"))
            if lin is not None:
                lin.set("ang", str(int(((b.get("grad_angle", 180) - 90) % 360) * 60000)))
                lin.set("scaled", "0")
        elif b.get("fill"):
            shp.fill.solid()
            shp.fill.fore_color.rgb = rgb(b["fill"])
            if b.get("alpha") is not None:
                clr = shp._element.spPr.find(qn("a:solidFill")).find(qn("a:srgbClr"))
                etree.SubElement(clr, qn("a:alpha"), val=str(int(b["alpha"] * 1000)))
        else:
            shp.fill.background()
        if b.get("line"):
            shp.line.color.rgb = rgb(b["line"])
            shp.line.width = Pt(b.get("line_w", 1))
        else:
            shp.line.fill.background()
        if b.get("shadow"):
            eff = etree.SubElement(shp._element.spPr, qn("a:effectLst"))
            lift = b["shadow"] == "lift"
            sh = etree.SubElement(eff, qn("a:outerShdw"), blurRad=str(int(Inches(0.5 if lift else 0.3))),
                                  dist=str(int(Inches(0.17 if lift else 0.08))), dir="5400000", algn="t",
                                  rotWithShape="0")
            clr = etree.SubElement(sh, qn("a:srgbClr"), val="111317" if lift else "1A1F36")
            etree.SubElement(clr, qn("a:alpha"), val="17000" if lift else "10000")
        if b.get("rotation"):
            shp.rotation = b["rotation"]
        return shp

    def text(self, t, into=None):
        tb = into if into is not None else self.slide.shapes.add_textbox(
            Inches(t["x"]), Inches(t["y"]), Inches(t["w"]), Inches(t["h"]))
        if into is None and t.get("rotation"):
            tb.rotation = t["rotation"]
        tf = tb.text_frame
        tf.word_wrap = True
        tf.auto_size = MSO_AUTO_SIZE.NONE
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        tf.vertical_anchor = {"t": MSO_ANCHOR.TOP, "m": MSO_ANCHOR.MIDDLE, "b": MSO_ANCHOR.BOTTOM}[t["anchor"]]
        for i, runs in enumerate(t["paras"]):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            p.alignment = {"l": PP_ALIGN.LEFT, "c": PP_ALIGN.CENTER, "r": PP_ALIGN.RIGHT}[t["align"]]
            p.line_spacing = t["spacing"]
            if i > 0 and t["gap"]:
                p.space_before = Pt(t["size"] * t["gap"])
            for txt, acc in runs:
                r = p.add_run()
                r.text = txt
                f = r.font
                f.name = t["font"]
                f.size = Pt(t["size"])
                f.bold = t["bold"]
                f.italic = t["italic"]
                f.color.rgb = rgb(t["accent"] if acc else t["color"])
                if t.get("letter"):
                    r._r.get_or_add_rPr().set("spc", str(int(t["letter"] * 100)))
            if t["bullets"]:
                pPr = p._p.get_or_add_pPr()
                ind = int(Inches(t["indent"]))
                pPr.set("marL", str(ind))
                pPr.set("indent", str(-ind))
                bc = etree.SubElement(pPr, qn("a:buClr"))
                etree.SubElement(bc, qn("a:srgbClr"), val=t["bullet_color"])
                etree.SubElement(pPr, qn("a:buSzPct"), val="100000")
                etree.SubElement(pPr, qn("a:buFont"), typeface="Arial")
                etree.SubElement(pPr, qn("a:buChar"), char="•")
        return tb

    def icon(self, src, tinted, x, y, size, color):
        pic = self.slide.shapes.add_picture(tinted or src, Inches(x), Inches(y), Inches(size), Inches(size))
        if not tinted:
            # No Pillow to tint the icon: let the app recolor the black icon instead.
            blip = pic._element.blipFill.find(qn("a:blip"))
            duo = etree.SubElement(blip, qn("a:duotone"))
            etree.SubElement(duo, qn("a:srgbClr"), val=color)
            etree.SubElement(duo, qn("a:srgbClr"), val=color)
        return pic

    def image(self, path, x, y, w, h, shape="rect", radius=0):
        pic = self.slide.shapes.add_picture(path, Inches(x), Inches(y), Inches(w), Inches(h))
        # Crop to fill the frame instead of stretching (only matters when the photo was not cropped already).
        iw, ih = pic.image.size
        if iw and ih:
            frame, img = w / h, iw / ih
            if img > frame * 1.01:
                cut = (1 - frame / img) / 2
                pic.crop_left = pic.crop_right = cut
            elif img < frame / 1.01:
                cut = (1 - img / frame)
                pic.crop_top, pic.crop_bottom = cut * 0.35, cut * 0.65
        if shape != "rect":
            pic.auto_shape_type = SHAPES[shape]
            if shape == "rounded":
                prst = pic._element.spPr.find(qn("a:prstGeom"))
                av = prst.find(qn("a:avLst"))
                if av is None:
                    av = etree.SubElement(prst, qn("a:avLst"))
                adj = int(min(0.5, radius / min(w, h)) * 100000)
                etree.SubElement(av, qn("a:gd"), name="adj", fmla=f"val {adj}")
        return pic

    # ---- charts

    def chart(self, c):
        kind = c["kind"]
        types = {"column": XL_CHART_TYPE.COLUMN_CLUSTERED, "bar": XL_CHART_TYPE.BAR_CLUSTERED,
                 "line": XL_CHART_TYPE.LINE_MARKERS, "pie": XL_CHART_TYPE.PIE,
                 "doughnut": XL_CHART_TYPE.DOUGHNUT, "stacked": XL_CHART_TYPE.COLUMN_STACKED}
        data = CategoryChartData(number_format=c.get("number_format") or "General")
        data.categories = c["categories"]
        hi = c.get("highlight")
        single_bar = kind in ("column", "bar") and len(c["series"]) == 1
        if single_bar and hi is not None:
            # Two overlapping series, so the highlighted bar keeps its color in every app.
            vals = c["series"][0]["values"]
            data.add_series("base", [None if i == hi else v for i, v in enumerate(vals)])
            data.add_series("highlight", [v if i == hi else None for i, v in enumerate(vals)])
        else:
            for se in c["series"]:
                data.add_series(se["name"], se["values"])
        gf = self.slide.shapes.add_chart(types[kind], Inches(c["x"]), Inches(c["y"]), Inches(c["w"]),
                                         Inches(c["h"]), data)
        ch = gf.chart
        ch.font.name = c["font"]
        ch.font.size = Pt(13)
        ch.font.color.rgb = rgb(c["muted"])
        plot = ch.plots[0]
        if kind in ("pie", "doughnut"):
            pts = plot.series[0].points
            for i, col in enumerate(c["point_colors"]):
                pts[i].format.fill.solid()
                pts[i].format.fill.fore_color.rgb = rgb(col)
                pts[i].format.line.color.rgb = rgb(c["bg"])
                pts[i].format.line.width = Pt(2)
            ch.has_legend = True
            ch.legend.position = XL_LEGEND_POSITION.RIGHT
            ch.legend.include_in_layout = False
            ch.legend.font.size = Pt(14)
            plot.has_data_labels = True
            plot.data_labels.font.size = Pt(13)
            plot.data_labels.font.bold = True
            plot.data_labels.font.color.rgb = rgb("FFFFFF")
            if c.get("number_format"):
                plot.data_labels.number_format = c["number_format"]
                plot.data_labels.number_format_is_linked = False
            if kind == "doughnut":
                hole = plot._element.find(qn("c:holeSize"))
                if hole is None:
                    hole = etree.SubElement(plot._element, qn("c:holeSize"))
                hole.set("val", "62")
            return gf
        multi = len(c["series"]) > 1
        for si, se in enumerate(plot.series):
            col = c["series_colors"][si] if not single_bar else (c["dim"] if (hi is not None and si == 0) else c["accent"])
            if kind == "line":
                se.format.line.color.rgb = rgb(col)
                se.format.line.width = Pt(3)
                se.smooth = False
                se.marker.format.fill.solid()
                se.marker.format.fill.fore_color.rgb = rgb(col)
                se.marker.format.line.color.rgb = rgb(c["bg"])
            else:
                se.format.fill.solid()
                se.format.fill.fore_color.rgb = rgb(col)
        if kind in ("column", "bar", "stacked"):
            plot.gap_width = 60 if len(c["categories"]) > 6 else 80
            if kind == "stacked" or (single_bar and hi is not None):
                plot.overlap = 100
        labels = (not multi) or kind == "stacked"
        plot.has_data_labels = labels
        if labels:
            dl = plot.data_labels
            dl.font.size = Pt(13)
            dl.font.bold = True
            dl.font.color.rgb = rgb(c["text"] if kind != "stacked" else "FFFFFF")
            if c.get("number_format"):
                dl.number_format = c["number_format"]
                dl.number_format_is_linked = False
            if kind in ("column", "bar"):
                dl.position = XL_LABEL_POSITION.OUTSIDE_END
            elif kind == "line":
                dl.position = XL_LABEL_POSITION.ABOVE
                keep = c.get("label_points")
                if keep is not None:
                    # hide the labels between the ends and the highlight, so they never pile up
                    for i in range(len(c["categories"])):
                        if i in keep:
                            continue
                        dlbl = plot.series[0].points[i].data_label._get_or_add_dLbl()
                        for child in list(dlbl):
                            if child.tag != qn("c:idx"):
                                dlbl.remove(child)
                        etree.SubElement(dlbl, qn("c:delete")).set("val", "1")
        va = ch.value_axis
        if c.get("axis_min") is not None:
            va.minimum_scale = c["axis_min"]
        grid = kind == "line" or multi
        va.has_major_gridlines = grid
        if grid:
            va.major_gridlines.format.line.color.rgb = rgb(c["line"])
            va.tick_labels.font.size = Pt(12)
        else:
            va.tick_label_position = XL_TICK_LABEL_POSITION.NONE
            va.major_tick_mark = XL_TICK_MARK.NONE
            va.visible = False
        va.format.line.fill.background()
        ca = ch.category_axis
        if kind == "bar":
            ca.reverse_order = True  # first category at the top, as in the preview
        if (c.get("label_stride") or 1) > 1:
            skip = etree.SubElement(ca._element, qn("c:tickLblSkip"))
            skip.set("val", str(c["label_stride"]))
            # tickLblSkip must come before noMultiLvlLbl in the schema
            nm = ca._element.find(qn("c:noMultiLvlLbl"))
            if nm is not None:
                nm.addprevious(skip)
        ca.format.line.color.rgb = rgb(c["line"])
        ca.tick_labels.font.size = Pt(13)
        ca.major_tick_mark = XL_TICK_MARK.NONE
        ch.has_legend = multi
        if multi:
            ch.legend.position = XL_LEGEND_POSITION.TOP
            ch.legend.include_in_layout = False
            ch.legend.font.size = Pt(13)
        return gf

    # ---- tables

    def table(self, t):
        nr, nc = len(t["cells"]), len(t["cells"][0])
        gf = self.slide.shapes.add_table(nr, nc, Inches(t["x"]), Inches(t["y"]), Inches(t["w"]), Inches(t["h"]))
        tbl = gf.table
        tblPr = gf._element.graphic.graphicData.tbl.tblPr
        sid = tblPr.find(qn("a:tableStyleId"))
        if sid is None:
            sid = etree.SubElement(tblPr, qn("a:tableStyleId"))
        sid.text = "{2D5ABB26-0587-4C30-8999-92F81FD0307C}"  # no style, no grid
        for j, cw in enumerate(t["col_widths"]):
            tbl.columns[j].width = Inches(cw)
        for i in range(nr):
            tbl.rows[i].height = Inches(t["h"] / nr)
            for j in range(nc):
                cd = t["cells"][i][j]
                cell = tbl.cell(i, j)
                cell.fill.solid()
                cell.fill.fore_color.rgb = rgb(cd["fill"])
                cell.margin_left = cell.margin_right = Inches(0.18)
                cell.vertical_anchor = MSO_ANCHOR.MIDDLE
                tf = cell.text_frame
                tf.word_wrap = True
                p = tf.paragraphs[0]
                p.alignment = PP_ALIGN.LEFT if cd["align"] == "l" else PP_ALIGN.CENTER
                for txt, acc in cd["runs"]:
                    r = p.add_run()
                    r.text = txt
                    r.font.name = cd["font"]
                    r.font.size = Pt(t["size"])
                    r.font.bold = cd["bold"] or acc
                    r.font.color.rgb = rgb(cd["accent"] if acc else cd["color"])
        return gf

    def save(self, path):
        # Office expects the notes master to be listed in presentation.xml; python-pptx leaves it out.
        pres = self.prs.part._element
        rels = [r for r in self.prs.part.rels.values() if r.reltype == RT.NOTES_MASTER]
        if rels and pres.find(qn("p:notesMasterIdLst")) is None:
            lst = etree.Element(qn("p:notesMasterIdLst"))
            etree.SubElement(lst, qn("p:notesMasterId")).set(qn("r:id"), rels[0].rId)
            pres.find(qn("p:sldMasterIdLst")).addnext(lst)
        self.prs.save(path)
