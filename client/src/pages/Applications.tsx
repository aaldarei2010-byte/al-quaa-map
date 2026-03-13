import { useEffect, useState } from "react";
import { useLocation, useSearch } from "wouter";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Search,
  FileText,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface Application {
  id: string;
  status: string;
  aiScore: string | null;
  aiRecommendation: string | null;
  appliedVia: string | null;
  createdAt: string;
  candidateName: string;
  candidateEmail: string;
  candidateTitle: string | null;
  jobTitle: string;
}

const statusColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-800",
  ai_reviewed: "bg-purple-100 text-purple-800",
  needs_review: "bg-yellow-100 text-yellow-800",
  shortlisted: "bg-green-100 text-green-800",
  awaiting_video: "bg-orange-100 text-orange-800",
  video_received: "bg-teal-100 text-teal-800",
  final_recommendation: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
};

export default function Applications() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const jobIdFilter = params.get("jobId") || "";

  const [apps, setApps] = useState<Application[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const limit = 20;

  const fetchApps = () => {
    setLoading(true);
    const qp = new URLSearchParams();
    if (search) qp.set("search", search);
    if (statusFilter !== "all") qp.set("status", statusFilter);
    if (jobIdFilter) qp.set("jobId", jobIdFilter);
    qp.set("page", String(page));
    qp.set("limit", String(limit));

    api
      .get(`/applications?${qp}`)
      .then((res) => {
        setApps(res.data.applications);
        setTotal(res.data.total);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchApps();
  }, [search, statusFilter, page, jobIdFilter]);

  const updateStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/applications/${id}/status`, { status });
      fetchApps();
    } catch (err) {
      console.error(err);
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Applications</h1>
        <p className="text-muted-foreground">{total} applications</p>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="ai_reviewed">AI Reviewed</SelectItem>
            <SelectItem value="needs_review">Needs Review</SelectItem>
            <SelectItem value="shortlisted">Shortlisted</SelectItem>
            <SelectItem value="awaiting_video">Awaiting Video</SelectItem>
            <SelectItem value="video_received">Video Received</SelectItem>
            <SelectItem value="final_recommendation">Final Rec.</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      ) : apps.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
            <p className="text-muted-foreground">No applications found</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Job</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applied</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {apps.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {app.candidateName || "—"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {app.candidateEmail}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {app.jobTitle || "—"}
                    </TableCell>
                    <TableCell>
                      {app.aiScore ? (
                        <span className="font-semibold text-primary">
                          {parseFloat(app.aiScore).toFixed(0)}%
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-sm">
                          —
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={app.status}
                        onValueChange={(v) => updateStatus(app.id, v)}
                      >
                        <SelectTrigger className="w-40 h-8">
                          <Badge
                            variant="secondary"
                            className={`text-xs ${statusColors[app.status] || ""}`}
                          >
                            {app.status.replace(/_/g, " ")}
                          </Badge>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="new">New</SelectItem>
                          <SelectItem value="ai_reviewed">
                            AI Reviewed
                          </SelectItem>
                          <SelectItem value="needs_review">
                            Needs Review
                          </SelectItem>
                          <SelectItem value="shortlisted">
                            Shortlisted
                          </SelectItem>
                          <SelectItem value="awaiting_video">
                            Awaiting Video
                          </SelectItem>
                          <SelectItem value="video_received">
                            Video Received
                          </SelectItem>
                          <SelectItem value="final_recommendation">
                            Final Rec.
                          </SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(app.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setLocation(
                            `/dashboard/applications/${app.id}`,
                          )
                        }
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
