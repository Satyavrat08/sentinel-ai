export type Severity = "low" | "medium" | "high" | "critical";
export type AlertStatus = "open" | "investigating" | "resolved";
export type UserRole = "admin" | "analyst" | "viewer";

export interface User {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  last_login?: string;
  mfa_enabled?: boolean;
}

export interface Alert {
  id: string;
  alert_type: string;
  source_ip: string;
  severity: Severity;
  status: AlertStatus;
  detection_rule: string;
  log_ids: string[];
  mitre_techniques: string[];
  threat_intel_match: boolean;
  created_at: string;
  updated_at: string;
  assigned_to?: string;
}

export interface TimelineEvent {
  timestamp: string;
  event: string;
  source: string;
}

export interface AttackGraphNode {
  id: string;
  label: string;
  type: string;
}

export interface AttackGraphEdge {
  source: string;
  target: string;
  label: string;
}

export interface AIAnalysis {
  incident_summary: string;
  threat_classification: string;
  threat_explanation?: string;
  root_cause?: string;
  risk_score: number;
  severity: string;
  timeline: TimelineEvent[];
  recommended_actions: string[];
  mitigation_steps?: { action: string; priority: string; category: string }[];
  final_verdict: string;
  mitre_mapping: string[];
}

export interface Incident {
  id: string;
  alert_ids: string[];
  title: string;
  incident_summary: string;
  threat_classification: string;
  risk_score: number;
  severity: string;
  status: string;
  timeline: TimelineEvent[];
  attack_graph: {
    nodes: AttackGraphNode[];
    edges: AttackGraphEdge[];
  };
  ai_analysis?: AIAnalysis;
  recommended_actions: string[];
  final_verdict: string;
  mitre_mapping: string[];
  related_log_ids: string[];
  created_at: string;
  resolved_at?: string;
}

export interface DashboardOverview {
  total_alerts: number;
  critical_incidents: number;
  threat_score: number;
  active_attacks: number;
  alerts_by_severity: Record<Severity, number>;
  attack_types: { name: string; value: number }[];
  top_suspicious_ips: { ip: string; count: number; severity: string }[];
  threat_distribution: { name: string; count: number }[];
  live_alert_feed: {
    id: string;
    alert_type: string;
    source_ip: string;
    severity: Severity;
    status: AlertStatus;
    timestamp: string;
  }[];
}

export interface TimelinePoint {
  hour: string;
  low: number;
  medium: number;
  high: number;
  critical: number;
  total: number;
}

export interface ThreatMapPoint {
  lat: number;
  lon: number;
  country: string;
  count: number;
  threat_matches: number;
  intensity: number;
}
