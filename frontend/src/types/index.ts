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

export interface BriefData {
  id: string;
  version: number;
  content: BriefContent;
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
