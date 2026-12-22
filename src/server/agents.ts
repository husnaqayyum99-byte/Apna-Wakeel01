import { GoogleGenAI } from '@google/genai';
import {
  getAllProvisions,
  insertLegalProvisionIfMissing,
  updateMissingLegalProvisionEmbedding,
} from '../db/queries.ts';
import type {
  AppLanguage,
  ClarificationQuestion,
  LegalCitation,
  LegalDomainId,
  NavigateResponse,
  RoadmapPayload,
  VerificationStatus,
} from '../types/legal.ts';
import {
  DOMAIN_META,
  LEGAL_AID_DIRECTORY,
  OFFICIAL_LEGAL_PROVISIONS,
  type OfficialLegalProvisionSeed,
} from './legalKnowledgeBase.ts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-4-hydrogen';

let seedPromise: Promise<void> | null = null;

function extractErrorInfo(err: unknown): { status: number; message: string } {
  const e = err as {
    status?: number;
    statusCode?: number;
    code?: number;
    message?: string;
    data$?: { httpMeta?: { response?: { status?: number } }; error?: { message?: string; status?: string } };
  };
  const status =
    e?.status ??
    e?.statusCode ??
    e?.data$?.httpMeta?.response?.status ??
    (e?.message?.startsWith('503') ? 503 : e?.message?.startsWith('429') ? 429 : 500);
  const rawMessage = e?.data$?.error?.message || e?.message || 'AI service request failed.';
  const cleanMessage = rawMessage.replace(/^\d{3}\s+/, '').trim();
  return { status: typeof status === 'number' ? status : 500, message: cleanMessage };
}

function isRetryableStatus(status: number, message: string): boolean {
  if (status === 429 || status === 503 || status === 504 || status === 500) return true;
  return /high demand|unavailable|overloaded|try again later|temporarily/i.test(message);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

async function createJsonInteraction<T>(params: {
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  fallbackValue?: string;
}): Promise<T> {
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: PRIMARY_MODEL, delayMs: 0 },
    { model: PRIMARY_MODEL, delayMs: 800 },
    { model: FALLBACK_MODEL, delayMs: 1200 },
  ];

  let lastErr: { status: number; message: string } | null = null;

  for (const attempt of attempts) {
    if (attempt.delayMs > 0) await sleep(attempt.delayMs);
    try {
      const interaction = await ai.interactions.create({
        model: attempt.model,
        system_instruction: params.systemInstruction,
        input: params.input,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: params.schema,
        },
      });
      const raw = stripJsonFences(interaction.output_text ?? '') || params.fallbackValue || '{}';
      return JSON.parse(raw) as T;
    } catch (err) {
      const info = extractErrorInfo(err);
      lastErr = info;
      console.warn(
        `Gemini interaction failed (${attempt.model}, status ${info.status}): ${info.message}`,
      );
      // Do not retry auth, missing-key, or bad-request errors
      if (!isRetryableStatus(info.status, info.message)) {
        const fatal = new Error(info.message) as Error & { status?: number };
        fatal.status = info.status;
        throw fatal;
      }
    }
  }

  const finalErr = new Error(
    lastErr?.message || 'Legal analysis service is temporarily busy. Please try again shortly.',
  ) as Error & { status?: number };
  finalErr.status = lastErr?.status ?? 503;
  throw finalErr;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function embedText(text: string): Promise<number[] | null> {
  try {
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: text,
    });
    const vec = result.embeddings?.[0]?.values;
    return Array.isArray(vec) ? vec : null;
  } catch (err) {
    console.warn('Embedding call failed, falling back to keyword scoring:', err);
    return null;
  }
}

export async function ensureKnowledgeBaseSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const existing = await getAllProvisions();
      const existingMap = new Map(existing.map((row) => [row.codeId, row]));

      const missingOrUnembedded = OFFICIAL_LEGAL_PROVISIONS.filter((seed) => {
        const found = existingMap.get(seed.codeId);
        return !found || !found.embedding;
      });

      if (missingOrUnembedded.length === 0) return;

      for (const seed of missingOrUnembedded) {
        const textToEmbed = `${seed.actTitle} ${seed.sectionRef} ${seed.domain} ${seed.summary} ${seed.keywords.join(' ')}`;
        const embedding = await embedText(textToEmbed);
        const existingProvision = existingMap.get(seed.codeId);
        if (existingProvision) {
          if (embedding) {
            await updateMissingLegalProvisionEmbedding(seed.codeId, embedding);
          }
          continue;
        }

        await insertLegalProvisionIfMissing({
          codeId: seed.codeId,
          domain: seed.domain,
          sourceDatabase: seed.sourceDatabase,
          actTitle: seed.actTitle,
          sectionRef: seed.sectionRef,
          jurisdiction: seed.jurisdiction,
          authorityName: seed.authorityName,
          authorityAddressGuidance: seed.authorityAddressGuidance,
          authorityContact: seed.authorityContact,
          authorityHours: seed.authorityHours,
          summary: seed.summary,
          procedureSteps: seed.procedureSteps,
          requiredDocuments: seed.requiredDocuments,
          officialUrl: seed.officialUrl,
          verifiedDate: seed.verifiedDate,
          keywords: seed.keywords,
          embedding,
        });
      }
    } catch (err) {
      seedPromise = null;
      throw err;
    }
  })();

  return seedPromise;
}

interface IntakeClassification {
  domain: LegalDomainId;
  detectedProvince: string;
  detectedDistrict: string;
  urgency: 'Routine' | 'Priority' | 'Urgent';
  cleanSummary: string;
}

const VALID_DOMAINS: LegalDomainId[] = [
  'identity_docs',
  'family_marriage',
  'child_protection',
  'harassment_protection',
  'fraud_cybercrime',
  'land_property',
  'inheritance_succession',
  'accidents_traffic',
  'police_fir',
];

function languageInstruction(lang: AppLanguage): string {
  if (lang === 'ur') {
    return 'Write all user-facing prose, titles, questions, steps, and document labels in clear, respectful Urdu script (اردو). Keep legal code titles/section numbers accurate.';
  }
  if (lang === 'roman') {
    return 'Write all user-facing prose, titles, questions, steps, and document labels in clear, natural Roman Urdu (Pakistani everyday Latin-script Urdu, e.g., "Sab se pehle qareebi thaanay jayen..."). Keep legal code titles/section numbers accurate.';
  }
  return 'Write all user-facing prose, titles, questions, steps, and document labels in clear, plain English accessible to Pakistani citizens.';
}

// Agent 1: Intake & Domain Classifier Agent
async function runClassifierAgent(
  queryText: string,
  selectedDomain?: LegalDomainId,
  province = 'Khyber Pakhtunkhwa',
  district = 'Chitral',
): Promise<IntakeClassification> {
  const parsed = await createJsonInteraction<Partial<IntakeClassification>>({
    systemInstruction:
      'You are the Intake & Domain Classifier Agent for Apna Wakeel (Pakistan & KP civic legal navigation). ' +
      'Classify the user issue into one of the 9 domains: identity_docs, family_marriage, child_protection, harassment_protection, fraud_cybercrime, land_property, inheritance_succession, accidents_traffic, police_fir. ' +
      'Respect the user-selected domain if it clearly aligns, or override only if clearly mismatched. Detect province and district if mentioned in the text, otherwise keep defaults. Assess urgency (Urgent for active danger, missing child, recent assault, or ongoing blackmail; Priority for FIR refusal, eviction, fraud; Routine for certificates/docs).',
    input: JSON.stringify({
      queryText,
      userSelectedDomain: selectedDomain ?? null,
      defaultProvince: province,
      defaultDistrict: district,
    }),
    schema: {
      type: 'object',
      properties: {
        domain: { type: 'string', enum: VALID_DOMAINS },
        detectedProvince: { type: 'string' },
        detectedDistrict: { type: 'string' },
        urgency: { type: 'string', enum: ['Routine', 'Priority', 'Urgent'] },
        cleanSummary: { type: 'string' },
      },
      required: ['domain', 'detectedProvince', 'detectedDistrict', 'urgency', 'cleanSummary'],
    },
  });
  return {
    domain: VALID_DOMAINS.includes(parsed.domain as LegalDomainId)
      ? (parsed.domain as LegalDomainId)
      : (selectedDomain ?? 'police_fir'),
    detectedProvince: parsed.detectedProvince || province,
    detectedDistrict: parsed.detectedDistrict || district,
    urgency: parsed.urgency || 'Priority',
    cleanSummary: parsed.cleanSummary || queryText,
  };
}

// Agent 2: Fact-Checking & Clarification Agent
async function runClarificationAgent(
  queryText: string,
  domain: LegalDomainId,
  language: AppLanguage,
): Promise<{ needsClarification: boolean; questions: ClarificationQuestion[] }> {
  const parsed = await createJsonInteraction<{
    needsClarification?: boolean;
    questions?: ClarificationQuestion[];
  }>({
    systemInstruction:
      'You are the Fact-Checking & Clarification Agent for Apna Wakeel. ' +
      'Determine whether critical procedural facts are missing that materially change which Pakistani/KP department or legal step applies (for example: whether police already refused an FIR, whether harassment is workplace vs online vs domestic, whether inheritance is contested or uncontested, whether CNIC is lost vs expired). ' +
      'If the user prompt is already detailed enough to map directly to an authority and steps, set needsClarification to false. ' +
      'If important procedural details are ambiguous, set needsClarification to true and provide 2 to 3 short, practical questions with 2 to 4 quick-pick options each. ' +
      languageInstruction(language),
    input: JSON.stringify({ queryText, domain }),
    fallbackValue: '{"needsClarification":false,"questions":[]}',
    schema: {
      type: 'object',
      properties: {
        needsClarification: { type: 'boolean' },
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              question: { type: 'string' },
              options: { type: 'array', items: { type: 'string' } },
              required: { type: 'boolean' },
            },
            required: ['id', 'question', 'options', 'required'],
          },
        },
      },
      required: ['needsClarification', 'questions'],
    },
  });

  return {
    needsClarification: Boolean(parsed.needsClarification && parsed.questions && parsed.questions.length > 0),
    questions: (parsed.questions ?? []).slice(0, 3),
  };
}

// Agent 3: Source Retrieval & RAG Agent
async function runSourceRetrievalAgent(
  enrichedQuery: string,
  domain: LegalDomainId,
): Promise<OfficialLegalProvisionSeed[]> {
  await ensureKnowledgeBaseSeeded();
  const dbProvisions = await getAllProvisions();
  const queryVector = await embedText(enrichedQuery);
  const queryTerms = enrichedQuery.toLowerCase().split(/\W+/).filter(Boolean);

  const scored = dbProvisions.map((prov) => {
    let score = 0;
    if (prov.domain === domain) {
      score += 0.35;
    }
    if (queryVector && Array.isArray(prov.embedding)) {
      score += cosineSimilarity(queryVector, prov.embedding) * 0.65;
    } else {
      const haystack = `${prov.actTitle} ${prov.sectionRef} ${prov.summary} ${prov.keywords.join(' ')}`.toLowerCase();
      let matches = 0;
      for (const term of queryTerms) {
        if (term.length > 2 && haystack.includes(term)) matches++;
      }
      score += Math.min(0.65, matches * 0.08);
    }
    return { prov, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const top = scored.slice(0, 4).map((item) => ({
    codeId: item.prov.codeId,
    domain: item.prov.domain,
    sourceDatabase: item.prov.sourceDatabase as OfficialLegalProvisionSeed['sourceDatabase'],
    actTitle: item.prov.actTitle,
    sectionRef: item.prov.sectionRef,
    jurisdiction: item.prov.jurisdiction as OfficialLegalProvisionSeed['jurisdiction'],
    authorityName: item.prov.authorityName,
    authorityAddressGuidance: item.prov.authorityAddressGuidance,
    authorityContact: item.prov.authorityContact,
    authorityHours: item.prov.authorityHours,
    summary: item.prov.summary,
    procedureSteps: item.prov.procedureSteps,
    requiredDocuments: item.prov.requiredDocuments,
    officialUrl: item.prov.officialUrl,
    verifiedDate: item.prov.verifiedDate,
    keywords: item.prov.keywords,
  }));

  return top;
}

interface GeneratedPlanDraft {
  summaryTitle: string;
  plainLanguageSummary: string;
  disclaimer: string;
  authority: {
    departmentName: string;
    officeLevel: string;
    addressGuidance: string;
    contactNumber: string;
    officeHours: string;
    portalUrl: string;
  };
  steps: Array<{
    stepNumber: number;
    title: string;
    description: string;
    estimatedTime: string;
    officeOrPortal: string;
    citationCodeId: string;
  }>;
  documents: Array<{
    id: string;
    name: string;
    details: string;
    mandatory: boolean;
    sourceCodeId: string;
  }>;
  potentialUnverifiedDetails: Array<{
    topic: string;
    reason: string;
  }>;
}

// Agent 4: Action Plan Generator Agent
async function runActionPlanGeneratorAgent(params: {
  queryText: string;
  clarifications?: Record<string, string>;
  classification: IntakeClassification;
  retrievedProvisions: OfficialLegalProvisionSeed[];
  language: AppLanguage;
}): Promise<GeneratedPlanDraft> {
  const { queryText, clarifications, classification, retrievedProvisions, language } = params;

  return await createJsonInteraction<GeneratedPlanDraft>({
    systemInstruction:
      'You are the Action Plan Generator Agent for Apna Wakeel. ' +
      'Provide plain-language legal INFORMATION (explicitly NOT formal legal advice). ' +
      'CRITICAL GROUNDING RULE: Base every department name, step, document, and legal citation STRICTLY on the provided officialProvisions JSON. ' +
      'NEVER invent court fee rupee amounts, specific street addresses not in the officialProvisions, unverified timelines, or unverified statute sections. ' +
      'If a user asks about something not covered or asks for exact local court fees/specific tehsil desk timings that are not in officialProvisions, list that item in potentialUnverifiedDetails so it is marked "Unavailable" instead of guessing. ' +
      languageInstruction(language),
    input: JSON.stringify({
      userQuery: queryText,
      clarifications: clarifications ?? {},
      province: classification.detectedProvince,
      district: classification.detectedDistrict,
      domain: classification.domain,
      officialProvisions: retrievedProvisions,
    }),
    schema: {
      type: 'object',
      properties: {
        summaryTitle: { type: 'string' },
        plainLanguageSummary: { type: 'string' },
        disclaimer: { type: 'string' },
        authority: {
          type: 'object',
          properties: {
            departmentName: { type: 'string' },
            officeLevel: { type: 'string' },
            addressGuidance: { type: 'string' },
            contactNumber: { type: 'string' },
            officeHours: { type: 'string' },
            portalUrl: { type: 'string' },
          },
          required: [
            'departmentName',
            'officeLevel',
            'addressGuidance',
            'contactNumber',
            'officeHours',
            'portalUrl',
          ],
        },
        steps: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              stepNumber: { type: 'integer' },
              title: { type: 'string' },
              description: { type: 'string' },
              estimatedTime: { type: 'string' },
              officeOrPortal: { type: 'string' },
              citationCodeId: { type: 'string' },
            },
            required: [
              'stepNumber',
              'title',
              'description',
              'estimatedTime',
              'officeOrPortal',
              'citationCodeId',
            ],
          },
        },
        documents: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              details: { type: 'string' },
              mandatory: { type: 'boolean' },
              sourceCodeId: { type: 'string' },
            },
            required: ['id', 'name', 'details', 'mandatory', 'sourceCodeId'],
          },
        },
        potentialUnverifiedDetails: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              topic: { type: 'string' },
              reason: { type: 'string' },
            },
            required: ['topic', 'reason'],
          },
        },
      },
      required: [
        'summaryTitle',
        'plainLanguageSummary',
        'disclaimer',
        'authority',
        'steps',
        'documents',
        'potentialUnverifiedDetails',
      ],
    },
  });
}

// Agent 5: Evidence Verification Agent (cross-checks & strips unbacked claims)
async function runEvidenceVerificationAgent(params: {
  draft: GeneratedPlanDraft;
  retrievedProvisions: OfficialLegalProvisionSeed[];
  classification: IntakeClassification;
  language: AppLanguage;
}): Promise<RoadmapPayload> {
  const { draft, retrievedProvisions, classification, language } = params;
  const provisionMap = new Map(retrievedProvisions.map((p) => [p.codeId, p]));

  // Programmatic verification audit + LLM cross-check for subtle unsupported claims
  const audit = await createJsonInteraction<{
    unverifiedStepNumbers?: number[];
    unverifiedDocumentIds?: string[];
    unavailableTopics?: Array<{ topic: string; reason: string }>;
  }>({
    systemInstruction:
      'You are the Evidence Verification Agent. Strictly compare the generated legal roadmap against the retrieved officialProvisions. ' +
      'Identify any step index or document id that makes claims NOT supported by the officialProvisions, and flag any missing/unavailable district-specific details (such as exact stamp duty fees, tehsil-specific room numbers, or unverified timelines). ' +
      'Return valid step indices and invalid step indices cleanly. Never approve unbacked legal claims. ' +
      languageInstruction(language),
    input: JSON.stringify({
      draft,
      officialProvisions: retrievedProvisions.map((p) => ({
        codeId: p.codeId,
        actTitle: p.actTitle,
        sectionRef: p.sectionRef,
        authorityName: p.authorityName,
        procedureSteps: p.procedureSteps,
        requiredDocuments: p.requiredDocuments,
      })),
    }),
    schema: {
      type: 'object',
      properties: {
        unverifiedStepNumbers: { type: 'array', items: { type: 'integer' } },
        unverifiedDocumentIds: { type: 'array', items: { type: 'string' } },
        unavailableTopics: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              topic: { type: 'string' },
              reason: { type: 'string' },
            },
            required: ['topic', 'reason'],
          },
        },
      },
      required: ['unverifiedStepNumbers', 'unverifiedDocumentIds', 'unavailableTopics'],
    },
  });

  const unverifiedStepsSet = new Set(audit.unverifiedStepNumbers ?? []);
  const unverifiedDocsSet = new Set(audit.unverifiedDocumentIds ?? []);

  let strippedCount = 0;

  const verifiedSteps = (draft.steps ?? []).map((step, idx) => {
    const stepNum = step.stepNumber || idx + 1;
    const hasCitation = Boolean(step.citationCodeId && provisionMap.has(step.citationCodeId));
    const isVerified = hasCitation && !unverifiedStepsSet.has(stepNum);
    if (!isVerified) strippedCount++;
    return {
      stepNumber: idx + 1,
      title: step.title,
      description: step.description,
      estimatedTime: isVerified ? step.estimatedTime : 'Unavailable — confirm directly at office',
      officeOrPortal: step.officeOrPortal,
      verificationStatus: (isVerified ? 'Verified' : 'Unavailable') as VerificationStatus,
      citationCodeId: hasCitation ? step.citationCodeId : undefined,
    };
  });

  const verifiedDocuments = (draft.documents ?? []).map((doc, idx) => {
    const hasCitation = Boolean(doc.sourceCodeId && provisionMap.has(doc.sourceCodeId));
    const isVerified = hasCitation && !unverifiedDocsSet.has(doc.id);
    if (!isVerified) strippedCount++;
    return {
      id: doc.id || `doc-${idx + 1}`,
      name: doc.name,
      details: doc.details,
      mandatory: doc.mandatory,
      verificationStatus: (isVerified ? 'Verified' : 'Unavailable') as VerificationStatus,
    };
  });

  const citations: LegalCitation[] = retrievedProvisions.map((p) => ({
    codeId: p.codeId,
    sourceDatabase: p.sourceDatabase,
    actTitle: p.actTitle,
    sectionRef: p.sectionRef,
    jurisdiction: p.jurisdiction,
    officialUrl: p.officialUrl,
    verifiedDate: p.verifiedDate,
    verificationStatus: 'Verified',
    excerpt: p.summary,
  }));

  const unavailableMap = new Map<string, string>();
  for (const item of draft.potentialUnverifiedDetails ?? []) {
    if (item.topic) unavailableMap.set(item.topic, item.reason);
  }
  for (const item of audit.unavailableTopics ?? []) {
    if (item.topic) unavailableMap.set(item.topic, item.reason);
  }

  // Always explicitly note district-specific fees/office room numbers as Unavailable if not in DB
  if (unavailableMap.size === 0) {
    unavailableMap.set(
      language === 'ur'
        ? 'ضلع اور تحصیل کی مخصوص فیس / اسٹامپ ڈیوٹی'
        : language === 'roman'
          ? 'Zila aur Tehsil ki makhsoos sarkari fees / stamp duty'
          : 'Exact Tehsil-level Fee Schedule / Court Stamp Duty',
      language === 'ur'
        ? 'سرکاری ڈیٹا بیس میں مقامی ضلع کی تازہ ترین فیس درج نہیں ہے۔ براہ کرم متعلقہ دفتر کے کاؤنٹر سے تصدیق کریں۔'
        : language === 'roman'
          ? 'Sarkari database mein muqami tehsil ki taaza tareen fees darj nahi hai. Mutaliqa daftar ke counter se tasdeeq karein.'
          : 'District-specific fee schedules and stamp valuations are not stored in the official statutory database and show as Unavailable—verify directly at the official counter.',
    );
  }

  const primaryProvision = retrievedProvisions[0];
  const authorityVerified = Boolean(primaryProvision);

  const relevantContacts = LEGAL_AID_DIRECTORY.filter((contact) => {
    if (contact.category === 'Emergency') return true;
    if (
      classification.detectedDistrict.toLowerCase().includes('chitral') ||
      classification.detectedProvince.toLowerCase().includes('khyber')
    ) {
      return contact.category === 'KP & Chitral' || contact.category === 'National';
    }
    return contact.category === 'National';
  });

  const domainMeta = DOMAIN_META[classification.domain];
  const domainLabel =
    language === 'ur' ? domainMeta.ur : language === 'roman' ? domainMeta.roman : domainMeta.en;

  return {
    summaryTitle: draft.summaryTitle,
    plainLanguageSummary: draft.plainLanguageSummary,
    domain: classification.domain,
    domainLabel,
    jurisdiction: classification.detectedProvince,
    district: classification.detectedDistrict,
    urgency: classification.urgency,
    disclaimer: draft.disclaimer,
    overallVerification: citations.length > 0 ? 'Verified' : 'Unavailable',
    authority: {
      departmentName: draft.authority?.departmentName || primaryProvision?.authorityName || 'Unavailable',
      officeLevel: draft.authority?.officeLevel || classification.detectedDistrict,
      addressGuidance:
        draft.authority?.addressGuidance || primaryProvision?.authorityAddressGuidance || 'Unavailable',
      contactNumber: draft.authority?.contactNumber || primaryProvision?.authorityContact || 'Unavailable',
      officeHours: draft.authority?.officeHours || primaryProvision?.authorityHours || 'Unavailable',
      portalUrl: primaryProvision?.officialUrl || draft.authority?.portalUrl || 'https://pakistancode.gov.pk/',
      verificationStatus: authorityVerified ? 'Verified' : 'Unavailable',
    },
    steps: verifiedSteps,
    documents: verifiedDocuments,
    citations,
    unavailableClaims: Array.from(unavailableMap.entries()).map(([topic, reason]) => ({
      topic,
      reason,
      status: 'Unavailable' as const,
    })),
    legalAidContacts: relevantContacts,
    agentTrace: {
      classifierDomain: classification.domain,
      retrievedProvisionCount: retrievedProvisions.length,
      verifiedCitationCount: citations.length,
      strippedUnverifiedCount: strippedCount,
    },
  };
}

export async function runLegalNavigationPipeline(input: {
  queryText: string;
  selectedDomain?: LegalDomainId;
  language: AppLanguage;
  province: string;
  district: string;
  clarifications?: Record<string, string>;
  skipClarifications?: boolean;
}): Promise<NavigateResponse> {
  // 1. Intake & Domain Classifier Agent
  const classification = await runClassifierAgent(
    input.queryText,
    input.selectedDomain,
    input.province,
    input.district,
  );

  const hasClarifications = input.clarifications && Object.keys(input.clarifications).length > 0;

  // 2. Fact-Checking & Clarification Agent (only if first pass and not skipped)
  if (!hasClarifications && !input.skipClarifications) {
    const clarificationResult = await runClarificationAgent(
      input.queryText,
      classification.domain,
      input.language,
    );
    if (clarificationResult.needsClarification) {
      return {
        status: 'clarification_needed',
        domain: classification.domain,
        clarifications: clarificationResult.questions,
      };
    }
  }

  // Build enriched query string incorporating any user clarifications
  const clarificationText = hasClarifications
    ? Object.entries(input.clarifications!)
        .map(([k, v]) => `${k}: ${v}`)
        .join('; ')
    : '';
  const enrichedQuery = clarificationText
    ? `${classification.cleanSummary} (${clarificationText})`
    : classification.cleanSummary;

  // 3. Source Retrieval & RAG Agent (PostgreSQL + Gemini Embeddings)
  const retrievedProvisions = await runSourceRetrievalAgent(enrichedQuery, classification.domain);

  // 4. Action Plan Generator Agent
  const draftPlan = await runActionPlanGeneratorAgent({
    queryText: input.queryText,
    clarifications: input.clarifications,
    classification,
    retrievedProvisions,
    language: input.language,
  });

  // 5. Evidence Verification Agent
  const verifiedRoadmap = await runEvidenceVerificationAgent({
    draft: draftPlan,
    retrievedProvisions,
    classification,
    language: input.language,
  });

  return {
    status: 'roadmap_ready',
    domain: classification.domain,
    roadmap: verifiedRoadmap,
  };
}
