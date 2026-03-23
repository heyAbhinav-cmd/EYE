"""
Mock service — reads seed data and serves it.
When real routes are built (Phase 2+), they replace these.
"""
import copy
from app.seeds import (
    alerts, incidents, cases, intruder, threat_intel,
    assets, servers, deception, dashboard, audit,
    notifications, collaboration, calendar, reports,
    files, malwarelab, forensics, users
)

# Flatten MESSAGES dict into a list with conversationId field
_messages_flat = []
if isinstance(collaboration.MESSAGES, dict):
    for conv_id, msgs in collaboration.MESSAGES.items():
        for msg in msgs:
            m = dict(msg)
            if "conversationId" not in m:
                m["conversationId"] = conv_id
            _messages_flat.append(m)
else:
    _messages_flat = list(collaboration.MESSAGES)

_stores = {
    "alerts": copy.deepcopy(alerts.ALERTS),
    "incidents": copy.deepcopy(incidents.INCIDENTS),
    "cases": copy.deepcopy(cases.CASES),
    "sessions": copy.deepcopy(intruder.SESSIONS),
    "iocs": copy.deepcopy(threat_intel.IOCS),
    "drp_signals": copy.deepcopy(threat_intel.DRP_SIGNALS),
    "threat_actors": copy.deepcopy(threat_intel.THREAT_ACTORS),
    "cves": copy.deepcopy(threat_intel.CVES),
    "assets": copy.deepcopy(assets.ASSETS),
    "servers": copy.deepcopy(servers.SERVERS),
    "traps": copy.deepcopy(deception.TRAPS),
    "users": copy.deepcopy(users.USERS),
    "conversations": copy.deepcopy(collaboration.CONVERSATIONS),
    "messages": copy.deepcopy(_messages_flat),
    "events": copy.deepcopy(calendar.EVENTS),
    "reports": copy.deepcopy(reports.REPORTS),
    "audit_logs": copy.deepcopy(audit.AUDIT_LOGS),
    "files": copy.deepcopy(files.FILES),
    "notifications": copy.deepcopy(notifications.NOTIFICATIONS),
    "malware_jobs": copy.deepcopy(malwarelab.JOBS),
    "forensic_jobs": copy.deepcopy(forensics.JOBS),
}


def get_store(name: str):
    return _stores.get(name, [])


def paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "data": items[start:end],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, -(-total // page_size)),
        }
    }
