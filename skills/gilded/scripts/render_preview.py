#!/usr/bin/env python3
"""Turn a .pptx into slide images (and a PDF) so you can look at the result.

Usage:
    python render_preview.py deck.pptx            # writes deck-preview/ with slide PNGs and sheet.png
    python render_preview.py deck.pptx --pdf      # also writes deck.pdf next to the deck

It uses LibreOffice when it is installed (it is in Claude.ai's sandbox), and Keynote on a Mac
when LibreOffice is missing. Needs Pillow for the contact sheet.
"""
import argparse
import glob
import os
import platform
import shutil
import subprocess
import sys
import tempfile

try:
    from PIL import Image, ImageDraw
except ImportError:
    Image = None


def soffice_bin():
    for name in ("soffice", "libreoffice"):
        p = shutil.which(name)
        if p:
            return p
    mac = "/Applications/LibreOffice.app/Contents/MacOS/soffice"
    return mac if os.path.exists(mac) else None


def with_libreoffice(pptx, outdir):
    sof = soffice_bin()
    if not sof:
        return None
    profile = tempfile.mkdtemp(prefix="lo-profile-")
    subprocess.run([sof, f"-env:UserInstallation=file://{profile}", "--headless", "--convert-to", "pdf",
                    "--outdir", outdir, pptx], check=True, timeout=300,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    pdf = os.path.join(outdir, os.path.splitext(os.path.basename(pptx))[0] + ".pdf")
    if not os.path.exists(pdf):
        return None
    pngs = pdf_to_pngs(pdf, outdir)
    return pdf, pngs


def pdf_to_pngs(pdf, outdir):
    if shutil.which("pdftoppm"):
        subprocess.run(["pdftoppm", "-png", "-r", "60", pdf, os.path.join(outdir, "slide")], check=True)
        return sorted(glob.glob(os.path.join(outdir, "slide*.png")))
    try:
        import fitz  # PyMuPDF
    except ImportError:
        return []
    out = []
    doc = fitz.open(pdf)
    for i, page in enumerate(doc):
        p = os.path.join(outdir, f"slide-{i + 1:02d}.png")
        page.get_pixmap(dpi=60).save(p)
        out.append(p)
    return out


def strip_notes(pptx, outdir):
    import zipfile
    import re
    out = os.path.join(os.path.abspath(outdir), "preview-" + os.path.basename(pptx))
    with zipfile.ZipFile(pptx) as zin, zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zout:
        for it in zin.infolist():
            name = it.filename
            if name.startswith("ppt/notesSlides/"):
                continue
            data = zin.read(name)
            if name.startswith("ppt/slides/_rels/"):
                data = re.sub(rb'<Relationship[^>]*notesSlide[^>]*/>', b"", data)
            elif name == "[Content_Types].xml":
                data = re.sub(rb'<Override PartName="/ppt/notesSlides/[^>]*/>', b"", data)
            zout.writestr(it, data)
    return out


def with_keynote(pptx, outdir, want_pdf):
    if platform.system() != "Darwin":
        return None
    have = subprocess.run(["osascript", "-e", 'id of application "Keynote"'], capture_output=True)
    if have.returncode != 0:
        return None
    # Keynote on some Macs refuses any .pptx that has speaker notes, so preview a copy without them.
    src = strip_notes(os.path.abspath(pptx), outdir)
    imgdir = os.path.abspath(os.path.join(outdir, "keynote"))
    os.makedirs(imgdir, exist_ok=True)
    pdf = os.path.abspath(os.path.join(outdir, os.path.splitext(os.path.basename(pptx))[0] + ".pdf"))
    pdf_line = f'export d to POSIX file "{pdf}" as PDF' if want_pdf else ""
    name = os.path.splitext(os.path.basename(src))[0]
    # Opening through Launch Services is more reliable than asking Keynote over AppleScript.
    subprocess.run(["open", "-g", "-b", "com.apple.Keynote", src], check=True)
    import time
    for _ in range(120):
        out = subprocess.run(["osascript", "-e", 'tell application id "com.apple.Keynote" to get name of documents'],
                             capture_output=True, text=True).stdout
        if name in out:
            break
        time.sleep(1)
    else:
        print("Keynote did not open the deck. Open it in Keynote by hand to see what it says.")
        return None
    script = f'''
    tell application id "com.apple.Keynote"
        set d to (first document whose name starts with "{name}")
        export d to POSIX file "{imgdir}" as slide images with properties {{image format:PNG}}
        {pdf_line}
        close d saving no
    end tell
    '''
    subprocess.run(["osascript", "-e", script], check=True, timeout=600)
    pngs = sorted(glob.glob(os.path.join(imgdir, "*.png")))
    return (pdf if want_pdf else None), pngs


def contact_sheet(pngs, path, cols=3, width=560):
    if Image is None or not pngs:
        return None
    ims = [Image.open(p).convert("RGB") for p in pngs]
    h = int(width * ims[0].size[1] / ims[0].size[0])
    pad = 18
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (width + pad) + pad, rows * (h + pad + 22) + pad), (226, 228, 232))
    d = ImageDraw.Draw(sheet)
    for i, im in enumerate(ims):
        r, c = divmod(i, cols)
        x, y = pad + c * (width + pad), pad + r * (h + pad + 22)
        sheet.paste(im.resize((width, h)), (x, y + 22))
        d.text((x, y + 4), f"{i + 1}", fill=(80, 84, 92))
    sheet.save(path)
    return path


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pptx")
    ap.add_argument("--out", help="folder for the images (default: <deck>-preview)")
    ap.add_argument("--pdf", action="store_true", help="also save a PDF next to the deck")
    a = ap.parse_args()
    outdir = a.out or os.path.splitext(a.pptx)[0] + "-preview"
    os.makedirs(outdir, exist_ok=True)
    res = with_libreoffice(a.pptx, outdir)
    if res is None:
        res = with_keynote(a.pptx, outdir, a.pdf)
    if res is None:
        sys.exit("No renderer found. Install LibreOffice (free) or open the deck in PowerPoint, Keynote or "
                 "Google Slides to look at it.")
    pdf, pngs = res
    if a.pdf and pdf:
        final = os.path.splitext(a.pptx)[0] + ".pdf"
        if os.path.abspath(pdf) != os.path.abspath(final):
            shutil.copy(pdf, final)
        print("PDF:", final)
    sheet = contact_sheet(pngs, os.path.join(outdir, "sheet.png"))
    print(f"{len(pngs)} slide images in {outdir}")
    if sheet:
        print("Contact sheet:", sheet)


if __name__ == "__main__":
    main()
