# pipeline/pdf_generator.py
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor
from reportlab.lib import colors
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer,
                                 Table, TableStyle, KeepTogether)
from reportlab.graphics.shapes import Drawing
from reportlab.graphics.charts.spider import SpiderChart
from datetime import datetime
import io

from database import supabase

# ── Design tokens ──────────────────────────────────────────────────
BLUE        = HexColor("#2563EB")   # Primary blue for headings
BLUE_DARK   = HexColor("#1E40AF")   # Darker blue for title
LIGHT_BLUE  = HexColor("#EFF6FF")   # Table row alt background
BLUE_BORDER = HexColor("#BFDBFE")   # Table grid
SLATE       = HexColor("#475569")   # Body text
SLATE_LIGHT = HexColor("#94A3B8")   # Subdued text
AMBER       = HexColor("#B45309")
RED         = HexColor("#DC2626")
GREEN_SCORE = HexColor("#16A34A")
PAGE_W      = A4[0] - 120          # Usable width (60pt left + right margins)


def _format_label(key: str) -> str:
    """Convert snake_case keys to Title Case for display."""
    return key.replace("_", " ").title()


def generate_pdf(scan_id, result, github_username, role):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        leftMargin=60, rightMargin=60,
        topMargin=50, bottomMargin=50
    )
    story = []

    # ── Cover section ───────────────────────────────────────────────
    # Title on its own line with enough space below
    story.append(Paragraph(
        "Candidate Intelligence Report",
        ParagraphStyle("Title",
            fontSize=24, textColor=BLUE_DARK,
            fontName="Helvetica-Bold",
            spaceAfter=10, leading=28)
    ))

    # Subtitle on its own line — clean separation from title
    story.append(Paragraph(
        f"@{github_username}  ·  {role.title()} Role  ·  "
        f"{datetime.today().strftime('%B %d, %Y')}",
        ParagraphStyle("Sub",
            fontSize=11, textColor=SLATE_LIGHT,
            spaceAfter=24, leading=16)
    ))

    # ── Score badge ────────────────────────────────────────────────
    score = result["overall_score"]
    if score >= 70:
        score_color = GREEN_SCORE
    elif score >= 50:
        score_color = AMBER
    else:
        score_color = RED

    story.append(Paragraph(
        f"<b>Overall Score: {score}/100</b>",
        ParagraphStyle("Score",
            fontSize=18, textColor=score_color,
            spaceAfter=4, leading=22)
    ))
    rec_label = result['hire_recommendation'].replace('_', ' ').title()
    story.append(Paragraph(
        f"Hiring Recommendation: <b>{rec_label}</b>",
        ParagraphStyle("Rec",
            fontSize=12, textColor=SLATE,
            spaceAfter=28, leading=16)
    ))

    # ── Spider / Radar chart ────────────────────────────────────────
    dims = result.get("dimensions", {})
    if dims:
        drawing = Drawing(PAGE_W, 220)
        chart = SpiderChart()
        chart.x = 80
        chart.y = 10
        chart.width = PAGE_W - 160
        chart.height = 200

        scores = [v["score"] for v in dims.values()]
        
        # We add grid scaling lines to 'data' (10, 8, 6, 4, 2) 
        # so ReportLab draws concentric polygons and rigidly scales Y-axis 0-10.
        grid_lines = [[scale] * len(scores) for scale in (10, 8, 6, 4, 2)]
        chart.data = [scores] + grid_lines

        # Clean, human-readable labels (no underscores)
        chart.labels = [_format_label(k) for k in dims.keys()]

        # Style the primary actual data chart
        chart.strands[0].strokeColor = BLUE
        chart.strands[0].fillColor = HexColor("#BFDBFE")
        chart.strands[0].strokeWidth = 2

        # Style the grid lines (transparent fill, faint stroke)
        for i in range(1, 6):
            chart.strands[i].strokeColor = HexColor("#E2E8F0")
            chart.strands[i].strokeWidth = 0.5
            chart.strands[i].fillColor = None

        chart.spokes.strokeColor = HexColor("#CBD5E1")
        chart.spokeLabels.fontName = "Helvetica"
        chart.spokeLabels.fontSize = 8
        chart.spokeLabels.fillColor = SLATE

        drawing.add(chart)
        story.append(drawing)
        story.append(Spacer(1, 20))

    # ── Score breakdown table ───────────────────────────────────────
    story.append(Paragraph(
        "Score Breakdown",
        ParagraphStyle("H2",
            fontSize=14, textColor=BLUE,
            fontName="Helvetica-Bold",
            spaceAfter=8, spaceBefore=4)
    ))

    # Use Paragraphs inside table cells so text wraps properly
    header_style = ParagraphStyle("TH",
        fontSize=9, fontName="Helvetica-Bold",
        textColor=BLUE_DARK)
    cell_style   = ParagraphStyle("TD",
        fontSize=8.5, textColor=SLATE, leading=12)
    score_style  = ParagraphStyle("TDScore",
        fontSize=8.5, textColor=SLATE,
        fontName="Helvetica-Bold", alignment=1)  # centre

    table_data = [[
        Paragraph("Criterion", header_style),
        Paragraph("Score", header_style),
        Paragraph("Evidence", header_style),
    ]]
    for key, val in dims.items():
        table_data.append([
            Paragraph(_format_label(key), cell_style),
            Paragraph(f"{val['score']}/10", score_style),
            Paragraph(val.get("reasoning", ""), cell_style),
        ])

    col_widths = [120, 48, PAGE_W - 168]
    t = Table(table_data, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND",     (0, 0), (-1, 0),  LIGHT_BLUE),
        ("TEXTCOLOR",      (0, 0), (-1, 0),  BLUE_DARK),
        ("FONTNAME",       (0, 0), (-1, 0),  "Helvetica-Bold"),
        ("FONTSIZE",       (0, 0), (-1, -1), 9),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_BLUE]),
        ("GRID",           (0, 0), (-1, -1), 0.4, BLUE_BORDER),
        ("VALIGN",         (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING",     (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING",  (0, 0), (-1, -1), 5),
        ("LEFTPADDING",    (0, 0), (-1, -1), 6),
        ("RIGHTPADDING",   (0, 0), (-1, -1), 6),
    ]))
    story.append(t)
    story.append(Spacer(1, 22))

    # ── Security flags ─────────────────────────────────────────────
    flags = result.get("role_specific_flags", {})
    critical_flags = {k: v for k, v in flags.items() if v is True}
    if critical_flags:
        flag_block = [
            Paragraph("⚠  Security / Risk Flags",
                ParagraphStyle("Warn",
                    fontSize=13, textColor=RED,
                    fontName="Helvetica-Bold", spaceAfter=6))
        ]
        for flag_name in critical_flags:
            flag_block.append(Paragraph(
                f"• {_format_label(flag_name)}",
                ParagraphStyle("Flag",
                    fontSize=10, textColor=RED,
                    leftIndent=10, spaceAfter=3)
            ))
        flag_block.append(Spacer(1, 12))
        story.append(KeepTogether(flag_block))

    # ── PR Evidence ─────────────────────────────────────────────────
    story.append(Paragraph(
        "Key Pull Request Evidence",
        ParagraphStyle("H2",
            fontSize=14, textColor=BLUE,
            fontName="Helvetica-Bold",
            spaceAfter=10)
    ))

    pr_title_style = ParagraphStyle("PR",
        fontSize=10, fontName="Helvetica-Bold",
        textColor=SLATE, spaceAfter=3, leading=14)
    pr_repo_style  = ParagraphStyle("Repo",
        fontSize=9, textColor=SLATE_LIGHT,
        spaceAfter=2, leftIndent=12)
    pr_body_style  = ParagraphStyle("PRBody",
        fontSize=9, textColor=SLATE,
        leftIndent=12, spaceAfter=4, leading=13)
    pr_tags_style  = ParagraphStyle("Tags",
        fontSize=8, textColor=BLUE,
        leftIndent=12, spaceAfter=12)

    for pr in result.get("top_prs", []):
        pr_block = [
            Paragraph(
                f"PR #{pr['pr_number']}: {pr['title']}",
                pr_title_style
            ),
            Paragraph(pr.get("repo", ""), pr_repo_style),
            Paragraph(pr.get("summary", ""), pr_body_style),
        ]
        tags = " · ".join(pr.get("signal_tags", []))
        if tags:
            pr_block.append(Paragraph(f"Signals: {tags}", pr_tags_style))
        story.append(KeepTogether(pr_block))

    # ── Recruiter summary ───────────────────────────────────────────
    story.append(Spacer(1, 6))
    story.append(Paragraph(
        "Summary for Recruiter",
        ParagraphStyle("H2",
            fontSize=14, textColor=BLUE,
            fontName="Helvetica-Bold",
            spaceAfter=8)
    ))
    story.append(Paragraph(
        result.get("recruiter_notes", ""),
        ParagraphStyle("Notes",
            fontSize=10, textColor=SLATE,
            leading=15, spaceAfter=20)
    ))

    # ── Build & upload ──────────────────────────────────────────────
    doc.build(story)
    buffer.seek(0)

    filename = f"reports/{scan_id}.pdf"
    supabase.storage.from_("reports").upload(
        filename, buffer.read(),
        file_options={"content-type": "application/pdf"}
    )

    signed = supabase.storage.from_("reports")\
        .create_signed_url(filename, 86400)
    return signed["signedURL"]