import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { legalProvisions, legalRoadmaps, users } from './schema.ts';
import type { AppLanguage, LegalDomainId, RoadmapPayload } from '../types/legal.ts';

export async function getOrCreateUser(uid: string, email: string, displayName?: string | null) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? null,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export async function getAllProvisions() {
  try {
    return await db.select().from(legalProvisions);
  } catch (error) {
    console.error('Failed to query legal provisions:', error);
    throw new Error('Failed to load official legal code index.', { cause: error });
  }
}

export async function upsertLegalProvision(provision: {
  codeId: string;
  domain: LegalDomainId;
  sourceDatabase: string;
  actTitle: string;
  sectionRef: string;
  jurisdiction: string;
  authorityName: string;
  authorityAddressGuidance: string;
  authorityContact: string;
  authorityHours: string;
  summary: string;
  procedureSteps: string[];
  requiredDocuments: string[];
  officialUrl: string;
  verifiedDate: string;
  keywords: string[];
  embedding: number[] | null;
}) {
  try {
    await db
      .insert(legalProvisions)
      .values(provision)
      .onConflictDoUpdate({
        target: legalProvisions.codeId,
        set: {
          domain: provision.domain,
          sourceDatabase: provision.sourceDatabase,
          actTitle: provision.actTitle,
          sectionRef: provision.sectionRef,
          jurisdiction: provision.jurisdiction,
          authorityName: provision.authorityName,
          authorityAddressGuidance: provision.authorityAddressGuidance,
          authorityContact: provision.authorityContact,
          authorityHours: provision.authorityHours,
          summary: provision.summary,
          procedureSteps: provision.procedureSteps,
          requiredDocuments: provision.requiredDocuments,
          officialUrl: provision.officialUrl,
          verifiedDate: provision.verifiedDate,
          keywords: provision.keywords,
          embedding: provision.embedding,
        },
      });
  } catch (error) {
    console.error('Failed to upsert legal provision:', error);
    throw new Error('Failed to update legal code index.', { cause: error });
  }
}

export async function saveUserRoadmap(input: {
  uid: string;
  email: string;
  displayName?: string | null;
  title: string;
  queryText: string;
  language: AppLanguage;
  province: string;
  district: string;
  domain: LegalDomainId;
  clarifications?: Record<string, string>;
  roadmapJson: RoadmapPayload;
}) {
  try {
    const user = await getOrCreateUser(input.uid, input.email, input.displayName);
    const inserted = await db
      .insert(legalRoadmaps)
      .values({
        userId: user.id,
        title: input.title,
        queryText: input.queryText,
        language: input.language,
        province: input.province,
        district: input.district,
        domain: input.domain,
        clarifications: input.clarifications ?? null,
        roadmapJson: input.roadmapJson,
        checkedDocuments: [],
        completedSteps: [],
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Failed to save roadmap:', error);
    throw new Error('Failed to save legal roadmap.', { cause: error });
  }
}

export async function getRoadmapsForUser(uid: string) {
  try {
    return await db
      .select({
        id: legalRoadmaps.id,
        title: legalRoadmaps.title,
        queryText: legalRoadmaps.queryText,
        language: legalRoadmaps.language,
        province: legalRoadmaps.province,
        district: legalRoadmaps.district,
        domain: legalRoadmaps.domain,
        clarifications: legalRoadmaps.clarifications,
        roadmapJson: legalRoadmaps.roadmapJson,
        checkedDocuments: legalRoadmaps.checkedDocuments,
        completedSteps: legalRoadmaps.completedSteps,
        createdAt: legalRoadmaps.createdAt,
        updatedAt: legalRoadmaps.updatedAt,
      })
      .from(legalRoadmaps)
      .innerJoin(users, eq(legalRoadmaps.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(legalRoadmaps.createdAt));
  } catch (error) {
    console.error('Failed to fetch user roadmaps:', error);
    throw new Error('Failed to retrieve saved roadmaps.', { cause: error });
  }
}

export async function updateRoadmapProgress(
  uid: string,
  roadmapId: number,
  checkedDocuments: string[],
  completedSteps: number[],
) {
  try {
    const userRows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (userRows.length === 0) return null;

    const updated = await db
      .update(legalRoadmaps)
      .set({
        checkedDocuments,
        completedSteps,
        updatedAt: new Date(),
      })
      .where(and(eq(legalRoadmaps.id, roadmapId), eq(legalRoadmaps.userId, userRows[0].id)))
      .returning();

    return updated[0] ?? null;
  } catch (error) {
    console.error('Failed to update roadmap progress:', error);
    throw new Error('Failed to update roadmap progress.', { cause: error });
  }
}

export async function deleteUserRoadmap(uid: string, roadmapId: number) {
  try {
    const userRows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (userRows.length === 0) return false;

    const deleted = await db
      .delete(legalRoadmaps)
      .where(and(eq(legalRoadmaps.id, roadmapId), eq(legalRoadmaps.userId, userRows[0].id)))
      .returning({ id: legalRoadmaps.id });

    return deleted.length > 0;
  } catch (error) {
    console.error('Failed to delete roadmap:', error);
    throw new Error('Failed to delete roadmap.', { cause: error });
  }
}
