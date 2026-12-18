import { relations } from 'drizzle-orm';
import { integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';
import type { AppLanguage, LegalDomainId, RoadmapPayload } from '../types/legal.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const legalProvisions = pgTable('legal_provisions', {
  id: serial('id').primaryKey(),
  codeId: text('code_id').notNull().unique(),
  domain: text('domain').$type<LegalDomainId>().notNull(),
  sourceDatabase: text('source_database').notNull(),
  actTitle: text('act_title').notNull(),
  sectionRef: text('section_ref').notNull(),
  jurisdiction: text('jurisdiction').notNull(),
  authorityName: text('authority_name').notNull(),
  authorityAddressGuidance: text('authority_address_guidance').notNull(),
  authorityContact: text('authority_contact').notNull(),
  authorityHours: text('authority_hours').notNull(),
  summary: text('summary').notNull(),
  procedureSteps: jsonb('procedure_steps').$type<string[]>().notNull(),
  requiredDocuments: jsonb('required_documents').$type<string[]>().notNull(),
  officialUrl: text('official_url').notNull(),
  verifiedDate: text('verified_date').notNull(),
  keywords: jsonb('keywords').$type<string[]>().notNull(),
  embedding: jsonb('embedding').$type<number[]>(),
});

export const legalRoadmaps = pgTable('legal_roadmaps', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  queryText: text('query_text').notNull(),
  language: text('language').$type<AppLanguage>().notNull(),
  province: text('province').notNull(),
  district: text('district').notNull(),
  domain: text('domain').$type<LegalDomainId>().notNull(),
  clarifications: jsonb('clarifications').$type<Record<string, string>>(),
  roadmapJson: jsonb('roadmap_json').$type<RoadmapPayload>().notNull(),
  checkedDocuments: jsonb('checked_documents').$type<string[]>().notNull(),
  completedSteps: jsonb('completed_steps').$type<number[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  roadmaps: many(legalRoadmaps),
}));

export const legalRoadmapsRelations = relations(legalRoadmaps, ({ one }) => ({
  owner: one(users, {
    fields: [legalRoadmaps.userId],
    references: [users.id],
  }),
}));
