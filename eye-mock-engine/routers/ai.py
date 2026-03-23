from fastapi import APIRouter
from datetime import datetime

router = APIRouter()

MOCK_RESPONSES = {
    "alert": (
        "Based on the alert data, this appears to be a {severity} severity event. "
        "Key indicators suggest {title}. "
        "Recommended actions: (1) Isolate the affected asset if not already done, "
        "(2) Review associated network traffic from the past 30 minutes, "
        "(3) Check for lateral movement indicators on adjacent systems, "
        "(4) Update firewall rules to block source IP if external."
    ),
    "incident": (
        "Incident analysis indicates a coordinated attack pattern. "
        "The alert cluster suggests multi-stage intrusion: initial access followed by "
        "credential access and lateral movement. "
        "Priority actions: (1) Contain affected systems, (2) Preserve forensic evidence, "
        "(3) Notify stakeholders per IR playbook, (4) Begin threat hunting across adjacent segments."
    ),
    "general": (
        "I'm the EYE AI Co-Pilot. I can help you analyze alerts, investigate incidents, "
        "query threat intelligence, and recommend response actions. "
        "What would you like to investigate?"
    ),
}


def _build_response(context: str, query: str, data: dict) -> str:
    ctx = context.lower()
    if "alert" in ctx:
        return MOCK_RESPONSES["alert"].format(
            severity=data.get("severity", "unknown"),
            title=data.get("title", "suspicious activity"),
        )
    if "incident" in ctx:
        return MOCK_RESPONSES["incident"]
    return MOCK_RESPONSES["general"]


@router.post("/chat")
async def ai_chat(body: dict):
    import asyncio
    await asyncio.sleep(0.8)

    query = body.get("query", body.get("message", ""))
    context = body.get("context", "general")
    page_context = body.get("pageContext", context)
    context_data = body.get("contextData", {})

    response_text = _build_response(page_context, query, context_data)

    return {
        "id": f"ai-resp-{datetime.utcnow().timestamp():.0f}",
        "query": query,
        "response": response_text,
        "context": page_context,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "model": "llama3.1:8b",
        "recommendations": [
            "Isolate affected asset",
            "Pull network logs for analysis",
            "Escalate to IR team if severity is critical",
        ],
        "confidence": 0.87,
    }


@router.post("/summarize")
async def ai_summarize(body: dict):
    import asyncio
    await asyncio.sleep(0.5)

    content_type = body.get("type", "alert")
    content = body.get("content", {})

    summaries = {
        "alert": (
            f"Alert summary: {content.get('title', 'Unknown alert')} detected on "
            f"{content.get('asset', 'unknown asset')} with {content.get('severity', 'unknown')} severity. "
            f"Source: {content.get('source', 'Unknown')}. Confidence: {content.get('confidence', 0)}%."
        ),
        "incident": (
            f"Incident {content.get('id', 'Unknown')} — {content.get('title', 'Unknown')}. "
            f"Status: {content.get('status', 'unknown')}. "
            f"Associated alerts: {', '.join(content.get('alertIds', []))}."
        ),
        "case": (
            f"Case {content.get('id', 'Unknown')}: {content.get('name', 'Unknown')}. "
            f"Current status: {content.get('status', 'unknown')}. "
            f"Updates: {len(content.get('updates', []))} logged."
        ),
    }

    return {
        "summary": summaries.get(content_type, "No summary available for this content type."),
        "contentType": content_type,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@router.get("/status")
def ai_status():
    return {
        "status": "online",
        "model": "llama3.1:8b",
        "endpoint": "http://localhost:11434",
        "contextWindow": 4096,
        "responseTimeMs": 800,
    }
