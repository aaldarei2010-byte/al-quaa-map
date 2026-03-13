import { Router, Request, Response } from "express";
import { db } from "../lib/db/index.js";
import { jobs, applications, users } from "../lib/db/schema.js";
import { eq, and, desc, sql, ilike, count } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";

const router = Router();

// GET /api/jobs — list jobs for company
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const { status, search, page = "1", limit = "20" } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

    let query = db
      .select()
      .from(jobs)
      .where(eq(jobs.companyId, req.user!.companyId))
      .orderBy(desc(jobs.createdAt))
      .limit(parseInt(limit as string))
      .offset(offset);

    const conditions = [eq(jobs.companyId, req.user!.companyId)];

    if (status && status !== "all") {
      conditions.push(eq(jobs.status, status as any));
    }
    if (search) {
      conditions.push(ilike(jobs.title, `%${search}%`));
    }

    const jobList = await db
      .select()
      .from(jobs)
      .where(and(...conditions))
      .orderBy(desc(jobs.createdAt))
      .limit(parseInt(limit as string))
      .offset(offset);

    // Get application counts for each job
    const jobsWithCounts = await Promise.all(
      jobList.map(async (job) => {
        const [appCount] = await db
          .select({ count: count() })
          .from(applications)
          .where(eq(applications.jobId, job.id));
        return { ...job, applicationCount: appCount?.count || 0 };
      }),
    );

    const [totalResult] = await db
      .select({ count: count() })
      .from(jobs)
      .where(and(...conditions));

    res.json({
      jobs: jobsWithCounts,
      total: totalResult?.count || 0,
      page: parseInt(page as string),
      limit: parseInt(limit as string),
    });
  } catch (err) {
    console.error("List jobs error:", err);
    res.status(500).json({ error: "Failed to list jobs" });
  }
});

// GET /api/jobs/:id — get job details
router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const [job] = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.id, req.params.id),
          eq(jobs.companyId, req.user!.companyId),
        ),
      );

    if (!job) {
      res.status(404).json({ error: "Job not found" });
      return;
    }

    // Get application counts by status
    const statusCounts = await db
      .select({
        status: applications.status,
        count: count(),
      })
      .from(applications)
      .where(eq(applications.jobId, job.id))
      .groupBy(applications.status);

    res.json({ job, statusCounts });
  } catch (err) {
    console.error("Get job error:", err);
    res.status(500).json({ error: "Failed to get job" });
  }
});

// POST /api/jobs — create job
router.post(
  "/",
  requireAuth,
  requireRole("admin", "recruiter"),
  async (req: Request, res: Response) => {
    try {
      const {
        title,
        description,
        requirements,
        skills,
        location,
        locationType,
        salaryMin,
        salaryMax,
        salaryCurrency,
        department,
        experienceMin,
        experienceMax,
        educationLevel,
        intakeEmail,
        closingDate,
      } = req.body;

      if (!title || !description) {
        res.status(400).json({ error: "Title and description required" });
        return;
      }

      const [job] = await db
        .insert(jobs)
        .values({
          companyId: req.user!.companyId,
          createdById: req.user!.id,
          title,
          description,
          requirements,
          skills: skills || [],
          location,
          locationType,
          salaryMin,
          salaryMax,
          salaryCurrency,
          department,
          experienceMin,
          experienceMax,
          educationLevel,
          intakeEmail,
          closingDate: closingDate ? new Date(closingDate) : null,
          status: "draft",
        })
        .returning();

      await logAudit(req, "create", "job", job.id);

      res.status(201).json({ job });
    } catch (err) {
      console.error("Create job error:", err);
      res.status(500).json({ error: "Failed to create job" });
    }
  },
);

// PATCH /api/jobs/:id — update job
router.patch(
  "/:id",
  requireAuth,
  requireRole("admin", "recruiter"),
  async (req: Request, res: Response) => {
    try {
      const [existing] = await db
        .select()
        .from(jobs)
        .where(
          and(
            eq(jobs.id, req.params.id),
            eq(jobs.companyId, req.user!.companyId),
          ),
        );

      if (!existing) {
        res.status(404).json({ error: "Job not found" });
        return;
      }

      const allowedFields = [
        "title",
        "description",
        "requirements",
        "skills",
        "location",
        "locationType",
        "salaryMin",
        "salaryMax",
        "salaryCurrency",
        "department",
        "experienceMin",
        "experienceMax",
        "educationLevel",
        "status",
        "intakeEmail",
        "closingDate",
      ];

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          if (field === "closingDate") {
            updates[field] = req.body[field]
              ? new Date(req.body[field])
              : null;
          } else {
            updates[field] = req.body[field];
          }
        }
      }

      const [updated] = await db
        .update(jobs)
        .set(updates)
        .where(eq(jobs.id, req.params.id))
        .returning();

      await logAudit(req, "update", "job", req.params.id, updates);

      res.json({ job: updated });
    } catch (err) {
      console.error("Update job error:", err);
      res.status(500).json({ error: "Failed to update job" });
    }
  },
);

// DELETE /api/jobs/:id — delete job (admin only)
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  async (req: Request, res: Response) => {
    try {
      const [existing] = await db
        .select()
        .from(jobs)
        .where(
          and(
            eq(jobs.id, req.params.id),
            eq(jobs.companyId, req.user!.companyId),
          ),
        );

      if (!existing) {
        res.status(404).json({ error: "Job not found" });
        return;
      }

      await db.delete(jobs).where(eq(jobs.id, req.params.id));
      await logAudit(req, "delete", "job", req.params.id);

      res.json({ ok: true });
    } catch (err) {
      console.error("Delete job error:", err);
      res.status(500).json({ error: "Failed to delete job" });
    }
  },
);

export default router;
