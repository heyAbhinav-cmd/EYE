CASES = [
    {
        "id": "CASE-001",
        "name": "Q1 Credential Campaign Investigation",
        "description": "Formal investigation into the credential attack series targeting web-facing assets.",
        "status": "in_progress",
        "assignee": "user-001",
        "createdAt": "2026-03-05T10:00:00Z",
        "updatedAt": "2026-03-05T10:05:00Z",
        "incidentIds": ["INC-001"],
        "updates": [
            {
                "timestamp": "2026-03-05T10:05:00Z",
                "authorId": "user-001",
                "content": "Opened case. Correlated incidents attached. Beginning forensic review.",
            }
        ],
        "evidenceLinks": [],
    },
    {
        "id": "CASE-002",
        "name": "Lateral Movement — LLM-Host Containment",
        "description": "Active investigation into post-compromise lateral movement on LLM-Host. PowerShell execution and internal port scan correlated.",
        "status": "in_progress",
        "assignee": "user-002",
        "createdAt": "2026-03-05T09:48:00Z",
        "updatedAt": "2026-03-05T09:55:00Z",
        "incidentIds": ["INC-002"],
        "updates": [
            {
                "timestamp": "2026-03-05T09:48:00Z",
                "authorId": "user-002",
                "content": "Case opened. Isolating LLM-Host from internal network segments.",
            },
            {
                "timestamp": "2026-03-05T09:55:00Z",
                "authorId": "user-002",
                "content": "Memory dump requested from DevOps team. Awaiting forensic image.",
            },
        ],
        "evidenceLinks": ["https://internal-wiki/forensics/llm-host-dump"],
    },
    {
        "id": "CASE-003",
        "name": "DNS Exfiltration — DB-Primary Review",
        "description": "Formal review of suspected DNS tunnelling from primary database server. High-volume TXT record queries require forensic verification.",
        "status": "open",
        "assignee": "user-003",
        "createdAt": "2026-03-05T09:12:00Z",
        "updatedAt": "2026-03-05T09:12:00Z",
        "incidentIds": ["INC-003"],
        "updates": [
            {
                "timestamp": "2026-03-05T09:12:00Z",
                "authorId": "user-003",
                "content": "Case assigned. Pulling full DNS query logs from Suricata for 08:00\u201309:30 window.",
            }
        ],
        "evidenceLinks": [],
    },
]
