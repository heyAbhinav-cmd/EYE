export type Severity = "critical" | "high" | "medium" | "low" | "info";

export type TelemetryEnvelope<T = unknown> = {
  event_id: string;
  event_type: string; // e.g. "alert"
  timestamp: string;  // ISO string
  data_source: string;
  schema_version: string;
  session_id?: string;
  org_id?: string;
  payload: T;
};

export type AlertPayload = {
  alert_id: string;
  title: string;
  severity: Severity;
  origin_ip?: string;
  asset_name?: string;
  status?: "new" | "ack" | "investigating" | "resolved";
};

export type AlertEvent = TelemetryEnvelope<AlertPayload>;
