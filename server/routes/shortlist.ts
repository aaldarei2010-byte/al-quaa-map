import { Router, Request, Response } from "express";
import { db } from "../lib/db/index.js";
import {
  shortlists,
  applications,
  candidates,
  candidateScores,
  jobs,
  videoSubmissions,
} from "../lib/db/schema.js";
import { eq, and, inArray, desc, count } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";
import { v4 as uuidv4 } from "uuid";
import * as XLSX from "xlsx";

const router = Router();

// GET /api/shortlist — list shortlists
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const list = await db
      .select()
      .from(shortlists)
      .where(eq(shortlists.companyId, req.user!.companyId))
      .orderBy(desc(shortlists.createdAt));

    res.json({ shortlists: list });
  } catch (err) {
    console.error("List shortlists error:", err);
    res.status(500).json({ error: "Failed to list shortlists" });
  }
});

// POST /api/shortlist — create shortlist
router.post(
  "/",
  requireAuth,
  requireRole("admin", "recruiter"),
  async (req: Request, res: Response) => {
    try {
      const { jobId, name, description, applicationIds } = req.body;

      if (!jobId || !name || !applicationIds?.length) {
        res
          .status(400)
          .json({ error: "jobId, name, and applicationIds required" });
        return;
      }

      // Get candidate IDs from applications
      const apps = await db
        .select({ candidateId: applications.candidateId })
        .from(applications)
        .where(inArray(applications.id, applicationIds));

      const candidateIds = apps.map((a) => a.candidateId);

      // Update application statuses to shortlisted
      await db
        .update(applications)
        .set({
          status: "shortlisted",
          statusChangedAt: new Date(),
          statusChangedBy: req.user!.id,
          updatedAt: new Date(),
        })
        .where(inArray(applications.id, applicationIds));

      const shareToken = uuidv4();

      const [shortlist] = await db
        .insert(shortlists)
        .values({
          jobId,
          companyId: req.user!.companyId,
          createdById: req.user!.id,
          name,
          description,
          candidateIds,
          applicationIds,
          shareToken,
          status: "draft",
        })
        .returning();

      await logAudit(req, "create", "shortlist", shortlist.id);

      res.status(201).json({ shortlist });
    } catch (err) {
      console.error("Create shortlist error:", err);
      res.status(500).json({ error: "Failed to create shortlist" });
    }
  },
);

// GET /api/shortlist/:id/export — export to Excel
router.get(
  "/:id/export",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const [shortlist] = await db
        .select()
        .from(shortlists)
        .where(
          and(
            eq(shortlists.id, req.params.id),
            eq(shortlists.companyId, req.user!.companyId),
          ),
        );

      if (!shortlist) {
        res.status(404).json({ error: "Shortlist not found" });
        return;
      }

      const appIds = (shortlist.applicationIds as string[]) || [];
      if (appIds.length === 0) {
        res.status(400).json({ error: "No applications in shortlist" });
        return;
      }

      // Get all data for export
      const appData = await db
        .select({
          application: applications,
          candidate: candidates,
          jobTitle: jobs.title,
        })
        .from(applications)
        .leftJoin(candidates, eq(applications.candidateId, candidates.id))
        .leftJoin(jobs, eq(applications.jobId, jobs.id))
        .where(inArray(applications.id, appIds));

      // Build Excel rows
      const rows = appData.map((row) => ({
        "Candidate Name":
          row.candidate?.nameEn || row.candidate?.nameAr || "N/A",
        Email: row.candidate?.email || "N/A",
        Phone: row.candidate?.phone || "N/A",
        "Current Title": row.candidate?.currentTitle || "N/A",
        "Current Company": row.candidate?.currentCompany || "N/A",
        Location: row.candidate?.location || "N/A",
        "Years of Experience": row.candidate?.yearsOfExperience || "N/A",
        "AI Score": row.application.aiScore || "N/A",
        "AI Recommendation": row.application.aiRecommendation || "N/A",
        Status: row.application.status,
        "Applied Via": row.application.appliedVia || "N/A",
        "Applied Date": row.application.createdAt
          .toISOString()
          .split("T")[0],
        "Job Title": row.jobTitle || "N/A",
        Skills: Array.isArray(row.candidate?.skills)
          ? (row.candidate.skills as string[]).join(", ")
          : "N/A",
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Shortlist");

      const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

      // Update shortlist exported date
      await db
        .update(shortlists)
        .set({ exportedAt: new Date() })
        .where(eq(shortlists.id, req.params.id));

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${shortlist.name.replace(/[^a-zA-Z0-9]/g, "_")}_shortlist.xlsx"`,
      );
      res.send(buffer);
    } catch (err) {
      console.error("Export shortlist error:", err);
      res.status(500).json({ error: "Failed to export" });
    }
  },
);

export default router;
