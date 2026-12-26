export type Role = 'CLIENT' | 'EMPLOYEE' | 'DEMO_CLIENT' | 'DEMO_EMPLOYEE';

export type RequestStatus =
  | 'SUBMITTED'
  | 'ANALYZED'
  | 'ANALYSIS_FAILED'
  | 'AWAITING_CLIENT'
  | 'UNDER_REVIEW'
  | 'APPROVED';

export type BriefStatus = 'DRAFT' | 'AWAITING_CLIENT' | 'READY_FOR_REVIEW' | 'APPROVED';

export type QuestionStatus = 'PENDING' | 'ANSWERED';

export type BriefCategory =
  | 'pages/features'
  | 'design/UI'
  | 'payments'
  | 'integrations'
  | 'tech stack'
  | 'timeline'
  | 'budget'
  | 'content'
  | 'hosting/maintenance'
  | 'other';

export interface ConfirmedItem {
  id: string;
  category: BriefCategory;
  requirement: string;
  sourceQuote: string;
}

export interface UnclearItem {
  id: string;
  category: BriefCategory;
  requirement: string;
  reason: string;
  sourceQuote: string;
}

export interface MissingItem {
  id: string;
  category: BriefCategory;
  decisionNeeded: string;
  whyItMatters: string;
}

export interface ClarificationQuestionItem {
  id: string;
  question: string;
  relatedItemId: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ChecklistItem {
  id: string;
  task: string;
  category: BriefCategory;
}

export interface BriefContent {
  projectSummary: string;
  projectType: string;
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  clarificationQuestions: ClarificationQuestionItem[];
  checklist: ChecklistItem[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface ClientRequestSummary {
  id: string;
  title: string;
  originalText: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  pendingQuestionsCount: number;
  hasApprovedBrief: boolean;
  latestBriefVersion: number | null;
}

export interface ClarificationResponseData {
  id: string;
  answerText: string;
  answeredAt: string;
}

export interface QuestionData {
  id: string;
  question: string;
  relatedItemId: string;
  status: QuestionStatus;
  createdAt: string;
  briefVersion?: number;
  askedBy?: { id: string; name: string } | null;
  response?: ClarificationResponseData | null;
}

export type ChangeSource =
  | 'INITIAL_ANALYSIS'
  | 'CLIENT_RESPONSE'
  | 'EMPLOYEE_EDIT'
  | 'AI_BRIEF_GENERATION';

export interface UnresolvedBriefItem {
  id: string;
  topic: string;
  status: 'UNCLEAR' | 'MISSING';
  detail: string;
}

export interface StructuredBrief {
  overview: string;
  objectives: string[];
  confirmedFeatures: string[];
  deliverables: string[];
  agreedDeadlines: string[];
  constraints: string[];
  dependencies: string[];
  acceptanceCriteria: string[];
  unresolvedItems: UnresolvedBriefItem[];
  generatedAt?: string;
}

export type RiskType =
  | 'scope_conflict'
  | 'dependency'
  | 'timeline_concern'
  | 'budget_concern'
  | 'ambiguity_risk';

export type RiskSeverity = 'high' | 'medium' | 'low';
export type RiskStatus = 'OPEN' | 'ACKNOWLEDGED' | 'DISMISSED';

export interface RiskObservation {
  id: string;
  type: RiskType;
  severity: RiskSeverity;
  title: string;
  explanation: string;
  suggestedAction: string;
  relatedItemIds: string[];
  status: RiskStatus;
  employeeNote?: string;
}

export interface RiskAnalysis {
  overallAssessment: string;
  uncertaintyNote: string;
  risks: RiskObservation[];
  generatedAt?: string;
}

export interface DiffEntry {
  bucket: 'confirmed' | 'unclear' | 'missing' | 'checklist';
  id: string;
  label: string;
  category: string;
  changeType: 'added' | 'modified' | 'removed';
  before?: string;
  after?: string;
}

export interface BriefDiffResponse {
  from: {
    version: number;
    changeSource: ChangeSource;
    changeSummary: string | null;
    createdAt: string;
    createdBy: { id: string; name: string } | null;
  };
  to: {
    version: number;
    changeSource: ChangeSource;
    changeSummary: string | null;
    createdAt: string;
    createdBy: { id: string; name: string } | null;
  };
  diff: {
    summary: { added: number; modified: number; removed: number };
    entries: DiffEntry[];
    projectSummaryChanged: boolean;
    previousSummary: string;
    currentSummary: string;
  };
}

export interface BriefData {
  id: string;
  version: number;
  content: BriefContent;
  structuredBrief?: StructuredBrief | null;
  riskAnalysis?: RiskAnalysis | null;
  changeSource?: ChangeSource;
  changeSummary?: string | null;
  createdBy?: { id: string; name: string } | null;
  createdAt?: string;
  status: BriefStatus;
  approvedAt: string | null;
  approvedBy?: { id: string; name: string; email?: string } | null;
  questions?: QuestionData[];
}

export interface ClientRequestDetailData {
  id: string;
  title: string;
  originalText: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  approvedBrief: BriefData | null;
  questions: QuestionData[];
}

export interface PendingQuestionSummary {
  id: string;
  question: string;
  relatedItemId: string;
  status: QuestionStatus;
  createdAt: string;
  askedBy: { id: string; name: string } | null;
  briefId: string;
  briefVersion: number;
  request: {
    id: string;
    title: string;
    status: RequestStatus;
  };
}

export interface AdminRequestSummary {
  id: string;
  title: string;
  originalText: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  client: { id: string; name: string; email: string };
  latestBrief: {
    id: string;
    version: number;
    status: BriefStatus;
    approvedAt: string | null;
    answeredQuestionsCount: number;
    completenessScore?: number;
  } | null;
}

export interface AdminRequestDetailData {
  id: string;
  title: string;
  originalText: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  client: { id: string; name: string; email: string };
  briefs: BriefData[];
}
