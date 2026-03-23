// Exact match to DATA-MODELS.md Case + CaseUpdate contracts
export interface CaseUpdate {
  timestamp: string;
  authorId: string;
  content: string;
}

export interface Case {
  id: string;
  name: string;
  description: string;
  status: 'open' | 'in_progress' | 'pending_review' | 'closed';
  assignee: string;
  createdAt: string;
  updatedAt: string;
  incidentIds: string[];
  updates: CaseUpdate[];
  evidenceLinks: string[];
}

export type CaseStatus = Case['status'];

export interface CaseListResponse {
  data: Case[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface CaseFilters {
  status?: CaseStatus | '';
  q?: string;
  page?: number;
  pageSize?: number;
  sortBy?: keyof Pick<Case, 'createdAt' | 'updatedAt' | 'status'>;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateCasePayload {
  name: string;
  description: string;
  assignee: string;
  incidentIds: string[];
}
