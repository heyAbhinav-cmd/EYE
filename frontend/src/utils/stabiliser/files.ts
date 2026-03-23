// src/utils/stabiliser/files.ts
import { extractArray, safeStr, safeBool, normalisePagination } from './base';

const VALID_CLEARANCES = ['A', 'B', 'C', 'D', 'E'];

export interface StabilisedFile {
  id: string;
  name: string;
  uploadedBy: string;
  date: string;
  size: string;
  clearance: string;
  category: string;
  isNew: boolean;
}

export function normaliseFile(raw: unknown): StabilisedFile {
  const r = raw as Record<string, unknown>;
  const rawClearance = safeStr(r?.clearance || r?.clearance_level || r?.level, 'E').toUpperCase();
  return {
    id: safeStr(r?.id || r?.file_id, `FILE-${Date.now()}`),
    name: safeStr(r?.name || r?.filename || r?.file_name, 'unnamed'),
    uploadedBy: safeStr(r?.uploadedBy || r?.uploaded_by || r?.author || r?.user, 'Unknown'),
    date: safeStr(r?.date || r?.upload_date || r?.createdAt || r?.created_at, ''),
    size: safeStr(r?.size || r?.file_size || r?.fileSize, '0 B'),
    clearance: VALID_CLEARANCES.includes(rawClearance) ? rawClearance : 'E',
    category: safeStr(r?.category || r?.type || r?.folder, 'general'),
    isNew: safeBool(r?.isNew || r?.is_new || r?.new),
  };
}

export function normaliseFileList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseFile),
    pagination: normalisePagination(response),
  };
}
