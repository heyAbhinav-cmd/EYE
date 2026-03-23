// src/utils/stabiliser/index.ts

export { normaliseAlert, normaliseAlertList } from './alerts';
export { normaliseIncident, normaliseIncidentList } from './incidents';
export { normaliseAsset, normaliseAssetList } from './assets';
export { normaliseUser, normaliseUserList } from './users';
export { normaliseCase, normaliseCaseList } from './cases';
export { normaliseTrap, normaliseTrapList } from './deception';
export { normaliseSession, normaliseSessionList } from './intruder';
export { normaliseIOC, normaliseIOCList, normaliseDRP, normaliseDRPList, normaliseCVE, normaliseCVEList } from './intel';
export { normaliseServer, normaliseServerList } from './servers';
export { normaliseNotification, normaliseNotificationList } from './notifications';
export { normaliseConversation, normaliseMessage, normaliseMessageList } from './collaboration';
export { normaliseEvent, normaliseEventList } from './calendar';
export { normaliseFile, normaliseFileList } from './files';
export { normaliseAuditLog, normaliseAuditList } from './audit';
export { normaliseDashboard, normaliseDashboardSummary } from './dashboard';

// Re-export base utilities
export { extractArray, extractObject, safeStr, safeNum, safeArr } from './base';

/**
 * EYE STABILISER ENGINE
 *
 * Single normalisation layer between all data sources and frontend.
 *
 * Data flow:
 * SOURCE (Mock Engine or Real Hub) → apiFetch → STABILISER → Frontend State
 *
 * Guarantees:
 * - All arrays are always arrays (never undefined)
 * - All strings are always strings (never null)
 * - All status/severity values are always valid enum values
 * - All dates are always valid ISO strings
 * - Field name differences (camelCase vs snake_case) are absorbed
 * - Case differences (online vs Online) are absorbed
 * - Missing fields get safe defaults
 * - No component ever crashes due to unexpected API shape
 */
