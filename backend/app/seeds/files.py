# FILES structured as Category[] to match frontend Files.tsx expectations
# Each category has: id, label, files[]
# Each file has: name, uploadedBy, date, size, clearance, isNew?

FILE_CATEGORIES = [
    {
        "id": "cat-forensics",
        "label": "Forensics Evidence",
        "files": [
            {
                "id": "FILE-001",
                "name": "auth-server-memdump-20260305.raw",
                "uploadedBy": "Alice Morgan",
                "date": "2026-03-05",
                "size": "16 GB",
                "clearance": "A",
                "isNew": True,
                "type": "Memory Dump",
                "caseId": "CASE-001",
                "status": "indexed",
                "tags": ["forensics", "memory", "auth-server"],
            },
            {
                "id": "FILE-002",
                "name": "llm-host-auth-2026-03-05.log",
                "uploadedBy": "Fatima Al-Hassan",
                "date": "2026-03-05",
                "size": "234 MB",
                "clearance": "B",
                "isNew": True,
                "type": "Log File",
                "caseId": "CASE-002",
                "status": "indexed",
                "tags": ["forensics", "logs", "llm-host"],
            },
            {
                "id": "FILE-003",
                "name": "db-primary-pcap-20260305.pcap",
                "uploadedBy": "Alice Morgan",
                "date": "2026-03-05",
                "size": "1.2 GB",
                "clearance": "A",
                "isNew": False,
                "type": "PCAP",
                "caseId": "CASE-003",
                "status": "indexed",
                "tags": ["network", "pcap", "db-primary"],
            },
        ],
    },
    {
        "id": "cat-malware",
        "label": "Malware Samples",
        "files": [
            {
                "id": "FILE-004",
                "name": "invoice_Q1_2026.exe",
                "uploadedBy": "Alice Morgan",
                "date": "2026-03-05",
                "size": "2.4 MB",
                "clearance": "A",
                "isNew": True,
                "type": "Malware Sample",
                "caseId": "CASE-001",
                "status": "quarantined",
                "tags": ["malware", "emotet"],
            },
        ],
    },
    {
        "id": "cat-reports",
        "label": "Reports",
        "files": [
            {
                "id": "FILE-005",
                "name": "Q1_2026_Security_Report.pdf",
                "uploadedBy": "Alice Morgan",
                "date": "2026-03-05",
                "size": "1.8 MB",
                "clearance": "C",
                "isNew": False,
                "type": "Report",
                "caseId": None,
                "status": "ready",
                "tags": ["report", "executive"],
            },
        ],
    },
    {
        "id": "cat-intel",
        "label": "Threat Intelligence",
        "files": [
            {
                "id": "FILE-006",
                "name": "apt29-ioc-feed-2026-03.csv",
                "uploadedBy": "Fatima Al-Hassan",
                "date": "2026-03-04",
                "size": "48 KB",
                "clearance": "B",
                "isNew": True,
                "type": "IOC Feed",
                "caseId": None,
                "status": "indexed",
                "tags": ["intel", "ioc", "apt29"],
            },
            {
                "id": "FILE-007",
                "name": "cobalt-strike-signatures.yar",
                "uploadedBy": "James Wright",
                "date": "2026-03-03",
                "size": "12 KB",
                "clearance": "B",
                "isNew": False,
                "type": "YARA Rules",
                "caseId": None,
                "status": "indexed",
                "tags": ["yara", "cobalt-strike"],
            },
        ],
    },
]

# Legacy flat list kept for backward compat
FILES = [
    file
    for cat in FILE_CATEGORIES
    for file in cat["files"]
]
