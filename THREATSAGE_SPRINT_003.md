# THREATSAGE — SPRINT 3: SOC Operations & Intelligence
**Status:** COMPLETE
**Theme:** Analyst power tools — create, investigate, report  
**TL Review:** APPROVED — corrections applied  
**Rules:** Frontend only. No backend/API/database changes. Mock data only.

---

## CLEARANCE MATRIX (Sprint 3)

| Action              | Min Clearance |
|---------------------|---------------|
| Add Intel (IOC)     | C             |
| Create Alert        | D             |
| View Audit Detail   | C             |
| Flag for Review     | B             |
| Generate Report     | B             |
| Priority Report     | A             |

---

## TASK 1 — Add Intel Modal (Manual IOC Entry)

**New Component:** `src/components/modals/AddIntelModal.tsx`  
**Trigger:** "Add Intel" button on Threat Intelligence page  
**Min clearance:** C

### Modal fields:

| Field        | Type              | Required |
|--------------|-------------------|----------|
| IOC Type     | Dropdown          | Yes      |
| IOC Value    | Text input        | Yes      |
| Severity     | Dropdown          | Yes      |
| TLP Level    | Dropdown          | Yes      |
| Source       | Text input        | No       |
| Tags         | Token-style input | No       |
| Description  | Textarea          | No       |
| Expiry Date  | Date picker       | No       |

### IOC Type options:
`IP Address`, `Domain`, `URL`, `File Hash (MD5)`, `File Hash (SHA256)`, `Email`, `CVE ID`, `Registry Key`

### CVE validation (TL correction — enforce when IOC type = CVE ID):
```ts
const CVE_PATTERN = /^CVE-\d{4}-\d{4,}$/;

if (form.iocType === 'CVE ID' && !CVE_PATTERN.test(form.iocValue)) {
  setError('iocValue', 'CVE format must be CVE-YYYY-NNNN (e.g. CVE-2025-1971)');
  return;
}
```

### Tags — token-style input (TL correction):
Tags render as removable chips: `[phishing] [credential-stealing] [APT29]`  
Not comma-separated plain text. Use a token input component.

### Severity options (consistent system colours):
| Severity  | Colour  |
|-----------|---------|
| CRITICAL  | red     |
| HIGH      | orange  |
| MEDIUM    | yellow  |
| LOW       | blue    |
| INFO      | grey    |

### TLP options:
`TLP:RED`, `TLP:AMBER`, `TLP:GREEN`, `TLP:CLEAR`

### On submit:
```ts
const newIOC = {
  id: generateId(),
  type: form.iocType,
  value: form.iocValue,
  severity: form.severity,
  tlp: form.tlp,
  source: form.source || 'Manual Entry',
  tags: form.tags,         // string[]
  description: form.description,
  addedBy: authService.getCurrentUser().id,
  addedAt: new Date(),
  expiresAt: form.expiryDate || null,
  status: 'ACTIVE',
};

intelService.addIOC(newIOC);
auditService.emit({
  action: 'intel.ioc_added',
  targetId: newIOC.id,
  actor: authService.getCurrentUser().id,
  result: 'pass',
});
```

### IOC expiry visual states in intel feed (TL addition):

| Status            | Condition          | Display                    |
|-------------------|--------------------|----------------------------|
| ACTIVE            | expiresAt > now+24h | Normal row                 |
| EXPIRING SOON     | expiresAt < 24h    | Yellow badge "EXPIRING"    |
| EXPIRED           | expiresAt < now    | Greyed row, EXPIRED badge  |

---

## TASK 2 — Create Alert Modal

**New Component:** `src/components/modals/CreateAlertModal.tsx`  
**Trigger:** "Create Alert" button on Alerts page  
**Min clearance:** D

### Modal fields:

| Field           | Type             | Required |
|-----------------|------------------|----------|
| Alert Title     | Text input       | Yes      |
| Description     | Textarea         | Yes      |
| Severity        | Dropdown         | Yes      |
| Category        | Dropdown         | Yes      |
| Source System   | Dropdown         | No       |
| Assigned To     | User picker      | No       |
| Related IOCs    | Token tag input  | No       |
| Attach Evidence | File input       | No       |

### Alert ID format (TL correction — structured, not timestamp):
```ts
// Use a mock sequential counter
const alertCounter = useAlertCounter(); // returns next padded number
const alertId = `ALT-${new Date().getFullYear()}-${String(alertCounter).padStart(5, '0')}`;
// e.g. ALT-2026-00042
```

### Severity colours — reuse existing severity badge component, do not create new styles.

### Category options:
`Malware`, `Phishing`, `Intrusion`, `Data Exfiltration`, `Insider Threat`, `DDoS`, `Ransomware`, `Privilege Escalation`, `Lateral Movement`, `Policy Violation`

### Source System options:
`Wazuh`, `Suricata`, `Manual`, `SIEM`, `EDR`, `Email Gateway`

### On submit:
```ts
const newAlert = {
  id: alertId,
  title: form.title,
  description: form.description,
  severity: form.severity,
  category: form.category,
  status: 'OPEN',
  sourceSystem: form.sourceSystem,
  assignedTo: form.assignedTo,
  relatedIOCs: form.relatedIOCs,
  createdBy: authService.getCurrentUser().id,
  createdAt: new Date(),
};

alertService.createAlert(newAlert);
auditService.emit({
  action: 'alert.created',
  targetId: newAlert.id,
  actor: authService.getCurrentUser().id,
  result: 'pass',
});
```

Close modal → prepend to alerts list → toast with alert ID: `"Alert ALT-2026-00042 created."`

---

## TASK 3 — Audit Detail Panel (Right Drawer)

**New Component:** `src/components/AuditDetailPanel.tsx`  
**Trigger:** Click any row in Audit Log  
**Behaviour:** Slides in from right (320–420px), overlay dims background

### Panel sections:

**Header:**
```
[ACTION_TYPE]   TIMESTAMP
#AUDIT-ID
```

**Section 1 — Actor:**
- User ID, Display Name, Clearance Level badge, Role, Initials avatar

**Section 2 — Event Details:**
- Action key, Target, Result (`SUCCESS` / `FAILURE` / `PARTIAL`), Duration (ms)

**Section 3 — Technical Metadata:**
- IP Address
- User Agent string
- Session ID, Request ID
- Geo-location (mock): city + country + globe icon 🌐 e.g. `London, UK`

**Section 4 — Timeline (TL addition):**
Small inline timeline of related events for the same session/incident:
```
10:02:14 — User login
10:02:16 — Privilege escalation attempt
10:02:19 — Access terminated
```
Use mock timeline data — 3–5 events max.

**Section 5 — Context:**
- Related Incident ID (if applicable)
- Related Alert ID (if applicable)
- Notes / Reason

**Footer:**
```tsx
<button onClick={() => exportAuditJSON(entry)}>Export JSON</button>
{hasMinimumRole('B') && (
  <button onClick={() => flagForReview(entry.id)}>Flag for Review</button>
)}
```

### JSON export filename format:
```
audit-entry-AUD-2026-0412.json
```

---

## TASK 4 — Report Expansion (Send Report Form)

**File:** `src/pages/Reports.tsx` or `src/components/SendReportModal.tsx`

### Form fields:

| Field       | Type              | Required |
|-------------|-------------------|----------|
| Title       | Text input        | Yes      |
| Recipients  | Email token input | Yes      |
| CC          | Email token input | No       |
| Format      | Dropdown          | Yes      |
| Date Range  | Date range picker | Yes      |
| Include     | Multi-checkbox    | No       |
| Notes       | Textarea          | No       |
| Priority    | Toggle            | No (A+)  |

### Format options: `PDF`, `CSV`, `JSON`, `HTML`

### "Include" checkboxes:
- [ ] Alert Summary
- [ ] Incident Timeline
- [ ] IOC List
- [ ] Audit Trail
- [ ] Executive Summary
- [ ] Appendix

### Report Preview Card (TL addition — show before sending):
```tsx
<div className="report-preview-card glass-panel">
  <h4>Report Preview</h4>
  <p>Title: {form.title}</p>
  <p>Alerts: {mockCounts.alerts}</p>
  <p>Incidents: {mockCounts.incidents}</p>
  <p>IOCs: {mockCounts.iocs}</p>
  <p>Audit Events: {mockCounts.auditEvents}</p>
  <p>Format: {form.format}</p>
  <p>Recipients: {form.recipients.join(', ')}</p>
</div>
```
Show this preview before the "Send" button.

### Report queue status states (TL addition):

| Status      | Meaning               |
|-------------|-----------------------|
| QUEUED      | Waiting               |
| PROCESSING  | Generating            |
| DELIVERED   | Sent successfully     |
| FAILED      | Error                 |

Mock flow: `QUEUED → PROCESSING (1.5s delay) → DELIVERED`

### On submit:
```ts
const reportJob = {
  id: `RPT-${new Date().getFullYear()}-${String(reportCounter).padStart(5, '0')}`,
  title: form.title,
  recipients: form.recipients,
  cc: form.cc,
  format: form.format,
  dateRange: form.dateRange,
  sections: form.include,
  notes: form.notes,
  priority: form.priority,
  requestedBy: authService.getCurrentUser().id,
  requestedAt: new Date(),
  status: 'QUEUED',
};

reportService.queueReport(reportJob);
auditService.emit({
  action: 'report.queued',
  targetId: reportJob.id,
  actor: authService.getCurrentUser().id,
  result: 'pass',
});
```

Toast: `"Report queued. Estimated delivery: 2–3 minutes."`

---

## UI RULES (all modals and drawers this sprint)

**Modals:**
- Glassmorphism style, soft blur background
- ESC key closes modal
- Click outside closes modal
- Confirm/cancel buttons always at bottom

**Drawers:**
- Slide in from right
- 320–420px width
- Background overlay dims

**Buttons:**
- Primary action → cyan
- Warning action → orange
- Destructive action → red

---

## ACCEPTANCE CRITERIA (TL final version)

- [ ] AddIntelModal has all fields including token-style tags
- [ ] CVE validation enforces `CVE-YYYY-NNNN` format
- [ ] IOC expiry visually reflected in intel feed (Active / Expiring / Expired)
- [ ] IOC submission appends to mock intel feed + audit event
- [ ] CreateAlertModal has all fields
- [ ] Alert ID uses structured format `ALT-YYYY-#####`
- [ ] Alert severity reuses existing badge component — no new styles
- [ ] Alert submission prepends to alerts list + audit event
- [ ] Audit Detail Panel slides from right on row click
- [ ] Panel shows: Actor, Event, Metadata, Timeline, Context
- [ ] JSON export downloads `audit-entry-<ID>.json`
- [ ] Flag for Review visible to Level B+ only
- [ ] Report form has Title, CC, Format, Date Range, Include checkboxes
- [ ] Report preview card shown before submit
- [ ] Report status cycles QUEUED → PROCESSING → DELIVERED
- [ ] All modals closable via ✕ and ESC
- [ ] No TypeScript errors
- [ ] No console warnings

---

**SPRINT 3 COMPLETE → Proceed to SPRINT 4**
