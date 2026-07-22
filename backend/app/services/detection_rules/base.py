from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any


@dataclass
class DetectionResult:
    rule_name: str
    alert_type: str
    source_ip: str
    severity: str
    log_ids: list[str] = field(default_factory=list)
    mitre_techniques: list[str] = field(default_factory=list)
    details: dict[str, Any] = field(default_factory=dict)


@dataclass
class DetectionContext:
    source_ip: str
    window_start: datetime
    window_end: datetime
    logs: list[dict]


class DetectionRule(ABC):
    name: str
    alert_type: str
    severity: str
    mitre_techniques: list[str]

    @abstractmethod
    async def evaluate(self, context: DetectionContext) -> DetectionResult | None:
        pass
