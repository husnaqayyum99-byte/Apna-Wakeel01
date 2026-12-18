export type AppLanguage = 'en' | 'ur' | 'roman';

export type LegalDomainId =
  | 'identity_docs'
  | 'family_marriage'
  | 'child_protection'
  | 'harassment_protection'
  | 'fraud_cybercrime'
  | 'land_property'
  | 'inheritance_succession'
  | 'accidents_traffic'
  | 'police_fir';

export type VerificationStatus = 'Verified' | 'Unavailable';

export interface ClarificationQuestion {
  id: string;
  question: string;
  options: string[];
  required: boolean;
}

export interface LegalCitation {
  codeId: string;
  sourceDatabase: string;
  actTitle: string;
  sectionRef: string;
  jurisdiction: string;
  officialUrl: string;
  verifiedDate: string;
  verificationStatus: VerificationStatus;
  excerpt: string;
}

export interface RoadmapStep {
  stepNumber: number;
  title: string;
  description: string;
  estimatedTime: string;
  officeOrPortal: string;
  verificationStatus: VerificationStatus;
  citationCodeId?: string;
}

export interface RequiredDocumentItem {
  id: string;
  name: string;
  details: string;
  mandatory: boolean;
  verificationStatus: VerificationStatus;
}

export interface AuthorityDetails {
  departmentName: string;
  officeLevel: string;
  addressGuidance: string;
  contactNumber: string;
  officeHours: string;
  portalUrl: string;
  verificationStatus: VerificationStatus;
}

export interface LegalAidContact {
  id: string;
  name: string;
  coverage: string;
  phone: string;
  category: 'Emergency' | 'KP & Chitral' | 'National';
  services: string;
  address?: string;
}

export interface UnverifiedNotice {
  topic: string;
  reason: string;
  status: 'Unavailable';
}

export interface RoadmapPayload {
  summaryTitle: string;
  plainLanguageSummary: string;
  domain: LegalDomainId;
  domainLabel: string;
  jurisdiction: string;
  district: string;
  urgency: 'Routine' | 'Priority' | 'Urgent';
  disclaimer: string;
  overallVerification: VerificationStatus;
  authority: AuthorityDetails;
  steps: RoadmapStep[];
  documents: RequiredDocumentItem[];
  citations: LegalCitation[];
  unavailableClaims: UnverifiedNotice[];
  legalAidContacts: LegalAidContact[];
  agentTrace: {
    classifierDomain: LegalDomainId;
    retrievedProvisionCount: number;
    verifiedCitationCount: number;
    strippedUnverifiedCount: number;
  };
}

export interface NavigateResponse {
  status: 'clarification_needed' | 'roadmap_ready';
  domain: LegalDomainId;
  clarifications?: ClarificationQuestion[];
  roadmap?: RoadmapPayload;
  savedRoadmapId?: number;
}

export interface SavedRoadmapRecord {
  id: number;
  title: string;
  queryText: string;
  language: AppLanguage;
  province: string;
  district: string;
  domain: LegalDomainId;
  clarifications: Record<string, string> | null;
  roadmapJson: RoadmapPayload;
  checkedDocuments: string[];
  completedSteps: number[];
  createdAt: string;
  updatedAt: string;
}
