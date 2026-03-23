# Logic Map — Threat Intelligence Dashboard
**ThreatSaga | Plot A: Strategy & Research Swarm**
**Produced by:** Research Lead
**Date:** 2026-03-05
**Status:** FINAL — Ready for Creative Swarm (Plot B)

---

## 1. Feature Name

**Threat Intelligence Dashboard**
The primary operational screen of ThreatSaga. This is the surface a Tier-2 or Tier-3 SOC analyst lives in for the majority of their shift. It is the first screen rendered on login and the persistent workspace during active incidents. Everything else in the platform is a depth drill from this screen.

---

## 2. User Need — Five Concrete Pain Points

These are enumerated from the lived operational reality of Tier-2/Tier-3 analysts, not from product marketing copy.

### Pain Point 1 — Alert Triage Paralysis (Volume Without Context)
A Tier-2 analyst at a mid-size enterprise typically faces between 500 and 1,500 alerts per shift. The raw volume is not the problem — the problem is that current dashboards surface alerts as a flat, time-sorted list with no pre-computed relevance weighting. The analyst must manually cross-reference each alert against threat actor profiles, IOC feeds, and asset criticality data to determine whether it warrants escalation. This process is entirely manual, cognitively expensive, and introduces a 15–45 minute lag before meaningful triage begins. The dashboard must eliminate this lag by pre-fusing alert data with context before it reaches the analyst's eye-line.

### Pain Point 2 — Context Switching Across Disparate Toolsets
The average Tier-2/Tier-3 analyst uses 4 to 7 separate tools during a single investigation: the SIEM for log correlation, a threat intelligence platform (TIP) for IOC enrichment, a ticketing system for case management, an EDR console for endpoint telemetry, and often a separate geo-IP and WHOIS lookup tool. Each context switch costs approximately 23 minutes of refocus time (per Gloria Mark, UC Irvine, 2023 replication of attention recovery research). A unified threat intelligence dashboard that embeds all enrichment directly in the triage workflow eliminates the most destructive interruption pattern in the SOC.

### Pain Point 3 — Temporal Blindness — No Sense of Threat Momentum
Current SIEM dashboards show a snapshot. They cannot answer "is this attack accelerating, plateauing, or receding?" without the analyst manually building a time-series query. The analyst cannot see whether a campaign detected 6 hours ago is still active, whether lateral movement is spreading across subnets, or whether an initial access vector is being probed iteratively. The dashboard must expose temporal momentum — the velocity and directionality of threat activity — as a first-class visual primitive.

### Pain Point 4 — MITRE ATT&CK Coverage Blindness
Tier-2/Tier-3 analysts understand that their detection coverage is incomplete, but they cannot see which ATT&CK tactics and techniques are unmonitored versus monitored at any given moment without running a manual mapping exercise. This means that during an active incident, the analyst cannot instantly answer "do we have detections for the next logical step in this kill chain?" The dashboard must surface live ATT&CK coverage state as an ambient indicator, not as a separate configuration screen buried in settings.

### Pain Point 5 — Threat Actor Attribution Is Invisible at Triage Time
When an alert fires, the analyst rarely sees "this matches the TTPs of APT29" in the initial triage view. Attribution data exists in the TIP but is not surfaced in the alert stream. This means early-stage triage treats a nation-state intrusion attempt with the same visual weight as a commodity malware scan. The dashboard must embed threat actor profile data — including origin, motivation, known campaigns, and TTP fingerprints — directly into the alert enrichment layer so that attribution is visible within the first 10 seconds of examining an alert.

### Pain Point 6 (Bonus) — No Operational Ground Truth During Incidents
When an incident is active, multiple analysts may be working in parallel, but the dashboard does not surface live operational state: who is investigating which alert, which assets are currently under containment, what the current confidence level of a developing hypothesis is. The dashboard must provide a shared situational awareness layer without requiring analysts to interrupt each other via Slack or a phone call.

---

## 3. Competitive Landscape

### Splunk Enterprise Security (ES)

**What they do well:**
- Correlation search framework is mature and powerful. Analysts who know SPL can build extremely precise detection logic.
- The "Notable Events" queue gives a clear prioritised triage starting point.
- Risk-Based Alerting (RBA) in Splunk ES 7.x is genuinely intelligent — it aggregates risk scores across entities rather than firing individual alerts, which reduces noise meaningfully.
- Integration ecosystem is unmatched — 2,300+ supported data sources.

**Where they fail:**
- The UI is a monument to 2014 enterprise software design. The glass ceiling is the SPL query bar — everything meaningful requires query knowledge, excluding Tier-1 analysts and slowing Tier-2 analysts.
- No native ambient threat actor attribution. IOC enrichment requires manual pivot to Threat Intel Management module.
- The dashboard canvas (Dashboard Studio) produces beautiful static reports, not operational intelligence surfaces. It is a reporting tool dressed as an operational tool.
- Data density is trapped by a card grid paradigm. The layout cannot adapt to analyst intent — an analyst investigating lateral movement sees the same layout as one doing a threat hunt.
- MITRE ATT&CK coverage is a separate app (ES Content Update), not an ambient indicator on the primary dashboard.

### Microsoft Sentinel

**What they do well:**
- Native Azure integration means cloud-posture and identity signals are first-class citizens, not bolt-ons. For Azure-heavy enterprises, the signal quality on identity-based attacks (e.g., Entra ID compromise, OAuth abuse) is superior to Splunk.
- UEBA is embedded — entity timelines for users and hosts are automatically built without additional configuration.
- Copilot for Security integration (as of late 2025) gives analysts natural-language query capability that reduces SPL-equivalent barriers.
- Pricing model (pay-per-GB ingestion via Azure commitments) is more predictable than Splunk licensing for large organisations.

**Where they fail:**
- The UI is fundamentally an Azure portal widget — it inherits the Azure design language, which is optimised for DevOps and cloud administration, not SOC operations. The visual hierarchy communicates nothing about operational urgency.
- The Incidents list view is a flat table. No visual differentiation between a P1 ransomware precursor and a P3 policy violation beyond a coloured dot.
- Threat intelligence integration (MDTI) is premium-licensed and siloed. The threat actor context that should be ambient is locked behind a separate pane that most analysts never open during active triage.
- Workbooks (the dashboard layer) are static reports. There is no intent-adaptive layout.
- The platform penalises analysts who are not comfortable with KQL. The query-first paradigm creates the same bottleneck Splunk has, just with a different query language.

### CrowdStrike Falcon

**What they do well:**
- The Falcon platform is the best example of alert-context fusion in the market. When a detection fires, the analyst immediately sees: the process tree, the network connections, the parent process, the user context, and a plain-language AI narrative describing what happened. No pivot required.
- Threat Graph (the proprietary graph database) is genuinely impressive — it surfaces lateral movement paths and entity relationships that a SIEM cannot produce without manual correlation.
- The Adversary Intelligence module surfaces threat actor profiles with extraordinary detail: aliases, origin, motivation, campaign history, and live detection correlation. This is the closest any competitor gets to solving Pain Point 5.
- Falcon Overwatch (MDR) integration gives in-platform human threat hunter context — analysts can see when a Falcon expert has flagged something.

**Where they fail:**
- Falcon is primarily an EDR/XDR platform. It is not a SIEM and cannot replace one. Log coverage outside of endpoint telemetry requires Falcon LogScale (formerly Humio), which is a separate product with a separate UI. The unified threat intelligence surface breaks the moment you need to correlate cloud, network, or application logs.
- The dashboard is visually dated by 2026 standards. It is functional but not premium. The visual language communicates "enterprise software" not "intelligence agency."
- The Adversary Intelligence is a read-heavy, report-style interface. It is excellent for threat hunting and briefing preparation but does not surface as ambient operational context during active triage.
- Customisability is limited. Analysts cannot meaningfully adapt the primary dashboard surface to their operational role or current investigation context.

### Elastic SIEM (Elastic Security)

**What they do well:**
- The open-source foundation means that advanced analysts can customise detection rules, ML jobs, and dashboards to an extent no proprietary SIEM permits.
- Detection Engine with prebuilt rules mapped to MITRE ATT&CK is genuinely useful for rapid coverage assessment.
- Timeline investigation view is one of the better-designed investigation workspaces in the market — it allows analysts to build a case narrative directly in the platform.
- Entity analytics (host and user risk scoring) is well-integrated and computationally cheaper to run than equivalent Splunk or Sentinel features.

**Where they fail:**
- The default Kibana UI is the weakest visual design of all four competitors. It communicates nothing about urgency, threat context, or operational state. It reads as a data analytics tool, not a security operations surface.
- ML-based anomaly detection produces a high false positive rate out of the box. Tuning requires significant analyst time and ML expertise — most SOC teams cannot invest this.
- Threat intelligence integration is community-driven and inconsistent. The quality of threat actor data depends entirely on which feeds the team has configured.
- No ambient MITRE ATT&CK coverage indicator on the primary dashboard. Coverage is a separate Lens dashboard that most teams configure once and never update.
- Scalability at very high ingest volumes (>500GB/day) requires significant infrastructure expertise. This is not a dashboard problem but it gates the platform's premium positioning.

### Competitive Summary Table

| Capability | Splunk ES | Sentinel | CrowdStrike | Elastic |
|---|---|---|---|---|
| Alert-context fusion at triage | Poor | Moderate | Excellent | Poor |
| Threat actor attribution ambient | None | None | Moderate | None |
| MITRE ATT&CK as ambient indicator | Separate app | None | None | Separate dashboard |
| Intent-adaptive layout | None | None | None | None |
| Temporal threat momentum | None | None | None | None |
| Visual premium (2026 bar) | Poor | Poor | Moderate | Very Poor |
| Query-free triage path | None | Partial (Copilot) | Good | None |

**Market gap ThreatSaga must exploit:** No competitor surfaces threat actor attribution, MITRE coverage, and temporal momentum as ambient, always-visible operational context. Every competitor requires at minimum one pivot or query to access this data. ThreatSaga's primary differentiator is zero-pivot intelligence fusion.

---

## 4. 2026 Design Trend — Premium Enterprise Security UI

### What "Premium" Means in 2026

The 2026 bar for enterprise security UI has been set by a convergence of three forces: the maturation of glassmorphism from consumer trend to enterprise design language, the emergence of spatial UI principles from AR/VR interfaces being applied to 2D screens, and the AI-assisted triage paradigm which changes the visual contract between the analyst and the data.

**Glassmorphism Matured — From Trend to System**
The 2021–2023 glassmorphism wave produced a lot of decorative blur effects with no structural function. By 2025–2026, leading enterprise security vendors and financial trading platforms have moved to "functional glass" — layered depth planes where the degree of blur and opacity communicates the information hierarchy. Background data streams are 10% opacity. Mid-ground operational data is 60–70% opacity. Foreground critical alerts are 90%+ opacity with a subtle cyan or red border glow. The depth communicates urgency without colour alone — this is critical for operators in low-light NOC environments.

**Spatial Information Architecture**
Inspired by the heads-up display paradigm from military and aerospace interfaces (specifically the F-35 HMDS and modern AWACS operator consoles), 2026 premium security UIs use the concept of "operational zones" rather than "pages" or "panels." The screen is treated as a continuous operational surface with distinct zones: a persistent global threat status zone (top-left anchor, always visible), an active investigation focal zone (centre, largest area, context-adaptive), and a peripheral intelligence zone (right rail, scrollable, ambient). This is not a sidebar + card grid — it is a spatial map of the analyst's attention with the most urgent data in the highest-attention zone.

**Data Density Without Cognitive Overload**
The Bloomberg Terminal remains the gold standard for justified data density. Premium 2026 security UIs borrow its philosophy: maximum information per unit of screen space, but structured by strict typographic hierarchy and whitespace rhythm that allows the eye to parse at speed. This means 14px body text, 12px captions, JetBrains Mono for machine data, zero decorative elements, and whitespace that is earned by the hierarchy rather than added as padding.

**AI Triage Confidence as Visual Grammar**
By 2026, AI-assisted triage is standard in the premium tier. The UI must express AI confidence as a visual primitive — not a percentage badge, but as a visual weight modifier. High-confidence AI enrichment is rendered with full opacity and a solid accent border. Low-confidence enrichment is rendered at 60% opacity with a dashed border. This trains analysts to calibrate their trust in AI outputs without reading a number.

**Ambient State vs. Active State**
Premium 2026 UIs clearly distinguish between ambient monitoring mode (analyst is observing, no active incident) and active investigation mode (analyst is engaged with a specific threat). The transition between these states is a purposeful animation — the layout re-weights itself toward the investigation focal zone. This is the "Intent-Based UI" principle from the ThreatSaga Prime Directive expressed as a concrete interaction pattern.

---

## 5. Psychological Principles

### Hick's Law — Decision Speed Degrades Logarithmically with Choice Count
Hick's Law (Hick & Hyman, 1952) states that the time to make a decision increases logarithmically with the number of choices. In a SOC context, this means that an alert triage queue with 200 undifferentiated items imposes a logarithmically higher decision cost than one with 10 pre-ranked items. The dashboard must reduce the effective choice set to the 5–10 most operationally relevant items at any moment. Everything else is accessible but not visible. This is achieved through AI-pre-ranked triage queues, not through filtering — filtering requires active analyst effort. Pre-ranking is ambient.

**Dashboard Implication:** The primary alert queue must surface a maximum of 8 items at default view, with the ranking computed from a fusion of severity, asset criticality, threat actor attribution confidence, and temporal momentum. The analyst makes one decision — which of 8 items to investigate — not which of 800.

### Fitts's Law — Acquisition Time is a Function of Target Distance and Size
Fitts's Law (Fitts, 1954) states that the time to move to a target is proportional to the distance and inversely proportional to the target size. In a high-stress SOC environment, motor accuracy degrades under cognitive load. Actions the analyst must take under active incident conditions — acknowledging an alert, opening a process tree, initiating a containment action — must be large, close to the current focal point, and never require a menu traversal.

**Dashboard Implication:** Primary triage actions (Investigate, Escalate, Suppress) must be immediate children of each alert card with a minimum touch target of 44x44px (WCAG 2.5.5). No action that an analyst might need in the first 30 seconds of triage may be buried in a dropdown or a right-click context menu.

### Signal Detection Theory — Sensitivity vs. Specificity Trade-off
Signal Detection Theory (Green & Swets, 1966) models the analyst as a signal detector who must balance hit rate against false alarm rate. A dashboard that increases visual salience for every alert simultaneously raises the false alarm rate — everything looks equally urgent, so the analyst habituates to urgency signals and misses real threats (alarm fatigue). Conversely, a dashboard that aggressively filters reduces false alarms but risks true misses.

**Dashboard Implication:** The severity colour system (cyan for informational, amber for medium, red for critical) must be applied sparingly. Red must be reserved for genuinely critical events — not "high severity" events. If red is used for more than 5–10% of visible alerts at any time, the contrast signal degrades and alarm fatigue sets in. The dashboard must enforce this through AI-scored priority thresholds, not through analyst-configured severity filters.

### Change Blindness — Unannounced State Changes Are Invisible
Change Blindness (Rensink, O'Regan & Clark, 1997) is the failure to detect changes in a visual scene when the change occurs during a saccade or is not accompanied by a motion cue. In a live threat intelligence dashboard, new alerts appearing silently in a list or a counter incrementing without motion are highly susceptible to change blindness — analysts miss them. This is a documented failure mode in SOC environments (referenced in multiple SANS SOC survey reports).

**Dashboard Implication:** Every state change that represents a new threat event must be accompanied by a purposeful micro-animation. The ThreatSaga motion system (200ms fade-in + translateY(8px) entrance) satisfies this requirement. New critical alerts must additionally trigger a subtle border pulse on the accent-red colour for 2 cycles (not indefinitely — indefinite pulse creates noise that habituates). This is the minimum viable change announcement to defeat change blindness.

### Attentional Spotlight — Pre-attentive Processing and the Visual Pop-out Effect
Treisman & Gelade (1980) established that certain visual features — colour, motion, size, and orientation — are processed pre-attentively and do not require focused attention to detect. This is the "pop-out effect." The dashboard must engineer pre-attentive differentiation for the most critical threat signals, so that a Tier-2 analyst scanning the screen at speed can locate the highest-priority item without reading a single word.

**Dashboard Implication:** Critical threat items (severity level 4–5) must differ from ambient items on at least two pre-attentive dimensions simultaneously: colour (accent-red vs. muted text) AND size (slightly larger card height or bolder typography weight). Using two pre-attentive dimensions simultaneously produces near-instant pop-out detection regardless of the total number of items on screen.

### Miller's Law — Working Memory Capacity is 7 ± 2 Chunks
Miller (1956) established that working memory can hold approximately 7 plus or minus 2 independent chunks of information simultaneously. An analyst evaluating a threat must hold the alert details, the asset context, the threat actor profile, the MITRE technique, and the temporal context simultaneously. That is already 5 chunks, filling most of working memory. Any additional information that is not pre-fused into one of those chunks will displace an existing chunk — causing the analyst to forget something critical.

**Dashboard Implication:** Alert cards must display pre-fused context, not raw data fields. "APT29 — Spearphishing Link — T1566.001 — Finance-DC-01 (Crown Jewel) — Accelerating" is one chunk. Displaying the alert ID, raw log source, raw IP, MITRE ID, and asset hostname as five separate fields is five chunks. The dashboard must do the fusion work so the analyst's working memory can focus on the decision, not the aggregation.

---

## 6. Information Architecture — Core Data Modules

These are the 8–10 modules that must be surfaced on the Threat Intelligence Dashboard, ordered by operational priority for an active SOC shift.

### Module 1 — Operational Threat Status Strip (Persistent, Top Anchor)
A single horizontal strip, always visible, that communicates the current threat posture of the entire monitored environment in one glance. Displays: active incident count by severity (colour-coded numerical counters), current threat level (a five-state indicator: Nominal, Elevated, Guarded, High, Critical — drawn from DEFCON-style language to match the intelligence agency aesthetic), time since last state change, and the one active threat actor currently posing the highest confirmed risk. This strip never scrolls out of view. It is the operational ground truth.

### Module 2 — Priority Triage Queue (Left Focal Zone, Primary Interaction Surface)
The pre-ranked, AI-fused alert queue. Maximum 8 items visible at default view. Each card surfaces: severity indicator (pre-attentive colour + size), the fused one-line narrative (threat actor + technique + asset + momentum), the confidence score expressed as visual opacity weight, and three immediate action targets (Investigate, Escalate, Suppress). The ranking algorithm fuses: CVSS-equivalent severity, asset criticality score, threat actor APT designation, temporal momentum (is activity accelerating), and analyst workload state. This is the module that eliminates Pain Points 1, 5, and 6.

### Module 3 — Active Incident Timeline (Centre Focal Zone, Context-Adaptive)
A temporal visualisation of the current most active incident rendered as a kill-chain progression strip. Uses MITRE ATT&CK stage labels (Initial Access → Execution → Persistence → Privilege Escalation → Defence Evasion → Credential Access → Discovery → Lateral Movement → Collection → Exfiltration/Impact) as the horizontal axis. Each confirmed detection event is plotted as a node on the appropriate stage. Analyst sees: how far the adversary has progressed, which stages are confirmed vs. suspected, and the velocity of progression (time deltas between stage nodes). This eliminates Pain Point 3 (temporal blindness) and Pain Point 4 (MITRE coverage blindness).

### Module 4 — Global Threat Heatmap (Centre Focal Zone, Lower Section)
A D3.js-rendered world map visualising the geographic origin and distribution of current threat activity. Uses a dual-layer system: the base map renders infrastructure-level threat activity (C2 communications, scanning, brute force sources) as low-opacity heat gradients. Foreground renders confirmed adversary attribution as larger, labelled origin markers. Analysts can filter by threat actor, campaign, or technique family. This is an ambient intelligence module — it provides geopolitical context without requiring analyst action.

### Module 5 — Threat Actor Intelligence Panel (Right Rail, Ambient)
A compact intelligence brief on the threat actor currently judged most active against the monitored environment. Displays: actor designation (APT29, FIN7, etc.), nation-state attribution, motivation classification (espionage, financial, destructive), currently active campaign name, known TTPs mapped to ATT&CK, and a live signal — "last confirmed TTP match: 2 hours ago." This panel is context-adaptive: when the analyst selects a specific alert in the Triage Queue, this panel updates to show the threat actor most associated with that alert's technique signature. Eliminates Pain Point 5.

### Module 6 — IOC Feed & Enrichment Rail (Right Rail, Scrollable)
A live-updating stream of newly ingested Indicators of Compromise, pre-enriched with: VirusTotal reputation, passive DNS history, first-seen date, and associated threat actor campaigns. Items are filtered to show only IOCs relevant to the monitored environment's asset profile (e.g., only Windows process IOCs if the environment is 90% Windows endpoints). The scrollable rail does not distract from the focal zone because it updates with a 300ms ease-in-out transition, not an instant refresh.

### Module 7 — MITRE ATT&CK Coverage Matrix (Lower Section, Ambient Indicator)
A compressed, always-visible ATT&CK matrix heatmap rendered at a scale that fits the lower section without dominating the layout. Colour encodes three states: Dark (no detection coverage), Amber (coverage exists but no recent alerts), Cyan (active detection firing). The analyst reads coverage state at a glance without a separate screen or query. During an incident, the matrix highlights the techniques associated with the active kill chain, showing the analyst which adjacent techniques they have and do not have coverage for. Eliminates Pain Point 4.

### Module 8 — Asset Risk Pulse (Top-Right, Persistent)
A live-updating ranked list of the 5 highest-risk assets in the environment at this moment. Each asset entry shows: hostname, asset criticality classification (Crown Jewel / High Business Impact / Standard), current risk score, and the single highest-priority alert associated with that asset. This gives Tier-2/Tier-3 analysts immediate clarity on which assets are most exposed, independently of the alert queue order. During a lateral movement incident, this module will show the path of propagation before the analyst has to query for it.

### Module 9 — Detection Velocity Sparklines (Integrated into Status Strip or Module Borders)
Micro-sparklines embedded into module headers (not standalone charts) that show the alert volume for that module's domain over the past 4 hours. These are 40px-tall single-colour line charts rendered in accent-cyan, requiring zero interaction. They answer the question "is this getting worse or better?" in under 100ms of visual processing time. A flat or declining sparkline tells the analyst the situation is stabilising. A sharply rising sparkline triggers pre-attentive attention even without a colour change.

### Module 10 — Collaborative Investigation State (Integrated Overlay, Ambient)
A low-visibility overlay layer showing which alerts are currently being actively investigated by other analysts (identified by avatar/initials, not full name for privacy), which alerts are pending case escalation, and which assets are currently under containment action. This is not a chat interface — it is pure state visualisation. An alert being investigated by another analyst is overlaid with a subtle cyan border and the investigator's initials. This eliminates Pain Point 6 (no operational ground truth) without introducing communication overhead.

---

## 7. Layout Recommendation for the Creative Director

**Directive: The Operations Console Architecture**

Do not build a sidebar, a top nav bar, and a card grid. Build an Operations Console — a continuous spatial surface modelled on the physical layout of a military intelligence operations centre: a large central display (the main screen), flanking data streams on the periphery, and a persistent command strip at the top that never changes regardless of investigative context.

### Spatial Zone Specification

**Zone Alpha — Command Strip (Full Width, Top, Fixed Height: 48px)**
This is not a navigation bar. It has no menu items, no hamburger, no breadcrumbs. It displays exactly: the ThreatSaga wordmark (left), the Operational Threat Status Strip (Module 1, centre), and three operator state controls (right): current analyst identity, shift context toggle (Monitoring / Investigation / Threat Hunt), and a full-screen kill switch. Nothing else. This strip is treated as if it were bolted to the ceiling of the operations centre — it does not move, it does not scroll, it does not animate except for the alert counters updating.

**Zone Beta — Priority Triage Console (Left Column, 28% width, full height below Alpha)**
This is the Priority Triage Queue (Module 2) and the Asset Risk Pulse (Module 8) stacked vertically. The triage queue takes 70% of this column's height. The asset risk pulse takes 30%. This column is the analyst's primary decision-making surface. It has the highest visual weight of any zone — slightly elevated glass panel opacity (75% vs. 60% for flanking zones), slightly warmer border glow. The analyst's eye should naturally anchor here at the start of every triage cycle.

**Zone Gamma — Investigation Stage (Centre, 44% width, full height below Alpha)**
This is the largest zone and the most context-adaptive. In ambient monitoring mode (no active investigation), it renders: the Active Incident Timeline (Module 3) in the upper 60% and the Global Threat Heatmap (Module 4) in the lower 40%. When the analyst clicks an alert in Zone Beta, Zone Gamma transitions (300ms ease-in-out) to a full Investigation Workspace: the selected alert's process tree, network graph, and log timeline occupy the full zone, with the MITRE ATT&CK stage highlighted. This is the Intent-Based UI principle from the Prime Directive expressed as a spatial layout behaviour.

**Zone Delta — Intelligence Rail (Right Column, 28% width, full height below Alpha)**
The Threat Actor Intelligence Panel (Module 5), the IOC Feed Rail (Module 6), and the Collaborative Investigation State (Module 10) occupy this column. The column scrolls independently. Items in this rail update with 300ms easing — never instant, never jarring. The rail's visual weight is the lowest of the three columns — it is background intelligence context, not primary decision surface. Glass panel opacity: 50%. Text is predominantly secondary colour (#94A3B8), upgrading to primary (#F1F5F9) only for newly matched items.

**Zone Epsilon — ATT&CK Matrix Bar (Full Width, Bottom, Fixed Height: 80px)**
The MITRE ATT&CK Coverage Matrix (Module 7) and the Detection Velocity Sparklines (Module 9) are fused into a single persistent bar at the bottom of the screen. This bar is to the bottom of the layout what the Command Strip is to the top — it never scrolls away. It is the operational map of the analyst's detection coverage. In ambient mode it is low-opacity. When an active investigation selects a specific alert, the techniques relevant to that alert's kill chain illuminate in accent-cyan, and adjacent uncovered techniques illuminate in accent-amber. The analyst reads their exposure at a glance.

### Aesthetic Instruction for the Creative Swarm

The visual precedents for this layout are: the NASA Mission Control console (structured zone discipline, information hierarchy), the AWACS operator display (peripheral ambient data feeding a central focal zone), and the Bloomberg Terminal (justified data density, typographic hierarchy as the primary visual grammar). It is none of these aesthetically — it is ThreatSaga's own vocabulary — but it inherits their operational philosophy.

The glass layering must create physical depth: the background (#020408) sits at Z=0. Module panels float at Z=1 with 40px blur. Alert cards that are active sit at Z=2 with 20px blur and a 1px accent-cyan border glow. Dragged or selected items sit at Z=3 with 8px blur and a brighter 2px border. This depth system communicates focus state without colour alone.

No decorative gradients. No abstract waveforms as backgrounds. No 3D globe spinning for the sake of visual flair. If an element is on the screen, it is on the screen because it carries information that an analyst needs. Everything else is silence.

The Abhinav Kadam watermark appears in the lower-right corner of Zone Epsilon — monospaced, 11px, 15% opacity, tracked at +0.1em. It is present but not legible without deliberate focus. It is the signature of a craftsman who is confident their work does not need a logo to prove its quality.

---

## Researcher's Summary for the Creative Director

The single most important finding from this Logic Map is that **every major competitor has failed to solve the same problem: zero-pivot intelligence fusion at the moment of triage.** Every analyst who uses Splunk, Sentinel, CrowdStrike, or Elastic must leave the primary triage view — at minimum once, often multiple times — to access the threat actor context, MITRE coverage state, or temporal momentum data they need to make a triage decision. This is not a missing feature. This is a structural failure of their information architecture.

ThreatSaga's Threat Intelligence Dashboard must make zero-pivot fusion its defining characteristic. The analyst should be able to make a fully informed triage decision — severity, attribution, asset criticality, kill-chain position, coverage gap, and peer investigation state — without leaving the primary screen. If they must click to investigate, that click should be a choice, not a necessity.

The layout recommendation (Operations Console Architecture) is the spatial expression of this principle. Every zone is designed to provide a specific type of context that the analyst would otherwise have to pivot to retrieve. The zones are not "features" or "widgets" — they are the fused operational intelligence that a Tier-2 analyst needs to protect their environment, surfaced at the right visual weight, in the right spatial position, at the right moment in their cognitive workflow.

This is what a CISO pays £50,000 per year for.

---

*Logic Map produced by Research Lead, ThreatSaga Plot A: Strategy & Research Swarm.*
*Cleared for handoff to Creative Swarm (Plot B). No visual output in this document — all layout specifications are directional instructions for the Creative Director.*
*Cite this document as: `threat-intelligence-dashboard-logic-map.md`, version 1.0, 2026-03-05.*
