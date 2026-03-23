# EYE Mock Engine

Standalone mock data service for EYE Security Operations Platform.
Runs on localhost:8001. Serves all frontend API calls when Mock Mode is ON.

## Setup

```bash
cd eye-mock-engine
pip install -r requirements.txt
```

## Run

```bash
python main.py
# OR
uvicorn main:app --reload --port 8001
```

## Health check

```bash
curl http://localhost:8001/health
```

## Docs

API docs available at: http://localhost:8001/docs

## Mock credentials

- Email: `admin@eye.io`
- Password: `demo1234`
- MFA: any 6-digit code (e.g. `123456`)

## Notes

- Data resets on every server restart (in-memory only)
- Any 6-digit code works for MFA verification in mock mode
- All mutations (create/update) work and persist until restart
- CORS configured for http://localhost:5173 (Vite dev server)

## Endpoints summary

| Prefix                    | Module         | Description               |
|---------------------------|----------------|---------------------------|
| `/api/v1/auth`            | auth           | Login, MFA, session       |
| `/api/v1/dashboard`       | dashboard      | Threat score, summary     |
| `/api/v1/alerts`          | alerts         | Alert CRUD + bulk         |
| `/api/v1/incidents`       | incidents      | Incident management       |
| `/api/v1/cases`           | cases          | Case management           |
| `/api/v1/intruder`        | intruder       | Live session monitor      |
| `/api/v1/intel`           | threat_intel   | IOCs, actors, DRP feeds   |
| `/api/v1/malwarelab`      | malwarelab     | Sample analysis           |
| `/api/v1/forensics`       | forensics      | Forensic investigations   |
| `/api/v1/assets`          | assets         | Asset inventory           |
| `/api/v1/servers`         | servers        | Server inventory          |
| `/api/v1/deception`       | deception      | Traps and honeypots       |
| `/api/v1/identity`        | identity       | User management           |
| `/api/v1/conversations`   | collaboration  | Messaging                 |
| `/api/v1/calendar`        | calendar       | Events / war rooms        |
| `/api/v1/reports`         | reports        | Report generation         |
| `/api/v1/audit`           | audit          | Audit log                 |
| `/api/v1/files`           | files          | File management           |
| `/api/v1/notifications`   | notifications  | Alerts + WebSocket        |
| `/api/v1/nerd`            | nerd           | Network recon             |
| `/api/v1/ai`              | ai             | AI Co-Pilot               |
| `/api/v1/org`             | org            | Org config                |
| `/api/v1/settings`        | settings       | Platform settings         |
