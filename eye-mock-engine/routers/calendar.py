from fastapi import APIRouter, HTTPException, Query
from typing import Optional
import copy
from datetime import datetime

from data.calendar import EVENTS

router = APIRouter()

_events = copy.deepcopy(EVENTS)
_event_seq = [len(EVENTS) + 1]


@router.get("/events")
def list_events(
    type: Optional[str] = None,
    incidentId: Optional[str] = None,
    q: Optional[str] = None,
):
    items = list(_events)

    if type:
        items = [e for e in items if e.get("type") == type]
    if incidentId:
        items = [e for e in items if e.get("incidentId") == incidentId]
    if q:
        term = q.lower()
        items = [e for e in items if term in e.get("title", "").lower()]

    items.sort(key=lambda e: e.get("start", ""))
    return items


@router.get("/events/{event_id}")
def get_event(event_id: str):
    event = next((e for e in _events if e["id"] == event_id), None)
    if not event:
        raise HTTPException(status_code=404, detail=f"Event {event_id} not found")
    return event


@router.post("/events")
def create_event(body: dict):
    new_event = {
        "id": f"evt-{str(_event_seq[0]).zfill(3)}",
        "completed": False,
        **body,
    }
    _event_seq[0] += 1
    _events.append(new_event)
    return new_event


@router.patch("/events/{event_id}/complete")
def complete_event(event_id: str):
    event = next((e for e in _events if e["id"] == event_id), None)
    if not event:
        raise HTTPException(status_code=404, detail=f"Event {event_id} not found")
    event["completed"] = True
    return {"ok": True, "event": event}


@router.delete("/events/{event_id}")
def delete_event(event_id: str):
    global _events
    event = next((e for e in _events if e["id"] == event_id), None)
    if not event:
        raise HTTPException(status_code=404, detail=f"Event {event_id} not found")
    _events = [e for e in _events if e["id"] != event_id]
    return {"ok": True}
