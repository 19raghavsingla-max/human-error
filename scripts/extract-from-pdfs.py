"""Extract approved front cover artwork and verbatim manuscript data from PDFs.

Usage (requires pymupdf and pillow via uv):
    uv run --with pymupdf --with pillow python scripts/extract-from-pdfs.py \
        --cover <path-to-cover-pdf> --interior <path-to-interior-pdf>

Outputs:
    - src/assets/cover-front.webp        (high-res front cover, 6x9 in trim)
    - src/assets/cover-front-sm.webp     (mobile/thumbnail front cover)
    - public/og-cover.jpg                (Open Graph sharing image, 1200x630)
    - private-manuscript/manuscript.json (GITIGNORED: full 115-chapter text)
    - src/data/catalog.json              (PUBLIC: metadata, part intros, chapter index,
                                          7 verified references, verified author bio)
"""

from __future__ import annotations

import argparse
import json
import math
import re
from pathlib import Path
from typing import Any

import fitz  # pymupdf
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent

PART_PAGES = {
    1: (9, "The Stories We Live Inside"),
    2: (83, "The Lives We Construct"),
    3: (161, "The World Between Us"),
    4: (215, "The Cost of Becoming"),
    5: (264, "The Stories That Govern Us"),
    6: (308, "What Remains"),
}

PART_RANGES = [
    (1, 1, 20),
    (2, 21, 44),
    (3, 45, 60),
    (4, 61, 83),
    (5, 84, 105),
    (6, 106, 115),
]


def part_for_chapter(ch_num: int) -> int:
    for p, start, end in PART_RANGES:
        if start <= ch_num <= end:
            return p
    raise ValueError(f"Chapter out of range: {ch_num}")


def extract_cover(cover_pdf: Path) -> None:
    doc = fitz.open(cover_pdf)
    page = doc[0]
    rect = page.rect
    w_pt, h_pt = rect.width, rect.height
    print(f"Cover PDF dimensions: {w_pt:.2f} x {h_pt:.2f} pt ({w_pt/72:.3f} x {h_pt/72:.3f} in)")

    bleed_pt = 0.125 * 72
    front_w_pt = 6.0 * 72
    front_h_pt = 9.0 * 72

    x1 = w_pt - bleed_pt
    x0 = x1 - front_w_pt
    y0 = bleed_pt
    y1 = min(h_pt - bleed_pt, y0 + front_h_pt)

    # Render slightly inset from left edge to guarantee zero black spine seam
    clip = fitz.Rect(x0 + 2.0, y0, x1 - 0.5, y1)
    zoom = 2.5
    pix = page.get_pixmap(clip=clip, matrix=fitz.Matrix(zoom, zoom), alpha=False)

    img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)

    assets_dir = ROOT / "src" / "assets"
    public_dir = ROOT / "public"
    assets_dir.mkdir(parents=True, exist_ok=True)
    public_dir.mkdir(parents=True, exist_ok=True)

    full = img.resize((900, 1350), Image.Resampling.LANCZOS)
    full.save(assets_dir / "cover-front.webp", "WEBP", quality=88, method=6)

    sm = img.resize((480, 720), Image.Resampling.LANCZOS)
    sm.save(assets_dir / "cover-front-sm.webp", "WEBP", quality=85, method=6)

    # Open Graph sharing image (1200x630)
    bg_blur = full.resize((1200, 1800), Image.Resampling.LANCZOS).crop((0, 520, 1200, 1150))
    bg_blur = bg_blur.filter(ImageFilter.GaussianBlur(radius=36))
    dark_overlay = Image.new("RGBA", (1200, 630), (10, 11, 13, 218))
    og_rgba = bg_blur.convert("RGBA")
    og_rgba.alpha_composite(dark_overlay)

    cover_og_h = 540
    cover_og_w = int(cover_og_h * (full.width / full.height))
    cover_og = full.resize((cover_og_w, cover_og_h), Image.Resampling.LANCZOS)
    og_rgba.paste(cover_og, (420, (630 - cover_og_h) // 2))

    draw = ImageDraw.Draw(og_rgba)
    draw.rectangle([386, 175, 389, 455], fill=(168, 56, 44, 220))
    og_rgba.convert("RGB").save(public_dir / "og-cover.jpg", "JPEG", quality=88, optimize=True)

    print(f"Saved cover-front.webp ({full.size}), cover-front-sm.webp ({sm.size}), og-cover.jpg (1200x630)")
    doc.close()


def clean_text(s: str) -> str:
    s = s.replace("\u00ad", "")
    s = s.replace("\u200b", "")
    s = re.sub(r"[ \t]+", " ", s)
    return s.strip()


def extract_page_blocks(page: fitz.Page) -> list[dict[str, Any]]:
    data = page.get_text("dict")
    page_h = page.rect.height
    blocks_out: list[dict[str, Any]] = []

    for b in data.get("blocks", []):
        if b.get("type") != 0:
            continue
        x0, y0, x1, y1 = b["bbox"]
        if y1 < 62 or y0 > page_h - 62:
            continue

        lines = b.get("lines", [])
        if not lines:
            continue

        raw_parts: list[tuple[str, bool, bool, float]] = []
        max_size = 0.0
        all_italic = True
        non_ws_seen = False

        for line_idx, line in enumerate(lines):
            if line_idx > 0:
                raw_parts.append((" ", False, False, 0.0))
            for span in line.get("spans", []):
                t = span.get("text", "")
                if not t:
                    continue
                flags = span.get("flags", 0)
                is_italic = bool(flags & 2) or ("Italic" in span.get("font", ""))
                is_super = bool(flags & 1) or (span.get("size", 11) < 8.5 and t.strip().isdigit())
                size = float(span.get("size", 10.5))
                if t.strip():
                    non_ws_seen = True
                    max_size = max(max_size, size)
                    if not is_italic and not is_super:
                        all_italic = False
                raw_parts.append((t, is_italic, is_super, size))

        if not non_ws_seen:
            continue

        merged: list[dict[str, Any]] = []
        for t, it, sup, _ in raw_parts:
            if not t:
                continue
            if merged and merged[-1]["italic"] == it and merged[-1]["sup"] == sup:
                merged[-1]["text"] += t
            else:
                merged.append({"text": t, "italic": it, "sup": sup})

        plain = clean_text("".join(seg["text"] for seg in merged))
        if not plain or plain == "HUMAN ERROR · RAGHAV SINGLA":
            continue

        rich_parts: list[str] = []
        for seg in merged:
            txt = seg["text"]
            if seg["sup"] and txt.strip().isdigit():
                rich_parts.append(f"[^{txt.strip()}]")
            elif seg["italic"] and txt.strip():
                lead = txt[: len(txt) - len(txt.lstrip())]
                trail = txt[len(txt.rstrip()) :]
                core = txt.strip()
                rich_parts.append(f"{lead}*{core}*{trail}")
            else:
                rich_parts.append(txt)
        rich = clean_text("".join(rich_parts))
        rich = re.sub(r"\*\s+\*", " ", rich)
        rich = re.sub(r"([a-zA-Z])\u2010\s+([a-zA-Z])", r"\1\2", rich)

        blocks_out.append({
            "x0": round(x0, 1),
            "y0": round(y0, 1),
            "y1": round(y1, 1),
            "maxSize": round(max_size, 1),
            "allItalic": all_italic,
            "plain": plain,
            "rich": rich,
        })

    return blocks_out


def extract_interior(interior_pdf: Path) -> None:
    doc = fitz.open(interior_pdf)
    total_pages = len(doc)
    print(f"Interior PDF pages: {total_pages}")

    note_blocks = extract_page_blocks(doc[3])
    note_paragraphs = [
        b["plain"]
        for b in note_blocks
        if b["plain"].replace(" ", "").upper() != "ANOTEBEFOREREADING"
    ]

    parts_meta: list[dict[str, Any]] = []
    for p_num, (p_page, p_title) in PART_PAGES.items():
        p_blocks = extract_page_blocks(doc[p_page - 1])
        intro_paras = [b["plain"] for b in p_blocks if b["allItalic"] and len(b["plain"]) > 40]
        intro_text = " ".join(intro_paras)
        if not intro_text:
            candidates = [b["plain"] for b in p_blocks if len(b["plain"]) > 60]
            intro_text = " ".join(candidates)
        ch_start, ch_end = next((s, e) for pn, s, e in PART_RANGES if pn == p_num)
        parts_meta.append({
            "number": p_num,
            "title": p_title,
            "pageStart": p_page,
            "chapterStart": ch_start,
            "chapterEnd": ch_end,
            "intro": intro_text,
        })

    part_page_set = {pg for pg, _ in PART_PAGES.values()}
    chapters: list[dict[str, Any]] = []
    current: dict[str, Any] | None = None
    chapter_label_re = re.compile(r"^C\s*H\s*A\s*P\s*T\s*E\s*R\s+(\d+(?:\s*\d+)*)$", re.IGNORECASE)

    def finalize_chapter(ch: dict[str, Any]) -> None:
        while ch["paragraphs"] and ch["paragraphs"][-1].strip() in {"—", "-", "–"}:
            ch["paragraphs"].pop()
        cleaned = [clean_text(p) for p in ch["paragraphs"] if clean_text(p) not in {"", "—", "–"}]
        ch["paragraphs"] = cleaned
        plain_all = " ".join(re.sub(r"\[\^\d+\]|\*", "", p) for p in cleaned)
        wc = len(plain_all.split())
        ch["wordCount"] = wc
        ch["readingMinutes"] = max(2, math.ceil(wc / 220))
        ch["openingLine"] = re.sub(r"\[\^\d+\]|\*", "", cleaned[0]) if cleaned else ""

    for page_num in range(10, 329):
        if page_num in part_page_set:
            continue
        blocks = extract_page_blocks(doc[page_num - 1])
        i = 0
        while i < len(blocks):
            b = blocks[i]
            plain = b["plain"]
            compact = plain.replace(" ", "")

            m = chapter_label_re.match(plain) or re.match(r"^CHAPTER(\d+)$", compact, re.IGNORECASE)
            if m and b["maxSize"] < 14:
                ch_num = int(re.sub(r"\s+", "", m.group(1)))
                if 1 <= ch_num <= 115 and (current is None or ch_num == current["number"] + 1):
                    if current is not None:
                        finalize_chapter(current)
                        chapters.append(current)
                    title_text = ""
                    if i + 1 < len(blocks):
                        title_text = blocks[i + 1]["plain"]
                        i += 1
                    current = {
                        "number": ch_num,
                        "partNumber": part_for_chapter(ch_num),
                        "title": title_text,
                        "pageStart": page_num,
                        "paragraphs": [],
                    }
                    i += 1
                    continue

            if plain in {"—", "–", "-"}:
                i += 1
                continue

            if current is not None:
                rich_txt = b["rich"]
                if (
                    current["paragraphs"]
                    and len(current["paragraphs"][-1]) > 40
                    and not re.search(r"[.?!:…'\"”’—]$", current["paragraphs"][-1].rstrip())
                    and plain
                    and plain[0].islower()
                ):
                    current["paragraphs"][-1] = f"{current['paragraphs'][-1]} {rich_txt}"
                else:
                    current["paragraphs"].append(rich_txt)
            i += 1

    if current is not None:
        finalize_chapter(current)
        chapters.append(current)

    print(f"Extracted {len(chapters)} chapters (expected 115).")
    if len(chapters) != 115:
        nums = [c["number"] for c in chapters]
        missing = sorted(set(range(1, 116)) - set(nums))
        print(f"WARNING missing chapters: {missing}")

    bio_blocks = extract_page_blocks(doc[329])
    bio_paras = [b["plain"] for b in bio_blocks if b["plain"].replace(" ", "").upper() != "ABOUTTHEAUTHOR"]
    about_author = " ".join(bio_paras)

    references = [
        {
            "number": 1,
            "chapter": 3,
            "topic": "Identity-Protective Reasoning",
            "citation": "Kahan, Dan M. 2013. “Ideology, Motivated Reasoning, and Cognitive Reflection.” Judgment and Decision Making 8 (4): 407–424.",
            "year": 2013,
            "authors": "Kahan, Dan M.",
            "workTitle": "Ideology, Motivated Reasoning, and Cognitive Reflection",
            "venue": "Judgment and Decision Making 8 (4): 407–424",
            "verifiedUrl": "https://doi.org/10.1017/S1930297500005271",
        },
        {
            "number": 2,
            "chapter": 4,
            "topic": "Cognitive Dissonance",
            "citation": "Festinger, Leon. 1957. A Theory of Cognitive Dissonance. Stanford, CA: Stanford University Press.",
            "year": 1957,
            "authors": "Festinger, Leon",
            "workTitle": "A Theory of Cognitive Dissonance",
            "venue": "Stanford, CA: Stanford University Press",
            "verifiedUrl": None,
        },
        {
            "number": 3,
            "chapter": 4,
            "topic": "Empirical Belief Revision",
            "citation": "Anglin, Stephanie M. 2019. “Do Beliefs Yield to Evidence? Examining Belief Perseverance vs. Change in Response to Congruent Empirical Findings.” Journal of Experimental Social Psychology 82: 176–199.",
            "year": 2019,
            "authors": "Anglin, Stephanie M.",
            "workTitle": "Do Beliefs Yield to Evidence? Examining Belief Perseverance vs. Change in Response to Congruent Empirical Findings",
            "venue": "Journal of Experimental Social Psychology 82: 176–199",
            "verifiedUrl": "https://doi.org/10.1016/j.jesp.2019.02.004",
        },
        {
            "number": 4,
            "chapter": 5,
            "topic": "Fallibilism",
            "citation": "Peirce, Charles Sanders. 1931–1958. Collected Papers of Charles Sanders Peirce. Edited by Charles Hartshorne, Paul Weiss, and Arthur W. Burks. Cambridge, MA: Harvard University Press.",
            "year": 1931,
            "authors": "Peirce, Charles Sanders",
            "workTitle": "Collected Papers of Charles Sanders Peirce",
            "venue": "Edited by Charles Hartshorne, Paul Weiss, and Arthur W. Burks. Cambridge, MA: Harvard University Press",
            "verifiedUrl": None,
        },
        {
            "number": 5,
            "chapter": 7,
            "topic": "Testimonial Injustice",
            "citation": "Fricker, Miranda. 2007. Epistemic Injustice: Power and the Ethics of Knowing. Oxford: Oxford University Press.",
            "year": 2007,
            "authors": "Fricker, Miranda",
            "workTitle": "Epistemic Injustice: Power and the Ethics of Knowing",
            "venue": "Oxford: Oxford University Press",
            "verifiedUrl": "https://doi.org/10.1093/acprof:oso/9780198237907.001.0001",
        },
        {
            "number": 6,
            "chapter": 14,
            "topic": "Social Categorisation",
            "citation": "Tajfel, Henri, and John C. Turner. 1979. “An Integrative Theory of Intergroup Conflict.” In The Social Psychology of Intergroup Relations, edited by William G. Austin and Stephen Worchel, 33–47. Monterey, CA: Brooks/Cole.",
            "year": 1979,
            "authors": "Tajfel, Henri, and John C. Turner",
            "workTitle": "An Integrative Theory of Intergroup Conflict",
            "venue": "In The Social Psychology of Intergroup Relations, edited by William G. Austin and Stephen Worchel, 33–47. Monterey, CA: Brooks/Cole",
            "verifiedUrl": None,
        },
        {
            "number": 7,
            "chapter": 16,
            "topic": "Descriptive and Injunctive Norms",
            "citation": "Cialdini, Robert B., Raymond R. Reno, and Carl A. Kallgren. 1990. “A Focus Theory of Normative Conduct: Recycling the Concept of Norms to Reduce Littering in Public Places.” Journal of Personality and Social Psychology 58 (6): 1015–1026.",
            "year": 1990,
            "authors": "Cialdini, Robert B., Raymond R. Reno, and Carl A. Kallgren",
            "workTitle": "A Focus Theory of Normative Conduct: Recycling the Concept of Norms to Reduce Littering in Public Places",
            "venue": "Journal of Personality and Social Psychology 58 (6): 1015–1026",
            "verifiedUrl": "https://doi.org/10.1037/0022-3514.58.6.1015",
        },
    ]

    total_words = sum(c["wordCount"] for c in chapters)
    print(f"Total words across chapters: {total_words:,}")

    private_dir = ROOT / "private-manuscript"
    private_dir.mkdir(parents=True, exist_ok=True)
    manuscript_payload = {
        "title": "HUMAN ERROR",
        "subtitle": "Philosophical Nonfiction",
        "author": "Raghav Singla",
        "edition": "Final Printer-Ready Interior (v5.0)",
        "copyright": "© 2026 Raghav Singla. All rights reserved.",
        "printSpec": "6 × 9 in (152.4 × 228.6 mm)",
        "totalPages": total_pages,
        "totalParts": 6,
        "totalChapters": len(chapters),
        "totalWords": total_words,
        "noteBeforeReading": note_paragraphs,
        "parts": parts_meta,
        "chapters": chapters,
        "references": references,
        "aboutAuthor": about_author,
    }
    (private_dir / "manuscript.json").write_text(
        json.dumps(manuscript_payload, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    data_dir = ROOT / "src" / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    catalog_payload = {
        "title": "HUMAN ERROR",
        "subtitle": "Philosophical Nonfiction",
        "author": "Raghav Singla",
        "edition": "Final Proof Edition · v5.0",
        "copyright": "© 2026 Raghav Singla. All rights reserved.",
        "printSpec": "6 × 9 in trim · 152.4 × 228.6 mm · 330 pages",
        "totalPages": total_pages,
        "totalParts": 6,
        "totalChapters": len(chapters),
        "totalWords": total_words,
        "epigraph": "The mind is the instrument through which reality is understood—and sometimes one of the obstacles to understanding it.",
        "backCoverDescription": [
            "Across six parts and one hundred fifteen chapters, HUMAN ERROR examines the quiet fractures between what happens, what we remember, and what we come to believe. It investigates how memory revises shared history, how unspoken expectations reshape intimacy, how ambition turns comparison into a measure of worth, and how both individuals and institutions defend certainties that no longer survive scrutiny.",
            "Written without polemic or easy consolation, this inquiry asks a harder question than whether we are right: how much of our reality is discovered, and how much is constructed to protect the observer?",
        ],
        "noteBeforeReading": note_paragraphs,
        "parts": parts_meta,
        "chapters": [
            {
                "number": c["number"],
                "partNumber": c["partNumber"],
                "title": c["title"],
                "pageStart": c["pageStart"],
                "wordCount": c["wordCount"],
                "readingMinutes": c["readingMinutes"],
            }
            for c in chapters
        ],
        "references": references,
        "aboutAuthor": about_author,
    }
    (data_dir / "catalog.json").write_text(
        json.dumps(catalog_payload, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    doc.close()
    print("Wrote private-manuscript/manuscript.json and src/data/catalog.json")


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract HUMAN ERROR assets from PDFs.")
    parser.add_argument("--cover", required=True, type=Path)
    parser.add_argument("--interior", required=True, type=Path)
    args = parser.parse_args()
    extract_cover(args.cover)
    extract_interior(args.interior)


if __name__ == "__main__":
    main()
