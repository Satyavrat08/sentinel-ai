"""PDF and CSV report file generation."""

import csv
import io
from datetime import datetime
from pathlib import Path
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _styles():
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle("Title", parent=base["Heading1"], fontSize=20, textColor=colors.HexColor("#00aa88"), spaceAfter=12),
        "heading": ParagraphStyle("Heading", parent=base["Heading2"], fontSize=14, textColor=colors.HexColor("#1e293b"), spaceAfter=8),
        "body": ParagraphStyle("Body", parent=base["Normal"], fontSize=10, leading=14),
        "meta": ParagraphStyle("Meta", parent=base["Normal"], fontSize=9, textColor=colors.grey),
    }


def generate_pdf(title: str, sections: list[tuple[str, str | list[list[str]]]], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(str(output_path), pagesize=A4, rightMargin=inch, leftMargin=inch, topMargin=inch, bottomMargin=inch)
    styles = _styles()
    story = []

    story.append(Paragraph("SENTINEL AI", styles["meta"]))
    story.append(Paragraph(title, styles["title"]))
    story.append(Paragraph(f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}", styles["meta"]))
    story.append(Spacer(1, 0.3 * inch))

    for heading, content in sections:
        story.append(Paragraph(heading, styles["heading"]))
        if isinstance(content, str):
            for para in content.split("\n"):
                if para.strip():
                    story.append(Paragraph(para.strip(), styles["body"]))
        elif content:
            table = Table(content, repeatRows=1)
            table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0a0e17")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.lightgrey),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]))
            story.append(table)
        story.append(Spacer(1, 0.2 * inch))

    doc.build(story)


def generate_csv(rows: list[dict[str, Any]], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if not rows:
        rows = [{"message": "No data"}]
    fieldnames: list[str] = []
    for row in rows:
        for key in row.keys():
            if key not in fieldnames:
                fieldnames.append(key)
    with open(output_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def generate_csv_bytes(rows: list[dict[str, Any]]) -> bytes:
    if not rows:
        rows = [{"message": "No data"}]
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=list(rows[0].keys()))
    writer.writeheader()
    writer.writerows(rows)
    return buf.getvalue().encode("utf-8")
