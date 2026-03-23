export type AccountStatus = 'active' | 'locked' | 'disabled';
export type UserRole      = 'A' | 'B' | 'C' | 'D' | 'E';

export interface UserAccount {
  id:          string;
  name:        string;
  email:       string;
  role:        UserRole;
  status:      AccountStatus;
  lastLogin:   string;
  mfaEnabled:  boolean;
  department:  string;
}

export interface IdentityFilters {
  status?:   AccountStatus | '';
  role?:     UserRole      | '';
  q?:        string;
  page?:     number;
  pageSize?: number;
}

export interface IdentityListResponse {
  data: UserAccount[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}
