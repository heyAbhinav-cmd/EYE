from fastapi import APIRouter, HTTPException
import copy
from datetime import datetime

from data.collaboration import CONVERSATIONS, MESSAGES

router = APIRouter()

_conversations = copy.deepcopy(CONVERSATIONS)
_messages = copy.deepcopy(MESSAGES)
_msg_seq = [100]


@router.get("")
def list_conversations():
    return _conversations


@router.get("/{conv_id}")
def get_conversation(conv_id: str):
    conv = next((c for c in _conversations if c["id"] == conv_id), None)
    if not conv:
        raise HTTPException(status_code=404, detail=f"Conversation {conv_id} not found")
    return conv


@router.get("/{conv_id}/messages")
def get_messages(conv_id: str):
    conv = next((c for c in _conversations if c["id"] == conv_id), None)
    if not conv:
        raise HTTPException(status_code=404, detail=f"Conversation {conv_id} not found")
    msgs = _messages.get(conv_id, [])
    return {"conversationId": conv_id, "messages": msgs}


@router.post("/{conv_id}/messages")
def send_message(conv_id: str, body: dict):
    conv = next((c for c in _conversations if c["id"] == conv_id), None)
    if not conv:
        raise HTTPException(status_code=404, detail=f"Conversation {conv_id} not found")

    now = datetime.utcnow().isoformat() + "Z"
    new_msg = {
        "id": f"msg-{_msg_seq[0]}",
        "conversationId": conv_id,
        "senderId": body.get("senderId", "user-001"),
        "text": body.get("text", ""),
        "timestamp": now,
        "type": body.get("type", "text"),
    }
    _msg_seq[0] += 1

    if conv_id not in _messages:
        _messages[conv_id] = []
    _messages[conv_id].append(new_msg)

    # Update conversation last message
    conv["lastMessage"] = new_msg["text"]
    conv["lastMessageTime"] = now

    return new_msg


@router.post("")
def create_conversation(body: dict):
    new_conv = {
        "id": f"conv-{_msg_seq[0]}",
        "type": body.get("type", "team"),
        "name": body.get("name", "New Conversation"),
        "members": body.get("members", []),
        "unreadCount": 0,
        "lastMessage": "",
        "lastMessageTime": datetime.utcnow().isoformat() + "Z",
    }
    _msg_seq[0] += 1
    _conversations.append(new_conv)
    return new_conv
