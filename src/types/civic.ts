export type IssueCategory =
  | 'pothole'
  | 'garbage'
  | 'streetlight'
  | 'water_leak'
  | 'drainage'
  | 'other';

export type ComplaintStatus =
  | 'received'
  | 'needs_review'
  | 'verified'
  | 'in_progress'
  | 'resolved'
  | 'rejected';

export type IncidentStatus =
  | 'received'
  | 'needs_review'
  | 'verified'
  | 'in_progress'
  | 'resolved'
  | 'rejected';

export type SeverityLevel = 1 | 2 | 3 | 4 | 5;

export type UserRole = 'citizen' | 'admin';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface ProfileRow {
  id: string;
  role: UserRole;
}

export interface IncidentRow {
  id: string;
  category: IssueCategory;
  severity: SeverityLevel;
  priority_score: number;
  department: string;
  complaint_count: number;
  status: IncidentStatus;
  lat: number;
  lng: number;
  letter: string | null;
  created_at: string;
}

export interface ComplaintRow {
  id: string;
  user_id: string;
  photo_url: string;
  note: string | null;
  lat: number;
  lng: number;
  status: ComplaintStatus;
  category: IssueCategory | null;
  severity: SeverityLevel | null;
  ai_description: string | null;
  confidence: number | null;
  incident_id: string | null;
  created_at: string;
}

export interface AgentLogRow {
  id: string;
  complaint_id: string;
  step: string;
  input: Record<string, unknown> | null;
  output: Record<string, unknown> | null;
  created_at: string;
}

export interface LandingStat {
  id: string;
  label: string;
  value: number;
  suffix: string;
  decimals?: number;
  detail: string;
}

export interface SubmitComplaintInput {
  photoFile?: File | null;
  photoDataUrl?: string;
  note: string;
  lat: number;
  lng: number;
  voiceLanguage?: string;
  voiceAudioUrl?: string;
}

export interface SwiftServiceResponse {
  category?: IssueCategory;
  severity?: SeverityLevel;
  description?: string;
  confidence?: number;
  department?: string;
  priority_score?: number;
  incident_id?: string;
  is_duplicate?: boolean;
  status?: ComplaintStatus;
}

export interface AIAnalysisResult {
  complaint: ComplaintRow;
  category: IssueCategory | null;
  severity: SeverityLevel | null;
  description: string;
  department: string;
  confidence: number | null;
  priorityScore: number | null;
  incidentId: string | null;
  isDuplicate: boolean;
  needsReview: boolean;
  edgeFunctionFailed: boolean;
  voiceLanguage?: string;
  voiceAudioUrl?: string;
}

export interface AdminNeedsReviewItem {
  complaint: ComplaintRow;
  validatorReason: string | null;
  validatorLog: AgentLogRow | null;
}
