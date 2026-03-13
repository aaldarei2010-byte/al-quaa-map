import { Router, Request, Response } from "express";
import { db } from "../lib/db/index.js";
import {
  candidates,
  candidateDocuments,
  candidateScores,
  applications,
  recruiterNotes,
} from "../lib/db/schema.js";
import { eq, and, desc, ilike, or, count, gte, lte } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";
import { getPresignedUrl } from "../lib/storage/minio.js";

const router = Router();

// GET /api/candidates — list candidates (talent pool)
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const {
      search,
      page = "1",
      limit = "20",
    } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

    const conditions = [eq(candidates.companyId, req.user!.companyId)];

    if (search) {
      conditions.push(
        or(
          ilike(candidates.nameEn, `%${search}%`),
          ilike(candidates.nameAr, `%${search}%`),
          ilike(candidates.email, `%${search}%`),
          ilike(candidates.currentTitle, `%${search}%`),
        )!,
      );
    }

    const candidateList = await db
      .select()
      .from(candidates)
      .where(and(...conditions))
      .orderBy(desc(candidates.createdAt))
      .limit(parseInt(limit as string))
      .offset(offset);

    const [totalResult] = await db
      .select({ count: count() })
      .from(candidates)
      .where(and(...conditions));

    res.json({
      candidates: candidateList,
      total: totalResult?.count || 0,
      page: parseInt(page as string),
      limit: parseInt(limit as string),
    });
  } catch (err) {
    console.error("List candidates error:", err);
    res.status(500).json({ error: "Failed to list candidates" });
  }
});

// GET /api/candidates/:id — candidate profile
router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [candidate] = await db
      .select()
      .from(candidates)
      .where(
        and(
          eq(candidates.id, req.params.id),
          eq(candidates.companyId, req.user!.companyId),
        ),
      );

    if (!candidate) {
      res.status(404).json({ error: "Candidate not found" });
      return;
    }

    // Get documents
    const docs = await db
      .select()
      .from(candidateDocuments)
      .where(eq(candidateDocuments.candidateId, candidate.id));

    // Get applications with scores
    const apps = await db
      .select()
      .from(applications)
      .where(eq(applications.candidateId, candidate.id))
      .orderBy(desc(applications.createdAt));

    // Get scores
    const scores = await db
      .select()
      .from(candidateScores)
      .where(eq(candidateScores.candidateId, candidate.id))
      .orderBy(desc(candidateScores.createdAt));

    // Get notes
    const notes = await db
      .select()
      .from(recruiterNotes)
      .where(eq(recruiterNotes.candidateId, candidate.id))
      .orderBy(desc(recruiterNotes.createdAt));

    // Generate presigned URLs for documents
    const docsWithUrls = await Promise.all(
      docs.map(async (doc) => {
        try {
          const url = await getPresignedUrl(doc.storagePath);
          return { ...doc, downloadUrl: url };
        } catch {
          return { ...doc, downloadUrl: null };
        }
      }),
    );

    await logAudit(req, "view", "candidate", candidate.id);

    res.json({
      candidate,
      documents: docsWithUrls,
      applications: apps,
      scores,
      notes,
    });
  } catch (err) {
    console.error("Get candidate error:", err);
    res.status(500).json({ error: "Failed to get candidate" });
  }
});

// POST /api/candidates/:id/notes — add recruiter note
router.post("/:id/notes", requireAuth, async (req: Request, res: Response) => {
  try {
    const { content, applicationId, isPrivate } = req.body;

    if (!content) {
      res.status(400).json({ error: "Note content required" });
      return;
    }

    const [note] = await db
      .insert(recruiterNotes)
      .values({
        candidateId: req.params.id,
        applicationId: applicationId || null,
        authorId: req.user!.id,
        content,
        isPrivate: isPrivate || false,
      })
      .returning();

    await logAudit(req, "create", "recruiter_note", note.id);

    res.status(201).json({ note });
  } catch (err) {
    console.error("Add note error:", err);
    res.status(500).json({ error: "Failed to add note" });
  }
});

export default router;
