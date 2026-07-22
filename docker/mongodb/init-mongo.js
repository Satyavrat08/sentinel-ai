// MongoDB initialization script for SENTINEL AI

db = db.getSiblingDB("sentinel_ai");

// Users collection indexes
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ username: 1 }, { unique: true });

// Logs collection indexes
db.logs.createIndex({ timestamp: -1 });
db.logs.createIndex({ source_ip: 1 });
db.logs.createIndex({ event_type: 1 });
db.logs.createIndex({ source_ip: 1, timestamp: -1 });
db.logs.createIndex({ created_at: 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL

// Alerts collection indexes
db.alerts.createIndex({ created_at: -1 });
db.alerts.createIndex({ severity: 1 });
db.alerts.createIndex({ status: 1 });
db.alerts.createIndex({ source_ip: 1 });

// Incidents collection indexes
db.incidents.createIndex({ created_at: -1 });
db.incidents.createIndex({ risk_score: -1 });
db.incidents.createIndex({ status: 1 });

// Threat intelligence indexes
db.threat_intelligence.createIndex({ ioc_value: 1 });
db.threat_intelligence.createIndex({ ioc_type: 1, ioc_value: 1 });
db.threat_intelligence.createIndex({ is_active: 1 });

// Response logs indexes
db.response_logs.createIndex({ created_at: -1 });

// Reports indexes
db.reports.createIndex({ created_at: -1 });

db.blocked_ips.createIndex({ "ip_address": 1 }, { unique: true });
db.blocked_ips.createIndex({ "is_active": 1 });

// Audit logs indexes
db.audit_logs.createIndex({ created_at: -1 });
db.audit_logs.createIndex({ action: 1 });
db.audit_logs.createIndex({ user_id: 1 });

// Chat sessions indexes
db.chat_sessions.createIndex({ session_id: 1, user_id: 1 }, { unique: true });
db.chat_sessions.createIndex({ updated_at: -1 });

print("SENTINEL AI database initialized with indexes.");
