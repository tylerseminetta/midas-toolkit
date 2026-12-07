#!/usr/bin/env python3
"""
parse_check.py: show what an applicant tracking system is likely to read from a resume.

Usage:
    python3 parse_check.py resume.docx
    python3 parse_check.py resume.pdf
    python3 parse_check.py resume.txt
    python3 parse_check.py resume.docx --json        (machine readable output)

Uses only the Python standard library for .docx and .txt files. For a .pdf it
uses pypdf or pdfplumber if one of them is installed; if neither is, it says so
and the agent should read the PDF itself.

What it reports:
    parser_view    the text in the order a simple parser reads it. Tables are
                   read cell by cell, and page headers, footers and text boxes
                   are left out, because many parsers drop them.
    fields         a best guess at the profile a system would fill in
    problems       each parse risk, with a severity and a plain explanation
    parse_score    0 to 100, how cleanly a system is likely to read the file
"""

import argparse
import json
import re
import sys
import zipfile
from xml.etree import ElementTree as ET

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

STANDARD_SECTIONS = {
    "summary": "Summary", "professional summary": "Summary", "profile": "Summary",
    "objective": "Summary", "about": "Summary",
    "experience": "Experience", "work experience": "Experience",
    "professional experience": "Experience", "employment": "Experience",
    "employment history": "Experience", "work history": "Experience",
    "relevant experience": "Experience", "career history": "Experience",
    "education": "Education", "education and training": "Education",
    "skills": "Skills", "technical skills": "Skills", "core skills": "Skills",
    "core competencies": "Skills", "key skills": "Skills", "tools": "Skills",
    "certifications": "Certifications", "licenses": "Certifications",
    "licenses and certifications": "Certifications", "certificates": "Certifications",
    "projects": "Projects", "selected projects": "Projects",
    "volunteer": "Volunteer", "volunteer experience": "Volunteer",
    "awards": "Awards", "honors": "Awards", "publications": "Publications",
    "languages": "Languages", "additional information": "Additional",
    "leadership": "Leadership", "activities": "Activities",
}

ICON_FONTS = ("fontawesome", "font awesome", "wingdings", "webdings", "symbol",
              "segoe ui symbol", "material icons", "glyphicons")

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
PHONE_RE = re.compile(r"(?:\+?\d{1,3}[\s.]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}")
LINKEDIN_RE = re.compile(r"linkedin\.com/in/[\w%-]+", re.I)
MONTH = r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?"
DATE_PART = rf"(?:{MONTH}\s*\d{{4}}|\d{{1,2}}/\d{{4}}|\d{{4}})"
DATE_RANGE_RE = re.compile(
    rf"({DATE_PART})\s*(?:-|–|—|to|until|through)\s*({DATE_PART}|Present|Current|Now|Today)",
    re.I,
)
BULLET_CHARS = ("•", "●", "▪", "■", "◦", "‣", "-", "*", "–", "➢", "✓")


def problem(problems, severity, code, detail):
    problems.append({"severity": severity, "code": code, "detail": detail})


# ---------------------------------------------------------------- docx

def _text_of(el):
    parts = []
    for node in el.iter():
        if node.tag == W + "t" and node.text:
            parts.append(node.text)
        elif node.tag == W + "tab":
            parts.append("\t")
        elif node.tag in (W + "br", W + "cr"):
            parts.append("\n")
    return "".join(parts)


def _para_lines(p):
    """Text of one paragraph, leaving out anything inside a text box."""
    clone_text = []
    skip_depth_tags = {W + "txbxContent"}
    def walk(node, inside_box):
        if node.tag in skip_depth_tags:
            inside_box = True
        if not inside_box:
            if node.tag == W + "t" and node.text:
                clone_text.append(node.text)
            elif node.tag == W + "tab":
                clone_text.append("\t")
            elif node.tag in (W + "br", W + "cr"):
                clone_text.append("\n")
        for child in node:
            walk(child, inside_box)
    walk(p, False)
    return "".join(clone_text)


def read_docx(path, problems):
    info = {"file_type": "docx"}
    try:
        z = zipfile.ZipFile(path)
    except zipfile.BadZipFile:
        problem(problems, "critical", "not_a_docx",
                "This file isn't a valid Word document. It may be an old .doc renamed, which many systems can't read.")
        return "", info
    names = z.namelist()
    doc = ET.fromstring(z.read("word/document.xml"))
    body = doc.find(W + "body")

    lines = []
    table_count = 0
    table_cells_text = 0
    bullets = 0
    for child in body:
        if child.tag == W + "p":
            if child.find(f"{W}pPr/{W}numPr") is not None:
                bullets += 1
            lines.append(_para_lines(child))
        elif child.tag == W + "tbl":
            table_count += 1
            for row in child.iter(W + "tr"):
                for cell in row.findall(W + "tc"):
                    cell_text = "\n".join(_para_lines(p) for p in cell.iter(W + "p")).strip()
                    if cell_text:
                        table_cells_text += 1
                        lines.append(cell_text)
    text = "\n".join(lines)

    # Text boxes and shapes
    boxes = [b for b in doc.iter(W + "txbxContent")]
    box_text = " / ".join(_text_of(p).strip() for b in boxes for p in b.iter(W + "p") if _text_of(p).strip())
    if boxes and box_text:
        problem(problems, "critical", "text_boxes",
                f"{len(boxes)} text box(es) hold text. Many systems drop text boxes entirely, so this would be missing: \"{box_text[:120]}\"")

    # Columns
    cols = [c for c in doc.iter(W + "cols") if int(c.get(W + "num", "1") or 1) > 1]
    if cols:
        problem(problems, "major", "columns",
                "The page is set up in more than one column. A parser may read straight across, mixing lines from each column.")

    # Tables
    if table_count:
        sev = "major" if table_cells_text > 4 else "minor"
        problem(problems, sev, "tables",
                f"{table_count} table(s) with {table_cells_text} filled cells. Cells get read one at a time, which can scramble a skills grid or split a job from its dates.")

    # Headers and footers
    header_text = []
    for n in names:
        if re.match(r"word/(header|footer)\d*\.xml$", n):
            t = _text_of(ET.fromstring(z.read(n))).strip()
            if t:
                header_text.append(t)
    joined = " ".join(header_text)
    info["header_footer_text"] = joined or None
    if joined:
        holds_contact = bool(EMAIL_RE.search(joined) or PHONE_RE.search(joined))
        if holds_contact and not EMAIL_RE.search(text):
            problem(problems, "critical", "contact_in_header",
                    "Your email or phone is only in the page header or footer. Many systems skip those, so your profile could end up with no way to contact you.")
        elif holds_contact:
            problem(problems, "minor", "header_content",
                    "Contact details also sit in the page header. Fine, since they're in the body too.")
        else:
            problem(problems, "minor", "header_content",
                    f"Text in the page header or footer may be dropped: \"{joined[:80]}\"")

    # Images
    images = [n for n in names if n.startswith("word/media/")]
    if images:
        problem(problems, "minor", "images",
                f"{len(images)} image(s). Any words inside an image can't be read. A small logo or photo is harmless; a skills chart is not.")

    # Fonts
    fonts = set()
    for rf in doc.iter(W + "rFonts"):
        for attr in ("ascii", "hAnsi"):
            v = rf.get(W + attr)
            if v:
                fonts.add(v)
    icon = [f for f in fonts if any(k in f.lower() for k in ICON_FONTS)]
    if icon:
        problem(problems, "major", "icon_fonts",
                f"Icon fonts in use ({', '.join(sorted(icon))}). Symbols for phone, email and so on can come out as junk characters.")
    info["fonts"] = sorted(fonts)

    # Page count from Word's own stats, when present
    pages = None
    if "docProps/app.xml" in names:
        m = re.search(rb"<Pages>(\d+)</Pages>", z.read("docProps/app.xml"))
        if m:
            pages = int(m.group(1))
    info["page_count"] = pages
    info["page_count_source"] = "Word's saved stats" if pages else None
    info["bullet_count"] = bullets
    return text, info


# ---------------------------------------------------------------- pdf

def read_pdf(path, problems):
    info = {"file_type": "pdf"}
    text = None
    try:
        import pdfplumber  # type: ignore
        with pdfplumber.open(path) as pdf:
            info["page_count"] = len(pdf.pages)
            info["page_count_source"] = "PDF"
            pages_text = []
            two_col_pages = 0
            for page in pdf.pages:
                pages_text.append(page.extract_text() or "")
                words = page.extract_words()
                if len(words) > 40:
                    mid = page.width / 2
                    left = sum(1 for w in words if w["x1"] < mid - 10)
                    right = sum(1 for w in words if w["x0"] > mid + 10)
                    if left > 15 and right > 15 and min(left, right) / max(left, right) > 0.35:
                        two_col_pages += 1
                if page.images:
                    info["images"] = info.get("images", 0) + len(page.images)
            text = "\n".join(pages_text)
            if two_col_pages:
                problem(problems, "major", "columns",
                        f"{two_col_pages} page(s) look like two columns. A parser may read straight across and mix them.")
            if info.get("images"):
                problem(problems, "minor", "images",
                        f"{info['images']} image(s). Words inside images can't be read.")
    except ImportError:
        try:
            import pypdf  # type: ignore
            reader = pypdf.PdfReader(path)
            info["page_count"] = len(reader.pages)
            info["page_count_source"] = "PDF"
            text = "\n".join((p.extract_text() or "") for p in reader.pages)
        except ImportError:
            problem(problems, "info", "no_pdf_reader",
                    "No PDF library is installed here (pypdf or pdfplumber), so this script can't read the PDF. Read it directly and check the list in ats_checks.md by hand.")
            info["unreadable_here"] = True
            return "", info
    if text is not None and len(text.strip()) < 100:
        problem(problems, "critical", "no_text_layer",
                "Almost no text could be pulled out. This is probably a scan or an image, which reads as an empty resume. Export it again from a word processor.")
    return text or "", info


# ---------------------------------------------------------------- analysis

def find_sections(lines):
    found, odd = [], []
    for ln in lines:
        s = ln.strip().rstrip(":").strip()
        if not s or len(s) > 40 or len(s.split()) > 5:
            continue
        key = re.sub(r"[^a-z ]", "", s.lower()).strip()
        if key in STANDARD_SECTIONS:
            found.append((s, STANDARD_SECTIONS[key]))
        elif (s.isupper() and len(s) >= 5 and ln != lines[0] and len(s.split()) <= 4
              and not EMAIL_RE.search(s) and not DATE_RANGE_RE.search(s)
              and not re.search(r"[\d(),]", s)):
            odd.append(s)
    return found, odd


def analyze(text, info, problems):
    lines = [ln for ln in text.splitlines()]
    nonblank = [ln.strip() for ln in lines if ln.strip()]
    words = len(text.split())
    fields = {}

    fields["name_guess"] = nonblank[0] if nonblank else None
    em = EMAIL_RE.search(text)
    fields["email"] = em.group(0) if em else None
    phone = PHONE_RE.search(text)
    fields["phone"] = phone.group(0).strip() if phone else None
    li = LINKEDIN_RE.search(text)
    fields["linkedin"] = li.group(0) if li else None
    ranges = [m.group(0) for m in DATE_RANGE_RE.finditer(text)]
    fields["date_ranges"] = ranges

    found, odd = find_sections(nonblank)
    fields["sections_found"] = [f"{raw} → {std}" for raw, std in found]

    # A date range usually sits on the employer line or the title line. Take that
    # line and the one after it; only reach back a line when the date stands alone.
    entries = []
    for i, ln in enumerate(nonblank):
        if DATE_RANGE_RE.search(ln):
            rest = DATE_RANGE_RE.sub("", ln).strip(" |,\t")
            ctx = [ln]
            if not rest and i > 0:
                ctx.insert(0, nonblank[i - 1])
            if i + 1 < len(nonblank) and not DATE_RANGE_RE.search(nonblank[i + 1]):
                ctx.append(nonblank[i + 1])
            entries.append(" | ".join(x.replace("\t", "  ") for x in ctx)[:160])
        if len(entries) >= 4:
            break
    fields["job_entries_guess"] = entries

    # Does a "N years" claim match the dates?
    number_words = {"three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
             "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15, "twenty": 20}
    claim = re.search(r"\b(\d{1,2}|" + "|".join(number_words) + r")\+?\s+years\b", " ".join(nonblank[:8]), re.I)
    years = [int(y) for y in re.findall(r"\b(19[6-9]\d|20[0-4]\d)\b", " ".join(ranges))]
    if claim and years:
        n = claim.group(1).lower()
        n = int(n) if n.isdigit() else number_words[n]
        import datetime as _dt
        span = _dt.date.today().year - min(years)
        if abs(span - n) >= 2:
            problem(problems, "minor", "years_claim",
                    f"The top of the resume says \"{claim.group(0)}\", but the dates go back {span} years. "
                    "If the claim covers only part of the history (one field, say), make that clear, or recruiters will notice the mismatch.")

    header_flagged = any(p["code"] == "contact_in_header" for p in problems)
    if not fields["email"] and not header_flagged:
        problem(problems, "critical", "no_email",
                "No email address was found in the text a parser reads.")
    if not fields["phone"] and not header_flagged:
        problem(problems, "major", "no_phone",
                "No phone number was found in the text a parser reads.")
    if fields["name_guess"] and (EMAIL_RE.search(fields["name_guess"]) or len(fields["name_guess"].split()) > 5):
        problem(problems, "major", "name_not_first",
                f"The first line isn't clearly a name (\"{fields['name_guess'][:60]}\"). Systems often take the first line as your name.")
    std = {s for _, s in found}
    if "Experience" not in std:
        problem(problems, "major", "no_experience_heading",
                "No standard Experience heading was found, so a parser may not know where your work history starts.")
    if "Education" not in std:
        problem(problems, "minor", "no_education_heading",
                "No standard Education heading was found.")
    if odd:
        problem(problems, "minor", "unusual_headings",
                f"Headings a parser may not recognize: {', '.join(odd[:6])}. Standard names like Experience, Education and Skills are safest.")
    if not ranges:
        problem(problems, "major", "no_dates",
                "No date ranges were found. Without them a system can't work out your years of experience.")
    else:
        styles = set()
        for r in ranges:
            if re.search(MONTH, r, re.I):
                styles.add("month name")
            elif "/" in r:
                styles.add("numeric")
            else:
                styles.add("year only")
        if len(styles) > 1:
            problem(problems, "minor", "mixed_date_formats",
                    f"Dates use more than one format ({', '.join(sorted(styles))}). Pick one and use it everywhere.")
        if styles == {"year only"}:
            problem(problems, "minor", "year_only_dates",
                    "Dates show years only. Some systems count that as January to January, which can shrink your experience.")

    info["page_estimate"] = max(1, round(words / 550 + 0.2)) if words else None
    pages = info.get("page_count")
    if not pages and words:
        pages = info["page_estimate"]
        info["page_count"] = pages
        info["page_count_source"] = "estimate from word count"
    if pages and pages > 2:
        problem(problems, "major", "length",
                f"{pages} pages. Unless the role is very senior or academic, two is the limit and one is better under ten years.")
    if words and words < 150:
        problem(problems, "major", "very_short",
                f"Only {words} words were read. Either the resume is very thin or much of it isn't readable.")

    odd_chars = len(re.findall("[\\uf000-\\uf8ff\\ufffd]", text))
    if odd_chars:
        problem(problems, "major", "junk_characters",
                f"{odd_chars} unreadable character(s), usually from icon fonts or symbols. They show up as boxes or junk in the parsed profile.")

    info["word_count"] = words
    return fields


SEVERITY_COST = {"critical": 20, "major": 10, "minor": 3, "info": 0}


def score(problems):
    s = 100 - sum(SEVERITY_COST.get(p["severity"], 0) for p in problems)
    return max(0, min(100, s))


def main():
    ap = argparse.ArgumentParser(description="Show what an applicant tracking system is likely to read from a resume.")
    ap.add_argument("resume", help=".docx, .pdf, .txt or .md file")
    ap.add_argument("--json", action="store_true", help="print machine readable JSON")
    args = ap.parse_args()

    problems = []
    path = args.resume
    low = path.lower()
    if low.endswith(".docx"):
        text, info = read_docx(path, problems)
    elif low.endswith(".pdf"):
        text, info = read_pdf(path, problems)
    elif low.endswith(".doc"):
        print("This is an old .doc file. Save it as .docx or PDF first; many systems can't read .doc.")
        sys.exit(1)
    else:
        with open(path, encoding="utf-8", errors="replace") as f:
            text = f.read()
        info = {"file_type": "text"}

    fields = analyze(text, info, problems) if text else {}
    order = {"critical": 0, "major": 1, "minor": 2, "info": 3}
    problems.sort(key=lambda p: order.get(p["severity"], 9))
    result = {
        "file": path,
        **info,
        "parse_score": score(problems) if text else None,
        "fields": fields,
        "problems": problems,
        "parser_view": text,
    }

    if args.json:
        print(json.dumps(result, indent=2, ensure_ascii=False))
        return

    if info.get("unreadable_here"):
        print(problems[0]["detail"])
        return

    print(f"Parse score: {result['parse_score']}/100" if text else "Parse score: not available")
    print(f"File type: {info.get('file_type')}   Words: {info.get('word_count', 0)}   "
          f"Pages: {info.get('page_count')} ({info.get('page_count_source')})   "
          f"Page estimate (same method for every file): {info.get('page_estimate')}")
    print("\nWhat a system likely picks up:")
    for k in ("name_guess", "email", "phone", "linkedin"):
        print(f"  {k.replace('_', ' ')}: {fields.get(k)}")
    print(f"  sections: {', '.join(fields.get('sections_found', [])) or 'none found'}")
    if info.get("header_footer_text"):
        print(f"  page header or footer (often skipped): {info['header_footer_text']}")
    print(f"  date ranges: {', '.join(fields.get('date_ranges', [])) or 'none found'}")
    for e in fields.get("job_entries_guess", []):
        print(f"  job entry: {e}")
    print("\nProblems:")
    if not problems:
        print("  none found")
    for p in problems:
        print(f"  [{p['severity']}] {p['code']}: {p['detail']}")
    print("\nText in the order a parser reads it:\n")
    print(text)


if __name__ == "__main__":
    main()
