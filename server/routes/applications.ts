import { Router, Request, Response } from "express";
import { db } from "../lib/db/index.js";
import {
  applications,
  candidates,
  jobs,
  candidateScores,
} from "../lib/db/schema.js";
import { eq, and, desc, count, ilike, or, gte, lte } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";

const router = Router();

// GET /api/applications — list applications
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const {
      jobId,
      status,
      search,
      scoreMin,
      scoreMax,
      page = "1",
      limit = "20",
    } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

    const conditions = [eq(applications.companyId, req.user!.companyId)];

    if (jobId) {
      conditions.push(eq(applications.jobId, jobId as string));
    }
    if (status && status !== "all") {
      conditions.push(eq(applications.status, status as any));
    }
    if (scoreMin) {
      conditions.push(gte(applications.aiScore, scoreMin as string));
    }
    if (scoreMax) {
      conditions.push(lte(applications.aiScore, scoreMax as string));
    }

    // Join with candidates and jobs for search and display
    const appList = await db
      .select({
        application: applications,
        candidateName: candidates.nameEn,
        candidateNameAr: candidates.nameAr,
        candidateEmail: candidates.email,
        candidateTitle: candidates.currentTitle,
        jobTitle: jobs.title,
      })
      .from(applications)
      .leftJoin(candidates, eq(applications.candidateId, candidates.id))
      .leftJoin(jobs, eq(applications.jobId, jobs.id))
      .where(and(...conditions))
      .orderBy(desc(applications.createdAt))
      .limit(parseInt(limit as string))
      .offset(offset);

    const [totalResult] = await db
      .select({ count: count() })
      .from(applications)
      .where(and(...conditions));

    res.json({
      applications: appList.map((row) => ({
        ...row.application,
        candidateName: row.candidateName || row.candidateNameAr,
        candidateEmail: row.candidateEmail,
        candidateTitle: row.candidateTitle,
        jobTitle: row.jobTitle,
      })),
      total: totalResult?.count || 0,
      page: parseInt(page as string),
      limit: parseInt(limit as string),
    });
  } catch (err) {
    console.error("List applications error:", err);
    res.status(500).json({ error: "Failed to list applications" });
  }
});

// GET /api/applications/:id — application detail
router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [app] = await db
      .select()
      .from(applications)
      .where(
        and(
          eq(applications.id, req.params.id),
          eq(applications.companyId, req.user!.companyId),
        ),
      );

    if (!app) {
      res.status(404).json({ error: "Application not found" });
      return;
    }

    // Get candidate
    const [candidate] = await db
      .select()
      .from(candidates)
      .where(eq(candidates.id, app.candidateId));

    // Get job
    const [job] = await db.select().from(jobs).where(eq(jobs.id, app.jobId));

    // Get scores
    const scores = await db
      .select()
      .from(candidateScores)
      .where(eq(candidateScores.applicationId, app.id))
      .orderBy(desc(candidateScores.createdAt));

    res.json({ application: app, candidate, job, scores });
  } catch (err) {
    console.error("Get application error:", err);
    res.status(500).json({ error: "Failed to get application" });
  }
});

// PATCH /api/applications/:id/status — update application status
router.patch(
  "/:id/status",
  requireAuth,
  requireRole("admin", "recruiter"),
  async (req: Request, res: Response) => {
    try {
      const { status } = req.body;
      const validStatuses = [
        "new",
        "ai_reviewed",
        "needs_review",
        "shortlisted",
        "awaiting_video",
        "video_received",
        "final_recommendation",
        "rejected",
      ];

      if (!validStatuses.includes(status)) {
        res.status(400).json({ error: "Invalid status" });
        return;
      }

      const [existing] = await db
        .select()
        .from(applications)
        .where(
          and(
            eq(applications.id, req.params.id),
            eq(applications.companyId, req.user!.companyId),
          ),
        );

      if (!existing) {
        res.status(404).json({ error: "Application not found" });
        return;
      }

      const [updated] = await db
        .update(applications)
        .set({
          status,
          statusChangedAt: new Date(),
          statusChangedBy: req.user!.id,
          updatedAt: new Date(),
        })
        .where(eq(applications.id, req.params.id))
        .returning();

      await logAudit(req, "status_change", "application", req.params.id, {
        from: existing.status,
        to: status,
      });

      res.json({ application: updated });
    } catch (err) {
      console.error("Update status error:", err);
      res.status(500).json({ error: "Failed to update status" });
    }
  },
);

export default router;
