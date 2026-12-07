#!/usr/bin/env python3
"""
make_docx.py: build a clean, single column Word file that applicant tracking
systems read well. Used for tailored resumes and cover letters.

Usage:
    python3 make_docx.py spec.json "Jane Doe Resume Acme Analyst.docx"
    python3 make_docx.py spec.json out.docx --like original.docx
    python3 make_docx.py spec.json out.docx --font Calibri --size 10.5

--like copies the main font and size from the person's original .docx so the
new file feels like theirs. Uses only the Python standard library.

Spec (JSON):
{
  "title": "Jane Doe Resume",                 (optional, saved in file properties)
  "blocks": [
    {"type": "name",     "text": "Jane Doe"},
    {"type": "contact",  "text": "Denver, CO | jane@example.com | 555 010 0100"},
    {"type": "section",  "text": "Experience"},
    {"type": "entry",    "text": "Acme Health, Denver, CO", "right": "Mar 2021 to Present"},
    {"type": "subentry", "text": "Operations Manager"},
    {"type": "bullet",   "text": "Cut patient wait times from 22 minutes to 9"},
    {"type": "body",     "text": "A plain paragraph, used for summaries and letters."},
    {"type": "space"}
  ]
}

Wrap words in **double asterisks** to make them bold.
"""

import argparse
import json
import re
import sys
import zipfile
from datetime import datetime, timezone
from xml.sax.saxutils import escape

PAGE_W, MARGIN = 12240, 1008          # US Letter, 0.7 inch margins, in twips
TEXT_W = PAGE_W - 2 * MARGIN

CONTENT_TYPES = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>"""

ROOT_RELS = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>"""

DOC_RELS = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>
</Relationships>"""

NUMBERING = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>
<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/>
<w:pPr><w:ind w:left="300" w:hanging="220"/></w:pPr></w:lvl></w:abstractNum>
<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
</w:numbering>"""

W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'


def styles_xml(font, half_points):
    f = escape(font, {'"': "&quot;"})
    return f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles {W_NS}>
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="{f}" w:hAnsi="{f}" w:cs="{f}" w:eastAsia="{f}"/>
<w:sz w:val="{half_points}"/><w:szCs w:val="{half_points}"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/>
<w:pPr><w:keepNext/><w:spacing w:before="200" w:after="60"/><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="808080"/></w:pBdr><w:outlineLvl w:val="0"/></w:pPr>
<w:rPr><w:b/><w:caps/><w:sz w:val="{half_points + 2}"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/>
<w:pPr><w:jc w:val="center"/><w:spacing w:after="40"/></w:pPr><w:rPr><w:b/><w:sz w:val="{half_points + 12}"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/>
<w:pPr><w:spacing w:after="20"/></w:pPr></w:style>
</w:styles>"""


def runs(text, bold_all=False, italic=False):
    out = []
    parts = re.split(r"(\*\*.+?\*\*)", text or "")
    for part in parts:
        if not part:
            continue
        bold = bold_all
        if part.startswith("**") and part.endswith("**") and len(part) > 4:
            part, bold = part[2:-2], True
        rpr = ""
        if bold or italic:
            rpr = "<w:rPr>" + ("<w:b/>" if bold else "") + ("<w:i/>" if italic else "") + "</w:rPr>"
        pieces = part.split("\t")
        for i, piece in enumerate(pieces):
            if i:
                out.append(f"<w:r>{rpr}<w:tab/></w:r>")
            if piece:
                out.append(f'<w:r>{rpr}<w:t xml:space="preserve">{escape(piece)}</w:t></w:r>')
    return "".join(out)


def para(ppr, body):
    return f"<w:p><w:pPr>{ppr}</w:pPr>{body}</w:p>"


RIGHT_TAB = f'<w:tabs><w:tab w:val="right" w:pos="{TEXT_W}"/></w:tabs>'


def block_xml(b):
    t = b.get("type")
    text = b.get("text", "")
    if t == "name":
        return para('<w:pStyle w:val="Title"/>', runs(text))
    if t == "contact":
        return para('<w:jc w:val="center"/><w:spacing w:after="120"/>', runs(text))
    if t == "section":
        return para('<w:pStyle w:val="Heading1"/>', runs(text))
    if t == "entry":
        right = b.get("right")
        body = runs(text, bold_all=True)
        if right:
            body += "<w:r><w:tab/></w:r>" + runs(right)
        return para(RIGHT_TAB + '<w:keepNext/><w:spacing w:before="100"/>', body)
    if t == "subentry":
        right = b.get("right")
        body = runs(text, italic=True)
        if right:
            body += "<w:r><w:tab/></w:r>" + runs(right, italic=True)
        return para(RIGHT_TAB + '<w:keepNext/><w:spacing w:after="40"/>', body)
    if t == "bullet":
        return para('<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>',
                    runs(text))
    if t == "body":
        return para('<w:spacing w:after="120"/>', runs(text))
    if t == "space":
        return para("", "")
    raise ValueError(f"Unknown block type: {t!r}")


def font_from(docx_path):
    """Best guess at the main font and size of an existing .docx."""
    font, size = None, None
    try:
        z = zipfile.ZipFile(docx_path)
        styles = z.read("word/styles.xml").decode("utf8", "replace")
        doc = z.read("word/document.xml").decode("utf8", "replace")
    except (KeyError, zipfile.BadZipFile, FileNotFoundError):
        return None, None
    m = re.search(r"<w:rPrDefault>.*?</w:rPrDefault>", styles, re.S)
    if m:
        f = re.search(r'w:ascii="([^"]+)"', m.group(0))
        s = re.search(r'<w:sz w:val="(\d+)"', m.group(0))
        font = f.group(1) if f else None
        size = int(s.group(1)) if s else None
    counts = {}
    for f in re.findall(r'<w:rFonts[^>]*w:ascii="([^"]+)"', doc):
        counts[f] = counts.get(f, 0) + 1
    if counts:
        font = max(counts, key=counts.get)
    sizes = {}
    for s in re.findall(r'<w:sz w:val="(\d+)"', doc):
        sizes[int(s)] = sizes.get(int(s), 0) + 1
    if sizes:
        common = max(sizes, key=sizes.get)
        if 18 <= common <= 24:
            size = common
    if font and font.startswith("+"):
        font = None  # theme font reference, fall back to the default
    return font, size


def build(spec, out_path, font, half_points):
    blocks = spec.get("blocks") or []
    if not blocks:
        raise ValueError("The spec has no blocks.")
    body = "".join(block_xml(b) for b in blocks)
    sect = (f'<w:sectPr><w:pgSz w:w="{PAGE_W}" w:h="15840"/>'
            f'<w:pgMar w:top="{MARGIN}" w:right="{MARGIN}" w:bottom="{MARGIN}" w:left="{MARGIN}" '
            f'w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>')
    document = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
                f"<w:document {W_NS}><w:body>{body}{sect}</w:body></w:document>")
    name = next((b.get("text") for b in blocks if b.get("type") == "name"), "")
    title = spec.get("title") or (f"{name} Resume" if name else "Resume")
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    core = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>{escape(title)}</dc:title><dc:creator>{escape(name)}</dc:creator>
<dcterms:created xsi:type="dcterms:W3CDTF">{now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">{now}</dcterms:modified>
</cp:coreProperties>"""
    app = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
           '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">'
           "<Application>Microsoft Office Word</Application></Properties>")
    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", CONTENT_TYPES)
        z.writestr("_rels/.rels", ROOT_RELS)
        z.writestr("word/_rels/document.xml.rels", DOC_RELS)
        z.writestr("word/document.xml", document)
        z.writestr("word/styles.xml", styles_xml(font, half_points))
        z.writestr("word/numbering.xml", NUMBERING)
        z.writestr("docProps/core.xml", core)
        z.writestr("docProps/app.xml", app)


def main():
    ap = argparse.ArgumentParser(description="Build a clean single column .docx resume or letter from a JSON spec.")
    ap.add_argument("spec", help="JSON spec file (see the top of this script)")
    ap.add_argument("out", help="output .docx path")
    ap.add_argument("--like", help="an existing .docx to copy the main font and size from")
    ap.add_argument("--font", help="font name, for example Calibri")
    ap.add_argument("--size", type=float, help="font size in points, for example 10.5")
    args = ap.parse_args()

    with open(args.spec, encoding="utf-8") as f:
        spec = json.load(f)
    font, half = "Calibri", 21
    if args.like:
        lf, ls = font_from(args.like)
        font = lf or font
        half = ls or half
    if args.font:
        font = args.font
    if args.size:
        half = int(round(args.size * 2))
    try:
        build(spec, args.out, font, half)
    except ValueError as e:
        print(f"Error: {e}")
        sys.exit(1)
    print(f"Saved {args.out} ({font}, {half / 2:g} pt). Run parse_check.py on it to confirm it reads cleanly.")


if __name__ == "__main__":
    main()
