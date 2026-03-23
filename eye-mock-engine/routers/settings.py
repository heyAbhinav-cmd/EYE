from fastapi import APIRouter

router = APIRouter()

_ai_config = {
    "provider": "local_llama",
    "model": "llama3.1:8b",
    "endpoint": "http://localhost:11434",
    "contextWindow": 4096,
}

_thresholds = {
    "critical": 90,
    "high": 75,
    "medium": 50,
    "low": 25,
}

_integrations = [
    {
        "id": "siem",
        "name": "SIEM (Splunk)",
        "status": "connected",
        "lastSync": "2026-03-05T10:00:00Z",
    },
    {
        "id": "fw",
        "name": "Firewall (Palo Alto)",
        "status": "connected",
        "lastSync": "2026-03-05T09:55:00Z",
    },
    {
        "id": "misp",
        "name": "MISP Threat Intel",
        "status": "degraded",
        "lastSync": "2026-03-04T22:00:00Z",
    },
    {
        "id": "slack",
        "name": "Slack Notifications",
        "status": "disconnected",
        "lastSync": None,
    },
    {
        "id": "jira",
        "name": "Jira (Ticketing)",
        "status": "disconnected",
        "lastSync": None,
    },
]


@router.get("/ai-config")
def get_ai_config():
    return _ai_config


@router.patch("/ai-config")
def update_ai_config(body: dict):
    _ai_config.update(body)
    return {"ok": True, "config": _ai_config}


@router.get("/thresholds")
def get_thresholds():
    return _thresholds


@router.patch("/thresholds")
def update_thresholds(body: dict):
    _thresholds.update(body)
    return {"ok": True, "thresholds": _thresholds}


@router.get("/integrations")
def get_integrations():
    return _integrations


@router.patch("/integrations/{integration_id}")
def update_integration(integration_id: str, body: dict):
    for integ in _integrations:
        if integ["id"] == integration_id:
            integ.update(body)
            return {"ok": True, "integration": integ}
    return {"ok": False, "error": f"Integration {integration_id} not found"}


@router.get("/")
def get_all_settings():
    return {
        "aiConfig": _ai_config,
        "thresholds": _thresholds,
        "integrations": _integrations,
    }
