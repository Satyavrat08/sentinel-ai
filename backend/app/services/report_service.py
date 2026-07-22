from datetime import datetime, timedelta, timezone
from pathlib import Path

from bson import ObjectId
from fastapi.responses import FileResponse

from app.core.config import settings
from app.core.database import get_database
from app.models.report import ReportFormat, ReportGenerateRequest, ReportResponse, ReportType
from app.utils.pagination import paginate
from app.utils.report_generator import generate_csv, generate_pdf
from app.utils.serializers import parse_object_id


class ReportService:
    def __init__(self):
        self.output_dir = Path(settings.REPORTS_OUTPUT_DIR)

    async def generate(self, request: ReportGenerateRequest, user_id: str) -> ReportResponse:
        db = get_database()
        now = datetime.now(timezone.utc)
        content, title, rows = await self._gather_report_data(request)

        safe_title = "".join(c if c.isalnum() or c in "-_" else "_" for c in title)[:60]
        ext = request.format.value
        filename = f"{request.report_type.value}_{safe_title}_{now.strftime('%Y%m%d_%H%M%S')}.{ext}"
        file_path = self.output_dir / filename

        if request.format == ReportFormat.PDF:
            sections = self._content_to_pdf_sections(content, rows)
            generate_pdf(title, sections, file_path)
        else:
            generate_csv(rows, file_path)

        doc = {
            "report_type": request.report_type.value,
            "title": title,
            "generated_by": ObjectId(user_id),
            "date_range": {
                "start": request.date_range_start or content.get("period_start"),
                "end": request.date_range_end or content.get("period_end"),
            },
            "content": content,
            "file_path": str(file_path),
            "format": request.format.value,
            "created_at": now,
        }
        result = await db.reports.insert_one(doc)
        doc["_id"] = result.inserted_id
        return self._to_response(doc)

    async def list_reports(self, page: int = 1, page_size: int = 20) -> list[ReportResponse]:
        db = get_database()
        skip, limit = paginate(page, page_size)
        docs = await db.reports.find().sort("created_at", -1).skip(skip).limit(limit).to_list(length=limit)
        return [self._to_response(d) for d in docs]

    async def download(self, report_id: str) -> FileResponse:
        db = get_database()
        doc = await db.reports.find_one({"_id": parse_object_id(report_id)})
        if not doc or not doc.get("file_path"):
            raise ValueError("Report not found")

        path = Path(doc["file_path"])
        if not path.exists():
            raise ValueError("Report file missing")

        media = "application/pdf" if doc["format"] == "pdf" else "text/csv"
        return FileResponse(path, media_type=media, filename=path.name)

    async def _gather_report_data(self, request: ReportGenerateRequest) -> tuple[dict, str, list[dict]]:
        db = get_database()
        now = datetime.now(timezone.utc)

        if request.report_type == ReportType.INCIDENT:
            if not request.incident_id:
                raise ValueError("incident_id required for incident reports")
            incident = await db.incidents.find_one({"_id": parse_object_id(request.incident_id)})
            if not incident:
                raise ValueError("Incident not found")
            title = f"Incident Report — {incident.get('title', 'Unknown')}"
            content = {
                "incident_id": str(incident["_id"]),
                "title": incident.get("title"),
                "summary": incident.get("incident_summary"),
                "threat_classification": incident.get("threat_classification"),
                "risk_score": incident.get("risk_score"),
                "severity": incident.get("severity"),
                "final_verdict": incident.get("final_verdict"),
                "recommended_actions": incident.get("recommended_actions", []),
                "mitre_mapping": incident.get("mitre_mapping", []),
            }
            rows = [
                {"field": "Title", "value": incident.get("title", "")},
                {"field": "Classification", "value": incident.get("threat_classification", "")},
                {"field": "Risk Score", "value": str(incident.get("risk_score", ""))},
                {"field": "Severity", "value": incident.get("severity", "")},
                {"field": "Verdict", "value": incident.get("final_verdict", "")},
                {"field": "Summary", "value": incident.get("incident_summary", "")},
            ]
            return content, title, rows

        if request.report_type == ReportType.DAILY:
            start = request.date_range_start or (now - timedelta(hours=24))
            end = request.date_range_end or now
            return await self._period_report(db, start, end, "Daily Security Report", "daily")

        if request.report_type == ReportType.WEEKLY:
            start = request.date_range_start or (now - timedelta(days=7))
            end = request.date_range_end or now
            return await self._period_report(db, start, end, "Weekly Security Report", "weekly")

        # threat_summary
        start = request.date_range_start or (now - timedelta(days=30))
        end = request.date_range_end or now
        iocs = await db.threat_intelligence.find({"is_active": True}).limit(100).to_list(length=100)
        alerts = await db.alerts.find({"created_at": {"$gte": start, "$lte": end}}).to_list(length=500)
        ti_matches = sum(1 for a in alerts if a.get("threat_intel_match"))

        title = "Threat Intelligence Summary"
        content = {
            "period_start": start.isoformat(),
            "period_end": end.isoformat(),
            "active_iocs": len(iocs),
            "alerts_in_period": len(alerts),
            "threat_intel_matches": ti_matches,
        }
        rows = [{"ioc": i["ioc_value"], "type": i["ioc_type"], "threat": i["threat_type"], "severity": i["severity"]} for i in iocs]
        if not rows:
            rows = [{"ioc": "N/A", "type": "", "threat": "No IOCs", "severity": ""}]
        return content, title, rows

    async def _period_report(self, db, start: datetime, end: datetime, title: str, label: str):
        alerts = await db.alerts.find({"created_at": {"$gte": start, "$lte": end}}).to_list(length=1000)
        incidents = await db.incidents.find({"created_at": {"$gte": start, "$lte": end}}).to_list(length=500)

        severity_counts: dict[str, int] = {}
        for a in alerts:
            sev = a.get("severity", "unknown")
            severity_counts[sev] = severity_counts.get(sev, 0) + 1

        content = {
            "period_start": start.isoformat(),
            "period_end": end.isoformat(),
            "total_alerts": len(alerts),
            "total_incidents": len(incidents),
            "severity_breakdown": severity_counts,
            "critical_incidents": sum(1 for i in incidents if i.get("severity") == "critical"),
            "avg_risk_score": round(sum(i.get("risk_score", 0) for i in incidents) / len(incidents)) if incidents else 0,
        }

        rows = [
            {"metric": "Total Alerts", "value": str(len(alerts))},
            {"metric": "Total Incidents", "value": str(len(incidents))},
            {"metric": "Critical Incidents", "value": str(content["critical_incidents"])},
            {"metric": "Avg Risk Score", "value": str(content["avg_risk_score"])},
        ]
        for sev, count in severity_counts.items():
            rows.append({"metric": f"Alerts ({sev})", "value": str(count)})

        alert_rows = [
            {
                "metric": f"Alert: {a.get('alert_type', 'unknown')}",
                "value": f"{a.get('source_ip')} | {a.get('severity')} | {a.get('status')}",
            }
            for a in alerts[:50]
        ]
        rows.extend(alert_rows or [{"metric": "Alerts", "value": "None"}])

        return content, f"{title} ({label})", rows

    def _content_to_pdf_sections(self, content: dict, rows: list[dict]) -> list[tuple[str, str | list[list[str]]]]:
        sections: list[tuple[str, str | list[list[str]]]] = []

        summary_lines = []
        for key, val in content.items():
            if key in ("recommended_actions", "mitre_mapping"):
                continue
            if isinstance(val, dict):
                summary_lines.append(f"{key}: {val}")
            elif isinstance(val, list):
                summary_lines.append(f"{key}: {', '.join(str(v) for v in val)}")
            else:
                summary_lines.append(f"{key.replace('_', ' ').title()}: {val}")
        sections.append(("Executive Summary", "\n".join(summary_lines)))

        if content.get("recommended_actions"):
            sections.append(("Recommended Actions", "\n".join(f"• {a}" for a in content["recommended_actions"])))

        if rows:
            headers = list(rows[0].keys())
            table_data = [headers] + [[str(r.get(h, "")) for h in headers] for r in rows[:30]]
            sections.append(("Detailed Data", table_data))

        return sections

    def _to_response(self, doc: dict) -> ReportResponse:
        return ReportResponse(
            id=str(doc["_id"]),
            report_type=doc["report_type"],
            title=doc["title"],
            generated_by=str(doc["generated_by"]),
            format=doc["format"],
            file_path=doc.get("file_path"),
            created_at=doc["created_at"],
            content=doc.get("content", {}),
        )
