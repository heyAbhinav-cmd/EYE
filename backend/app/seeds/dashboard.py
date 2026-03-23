DASHBOARD = {
    "threatScore": 73,
    "threatScoreTrend": "up",
    "criticalAlerts": 7,
    "totalAlerts24h": 142,
    "openIncidents": 3,
    "openCases": 3,
    "sensorsOnline": 14,
    "sensorsTotal": 16,
    "sensorHealth": [
        {"name": "Suricata-Edge",  "type": "IDS",      "status": "online",   "lastEvent": "12s ago"},
        {"name": "Zeek-Core",      "type": "IDS",      "status": "online",   "lastEvent": "1m ago"},
        {"name": "Wazuh-Agent-01", "type": "endpoint", "status": "online",   "lastEvent": "3m ago"},
        {"name": "Wazuh-Agent-02", "type": "endpoint", "status": "degraded", "lastEvent": "8m ago"},
        {"name": "Decoy-FTP-01",   "type": "decoy",    "status": "online",   "lastEvent": "5m ago"},
        {"name": "Decoy-RDP-02",   "type": "decoy",    "status": "offline",  "lastEvent": "47m ago"},
        {"name": "Palo-FW-Border", "type": "firewall", "status": "online",   "lastEvent": "1m ago"},
    ],
    "alertsTimeline": [
        {"hour": "00:00", "critical": 0, "high": 1, "medium": 2, "low": 3},
        {"hour": "01:00", "critical": 0, "high": 0, "medium": 1, "low": 2},
        {"hour": "02:00", "critical": 1, "high": 2, "medium": 3, "low": 1},
        {"hour": "03:00", "critical": 0, "high": 1, "medium": 2, "low": 4},
        {"hour": "04:00", "critical": 0, "high": 0, "medium": 1, "low": 2},
        {"hour": "05:00", "critical": 0, "high": 1, "medium": 3, "low": 1},
        {"hour": "06:00", "critical": 2, "high": 3, "medium": 4, "low": 2},
        {"hour": "07:00", "critical": 1, "high": 2, "medium": 5, "low": 3},
        {"hour": "08:00", "critical": 3, "high": 4, "medium": 6, "low": 5},
        {"hour": "09:00", "critical": 5, "high": 7, "medium": 8, "low": 4},
        {"hour": "10:00", "critical": 7, "high": 9, "medium": 6, "low": 3},
        {"hour": "11:00", "critical": 4, "high": 6, "medium": 5, "low": 7},
        {"hour": "12:00", "critical": 3, "high": 5, "medium": 8, "low": 6},
    ],
    "toolStatus": [
        {"name": "Wazuh",      "status": "online",  "type": "EDR",   "lastEvent": "12s ago"},
        {"name": "Suricata",   "status": "online",  "type": "IDS",   "lastEvent": "3m ago"},
        {"name": "Zeek",       "status": "online",  "type": "IDS",   "lastEvent": "1m ago"},
        {"name": "Kafka",      "status": "delayed", "type": "BUS",   "lastEvent": "8m ago"},
        {"name": "OpenSearch", "status": "online",  "type": "SIEM",  "lastEvent": "1m ago"},
        {"name": "MISP",       "status": "offline", "type": "INTEL", "lastEvent": "—"},
        {"name": "TheHive",    "status": "online",  "type": "CASE",  "lastEvent": "5m ago"},
    ],
}

# Aliases used by mock router
SUMMARY = DASHBOARD
TIMELINE = DASHBOARD.get("alertsTimeline", [])
TOOL_STATUS = DASHBOARD.get("toolStatus", [])
TOP_THREATS = [
    {"id": "TT-001", "name": "APT28 / Fancy Bear", "severity": "critical", "confidence": 91, "lastSeen": "2026-02-15T00:00:00Z"},
    {"id": "TT-002", "name": "Scattered Spider", "severity": "high", "confidence": 85, "lastSeen": "2026-03-01T00:00:00Z"},
    {"id": "TT-003", "name": "Lazarus Group", "severity": "high", "confidence": 78, "lastSeen": "2026-03-03T00:00:00Z"},
]
