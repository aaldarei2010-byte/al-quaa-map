import {
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
  integer,
  boolean,
  jsonb,
  decimal,
  pgEnum,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ============ ENUMS ============

export const userRoleEnum = pgEnum("user_role", [
  "admin",
  "recruiter",
  "viewer",
]);

export const jobStatusEnum = pgEnum("job_status", [
  "draft",
  "active",
  "paused",
  "closed",
]);

export const applicationStatusEnum = pgEnum("application_status", [
  "new",
  "ai_reviewed",
  "needs_review",
  "shortlisted",
  "awaiting_video",
  "video_received",
  "final_recommendation",
  "rejected",
]);

export const nominationStatusEnum = pgEnum("nomination_status", [
  "ai_suggested",
  "recruiter_approved",
  "candidate_contacted",
  "candidate_interested",
  "nominated_to_employer",
  "interview_stage",
  "selected",
  "hired",
]);

export const consentStatusEnum = pgEnum("consent_status", [
  "pending",
  "granted",
  "denied",
  "withdrawn",
]);

export const aiModelEnum = pgEnum("ai_model", [
  "qwen3-30b",
  "gpt-5.4",
  "text-embedding-3-small",
]);

// ============ 1. COMPANIES ============

export const companies = pgTable("companies", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  logo: text("logo"),
  website: text("website"),
  industry: varchar("industry", { length: 100 }),
  description: text("description"),
  settings: jsonb("settings").default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============ 2. USERS ============

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .references(() => companies.id, { onDelete: "cascade" })
      .notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    role: userRoleEnum("role").default("recruiter").notNull(),
    avatarUrl: text("avatar_url"),
    isActive: boolean("is_active").default(true).notNull(),
    lastLoginAt: timestamp("last_login_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("users_email_idx").on(table.email)],
);

// ============ 3. JOBS ============

export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .references(() => companies.id, { onDelete: "cascade" })
      .notNull(),
    createdById: uuid("created_by_id")
      .references(() => users.id)
      .notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    description: text("description").notNull(),
    requirements: text("requirements"),
    skills: jsonb("skills").default([]),
    location: varchar("location", { length: 255 }),
    locationType: varchar("location_type", { length: 50 }), // remote, onsite, hybrid
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    salaryCurrency: varchar("salary_currency", { length: 3 }).default("USD"),
    department: varchar("department", { length: 100 }),
    experienceMin: integer("experience_min"),
    experienceMax: integer("experience_max"),
    educationLevel: varchar("education_level", { length: 100 }),
    status: jobStatusEnum("status").default("draft").notNull(),
    intakeEmail: varchar("intake_email", { length: 255 }),
    closingDate: timestamp("closing_date"),
    embedding: text("embedding"), // pgvector stored as text, cast in queries
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("jobs_company_idx").on(table.companyId),
    index("jobs_status_idx").on(table.status),
  ],
);

// ============ 4. CANDIDATES ============

export const candidates = pgTable(
  "candidates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .references(() => companies.id, { onDelete: "cascade" })
      .notNull(),
    email: varchar("email", { length: 255 }),
    phone: varchar("phone", { length: 50 }),
    nameEn: varchar("name_en", { length: 255 }),
    nameAr: varchar("name_ar", { length: 255 }),
    headline: text("headline"),
    summary: text("summary"),
    location: varchar("location", { length: 255 }),
    nationality: varchar("nationality", { length: 100 }),
    yearsOfExperience: integer("years_of_experience"),
    currentTitle: varchar("current_title", { length: 255 }),
    currentCompany: varchar("current_company", { length: 255 }),
    skills: jsonb("skills").default([]),
    languages: jsonb("languages").default([]),
    education: jsonb("education").default([]),
    experience: jsonb("experience").default([]),
    parsedData: jsonb("parsed_data"), // full structured CV data
    embedding: text("embedding"),
    tags: jsonb("tags").default([]),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("candidates_company_idx").on(table.companyId),
    index("candidates_email_idx").on(table.email),
  ],
);

// ============ 5. CANDIDATE DOCUMENTS ============

export const candidateDocuments = pgTable(
  "candidate_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    candidateId: uuid("candidate_id")
      .references(() => candidates.id, { onDelete: "cascade" })
      .notNull(),
    type: varchar("type", { length: 50 }).notNull(), // cv, cover_letter, portfolio
    fileName: varchar("file_name", { length: 500 }).notNull(),
    fileSize: integer("file_size"),
    mimeType: varchar("mime_type", { length: 100 }),
    storagePath: text("storage_path").notNull(), // MinIO path
    extractedText: text("extracted_text"),
    parsedData: jsonb("parsed_data"),
    aiModel: varchar("ai_model", { length: 50 }),
    parseTokensUsed: integer("parse_tokens_used"),
    parseCostUsd: decimal("parse_cost_usd", { precision: 10, scale: 6 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("docs_candidate_idx").on(table.candidateId)],
);

// ============ 6. APPLICATIONS ============

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    jobId: uuid("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    candidateId: uuid("candidate_id")
      .references(() => candidates.id, { onDelete: "cascade" })
      .notNull(),
    companyId: uuid("company_id")
      .references(() => companies.id, { onDelete: "cascade" })
      .notNull(),
    status: applicationStatusEnum("status").default("new").notNull(),
    aiScore: decimal("ai_score", { precision: 5, scale: 2 }),
    aiRecommendation: text("ai_recommendation"),
    appliedVia: varchar("applied_via", { length: 50 }), // email, upload, import
    sourceEmail: text("source_email"), // original email if applied via email
    assignedTo: uuid("assigned_to").references(() => users.id),
    statusChangedAt: timestamp("status_changed_at").defaultNow(),
    statusChangedBy: uuid("status_changed_by").references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("apps_job_idx").on(table.jobId),
    index("apps_candidate_idx").on(table.candidateId),
    index("apps_status_idx").on(table.status),
    index("apps_company_idx").on(table.companyId),
  ],
);

// ============ 7. CANDIDATE SCORES ============

export const candidateScores = pgTable(
  "candidate_scores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicationId: uuid("application_id")
      .references(() => applications.id, { onDelete: "cascade" })
      .notNull(),
    candidateId: uuid("candidate_id")
      .references(() => candidates.id, { onDelete: "cascade" })
      .notNull(),
    jobId: uuid("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    overallScore: decimal("overall_score", { precision: 5, scale: 2 }).notNull(),
    skillsMatch: decimal("skills_match", { precision: 5, scale: 2 }),
    experienceMatch: decimal("experience_match", { precision: 5, scale: 2 }),
    educationMatch: decimal("education_match", { precision: 5, scale: 2 }),
    cultureFit: decimal("culture_fit", { precision: 5, scale: 2 }),
    breakdown: jsonb("breakdown"), // detailed scoring breakdown
    explanation: text("explanation"),
    model: aiModelEnum("model").notNull(),
    tokensUsed: integer("tokens_used"),
    costUsd: decimal("cost_usd", { precision: 10, scale: 6 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("scores_app_idx").on(table.applicationId),
    index("scores_candidate_idx").on(table.candidateId),
  ],
);

// ============ 8. CANDIDATE SOURCES ============

export const candidateSources = pgTable("candidate_sources", {
  id: uuid("id").defaultRandom().primaryKey(),
  candidateId: uuid("candidate_id")
    .references(() => candidates.id, { onDelete: "cascade" })
    .notNull(),
  sourceType: varchar("source_type", { length: 50 }).notNull(), // email, upload, import, linkedin
  sourceDetail: text("source_detail"),
  consentStatus: consentStatusEnum("consent_status").default("pending").notNull(),
  consentDate: timestamp("consent_date"),
  consentMethod: varchar("consent_method", { length: 100 }),
  importBatchId: uuid("import_batch_id").references(
    () => candidateImportBatches.id,
  ),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============ 9. CANDIDATE IMPORT BATCHES ============

export const candidateImportBatches = pgTable("candidate_import_batches", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id")
    .references(() => companies.id, { onDelete: "cascade" })
    .notNull(),
  importedById: uuid("imported_by_id")
    .references(() => users.id)
    .notNull(),
  fileName: varchar("file_name", { length: 500 }),
  sourceType: varchar("source_type", { length: 50 }).notNull(),
  totalRecords: integer("total_records").default(0),
  processedRecords: integer("processed_records").default(0),
  failedRecords: integer("failed_records").default(0),
  status: varchar("status", { length: 50 }).default("processing"),
  errors: jsonb("errors").default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

// ============ 10. VIDEO SUBMISSIONS ============

export const videoSubmissions = pgTable(
  "video_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicationId: uuid("application_id")
      .references(() => applications.id, { onDelete: "cascade" })
      .notNull(),
    candidateId: uuid("candidate_id")
      .references(() => candidates.id, { onDelete: "cascade" })
      .notNull(),
    token: varchar("token", { length: 255 }).notNull().unique(),
    storagePath: text("storage_path"),
    durationSeconds: integer("duration_seconds"),
    fileSize: integer("file_size"),
    status: varchar("status", { length: 50 }).default("pending"), // pending, uploaded, reviewed
    requestedAt: timestamp("requested_at").defaultNow().notNull(),
    submittedAt: timestamp("submitted_at"),
    expiresAt: timestamp("expires_at"),
    reviewedBy: uuid("reviewed_by").references(() => users.id),
    reviewedAt: timestamp("reviewed_at"),
    reviewNotes: text("review_notes"),
  },
  (table) => [uniqueIndex("video_token_idx").on(table.token)],
);

// ============ 11. SHORTLISTS ============

export const shortlists = pgTable(
  "shortlists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    jobId: uuid("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    companyId: uuid("company_id")
      .references(() => companies.id, { onDelete: "cascade" })
      .notNull(),
    createdById: uuid("created_by_id")
      .references(() => users.id)
      .notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    candidateIds: jsonb("candidate_ids").default([]),
    applicationIds: jsonb("application_ids").default([]),
    shareToken: varchar("share_token", { length: 255 }).unique(),
    shareExpiresAt: timestamp("share_expires_at"),
    exportedAt: timestamp("exported_at"),
    status: varchar("status", { length: 50 }).default("draft"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("shortlists_job_idx").on(table.jobId)],
);

// ============ 12. NOMINATIONS ============

export const nominations = pgTable(
  "nominations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    candidateId: uuid("candidate_id")
      .references(() => candidates.id, { onDelete: "cascade" })
      .notNull(),
    jobId: uuid("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    companyId: uuid("company_id")
      .references(() => companies.id, { onDelete: "cascade" })
      .notNull(),
    nominatedById: uuid("nominated_by_id").references(() => users.id),
    status: nominationStatusEnum("status").default("ai_suggested").notNull(),
    aiMatchScore: decimal("ai_match_score", { precision: 5, scale: 2 }),
    aiReason: text("ai_reason"),
    recruiterNotes: text("recruiter_notes"),
    statusChangedAt: timestamp("status_changed_at").defaultNow(),
    statusChangedBy: uuid("status_changed_by").references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("nominations_candidate_idx").on(table.candidateId),
    index("nominations_job_idx").on(table.jobId),
  ],
);

// ============ 13. RECRUITER NOTES ============

export const recruiterNotes = pgTable(
  "recruiter_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    candidateId: uuid("candidate_id")
      .references(() => candidates.id, { onDelete: "cascade" })
      .notNull(),
    applicationId: uuid("application_id").references(() => applications.id, {
      onDelete: "set null",
    }),
    authorId: uuid("author_id")
      .references(() => users.id)
      .notNull(),
    content: text("content").notNull(),
    isPrivate: boolean("is_private").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("notes_candidate_idx").on(table.candidateId)],
);

// ============ 14. AUDIT LOGS ============

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id),
    companyId: uuid("company_id").references(() => companies.id),
    action: varchar("action", { length: 100 }).notNull(),
    entityType: varchar("entity_type", { length: 50 }).notNull(),
    entityId: uuid("entity_id"),
    changes: jsonb("changes"),
    metadata: jsonb("metadata"),
    ipAddress: varchar("ip_address", { length: 45 }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("audit_user_idx").on(table.userId),
    index("audit_entity_idx").on(table.entityType, table.entityId),
    index("audit_created_idx").on(table.createdAt),
  ],
);

// ============ RELATIONS ============

export const companiesRelations = relations(companies, ({ many }) => ({
  users: many(users),
  jobs: many(jobs),
  candidates: many(candidates),
  applications: many(applications),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  company: one(companies, { fields: [users.companyId], references: [companies.id] }),
  createdJobs: many(jobs),
  notes: many(recruiterNotes),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  company: one(companies, { fields: [jobs.companyId], references: [companies.id] }),
  createdBy: one(users, { fields: [jobs.createdById], references: [users.id] }),
  applications: many(applications),
  nominations: many(nominations),
  shortlists: many(shortlists),
}));

export const candidatesRelations = relations(candidates, ({ one, many }) => ({
  company: one(companies, {
    fields: [candidates.companyId],
    references: [companies.id],
  }),
  documents: many(candidateDocuments),
  applications: many(applications),
  scores: many(candidateScores),
  sources: many(candidateSources),
  notes: many(recruiterNotes),
  nominations: many(nominations),
  videoSubmissions: many(videoSubmissions),
}));

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  job: one(jobs, { fields: [applications.jobId], references: [jobs.id] }),
  candidate: one(candidates, {
    fields: [applications.candidateId],
    references: [candidates.id],
  }),
  company: one(companies, {
    fields: [applications.companyId],
    references: [companies.id],
  }),
  assignedUser: one(users, {
    fields: [applications.assignedTo],
    references: [users.id],
  }),
  scores: many(candidateScores),
  videoSubmissions: many(videoSubmissions),
  notes: many(recruiterNotes),
}));

export const candidateScoresRelations = relations(candidateScores, ({ one }) => ({
  application: one(applications, {
    fields: [candidateScores.applicationId],
    references: [applications.id],
  }),
  candidate: one(candidates, {
    fields: [candidateScores.candidateId],
    references: [candidates.id],
  }),
  job: one(jobs, {
    fields: [candidateScores.jobId],
    references: [jobs.id],
  }),
}));

export const candidateDocumentsRelations = relations(
  candidateDocuments,
  ({ one }) => ({
    candidate: one(candidates, {
      fields: [candidateDocuments.candidateId],
      references: [candidates.id],
    }),
  }),
);

export const videoSubmissionsRelations = relations(
  videoSubmissions,
  ({ one }) => ({
    application: one(applications, {
      fields: [videoSubmissions.applicationId],
      references: [applications.id],
    }),
    candidate: one(candidates, {
      fields: [videoSubmissions.candidateId],
      references: [candidates.id],
    }),
  }),
);

export const nominationsRelations = relations(nominations, ({ one }) => ({
  candidate: one(candidates, {
    fields: [nominations.candidateId],
    references: [candidates.id],
  }),
  job: one(jobs, { fields: [nominations.jobId], references: [jobs.id] }),
  company: one(companies, {
    fields: [nominations.companyId],
    references: [companies.id],
  }),
}));

export const recruiterNotesRelations = relations(recruiterNotes, ({ one }) => ({
  candidate: one(candidates, {
    fields: [recruiterNotes.candidateId],
    references: [candidates.id],
  }),
  application: one(applications, {
    fields: [recruiterNotes.applicationId],
    references: [applications.id],
  }),
  author: one(users, { fields: [recruiterNotes.authorId], references: [users.id] }),
}));
