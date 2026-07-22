from app.services.detection_rules.base import DetectionContext, DetectionResult, DetectionRule


class PortScanRule(DetectionRule):
    name = "port_scan"
    alert_type = "Port Scan"
    severity = "medium"
    mitre_techniques = ["T1046"]
    PORT_THRESHOLD = 10

    async def evaluate(self, context: DetectionContext) -> DetectionResult | None:
        ports = set()
        scan_logs = []
        for log in context.logs:
            port = log.get("raw_data", {}).get("port") or log.get("destination_port")
            if port:
                ports.add(port)
                scan_logs.append(log)
        if len(ports) >= self.PORT_THRESHOLD:
            return DetectionResult(
                rule_name=self.name,
                alert_type=self.alert_type,
                source_ip=context.source_ip,
                severity=self.severity,
                log_ids=[str(log["_id"]) for log in scan_logs],
                mitre_techniques=self.mitre_techniques,
                details={"unique_ports": len(ports)},
            )
        return None
