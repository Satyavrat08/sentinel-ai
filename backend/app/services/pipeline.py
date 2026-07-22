"""Orchestrates detection → alert → incident pipeline after log ingestion."""

import logging

from app.services.alert_service import AlertService
from app.services.detection_engine import DetectionEngine
from app.services.incident_service import IncidentService

logger = logging.getLogger("sentinel.pipeline")

_detection_engine = DetectionEngine()
_alert_service = AlertService()
_incident_service = IncidentService()


class DetectionPipeline:
    async def process_source_ip(self, source_ip: str) -> list[str]:
        """Run detection rules and create alerts + incidents. Returns new alert IDs."""
        if not source_ip:
            return []

        results = await _detection_engine.evaluate_source_ip(source_ip)
        created_alert_ids: list[str] = []

        for result in results:
            try:
                alert = await _alert_service.create_from_detection(result)
                if alert:
                    created_alert_ids.append(alert.id)
                    await _incident_service.create_from_alert(alert.id)
            except Exception:
                logger.exception("Pipeline failed for rule %s on %s", result.rule_name, source_ip)

        return created_alert_ids


pipeline = DetectionPipeline()
