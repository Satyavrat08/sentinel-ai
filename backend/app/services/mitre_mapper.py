"""MITRE ATT&CK mapping utilities."""

MITRE_TECHNIQUE_MAP = {
    "brute_force": ["T1110", "T1110.001"],
    "port_scan": ["T1046"],
    "ddos": ["T1498", "T1499"],
    "suspicious_downloads": ["T1105", "T1567"],
    "credential_stuffing": ["T1110.004", "T1078"],
}


def map_detection_to_mitre(detection_rule: str) -> list[str]:
    return MITRE_TECHNIQUE_MAP.get(detection_rule, [])
