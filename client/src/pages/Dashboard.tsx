import { useEffect, useState } from "react";
import api from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Users, FileText, TrendingUp, Clock } from "lucide-react";

interface DashboardStats {
  totalJobs: number;
  activeJobs: number;
  totalCandidates: number;
  totalApplications: number;
  recentApplications: number;
  statusBreakdown: Record<string, number>;
}

interface RecentApp {
  id: string;
  status: string;
  aiScore: string | null;
  createdAt: string;
  candidateName: string;
  candidateEmail: string;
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

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentApps, setRecentApps] = useState<RecentApp[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/dashboard/stats"),
      api.get("/dashboard/recent"),
    ])
      .then(([statsRes, recentRes]) => {
        setStats(statsRes.data);
        setRecentApps(recentRes.data.applications);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your recruitment pipeline
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-xl">
                <Briefcase className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Jobs</p>
                <p className="text-2xl font-bold">{stats?.activeJobs || 0}</p>
                <p className="text-xs text-muted-foreground">
                  {stats?.totalJobs || 0} total
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-xl">
                <Users className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Candidates</p>
                <p className="text-2xl font-bold">
                  {stats?.totalCandidates || 0}
                </p>
                <p className="text-xs text-muted-foreground">talent pool</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 rounded-xl">
                <FileText className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Applications</p>
                <p className="text-2xl font-bold">
                  {stats?.totalApplications || 0}
                </p>
                <p className="text-xs text-muted-foreground">all time</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-orange-100 rounded-xl">
                <TrendingUp className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">This Week</p>
                <p className="text-2xl font-bold">
                  {stats?.recentApplications || 0}
                </p>
                <p className="text-xs text-muted-foreground">
                  new applications
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pipeline Status */}
      {stats?.statusBreakdown &&
        Object.keys(stats.statusBreakdown).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pipeline Overview</CardTitle>
              <CardDescription>
                Application status distribution
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {Object.entries(stats.statusBreakdown).map(
                  ([status, count]) => (
                    <div
                      key={status}
                      className="flex items-center gap-2 bg-muted/50 rounded-lg px-4 py-2"
                    >
                      <Badge
                        variant="secondary"
                        className={statusColors[status] || ""}
                      >
                        {status.replace(/_/g, " ")}
                      </Badge>
                      <span className="font-semibold">{count}</span>
                    </div>
                  ),
                )}
              </div>
            </CardContent>
          </Card>
        )}

      {/* Recent Applications */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Applications</CardTitle>
          <CardDescription>Latest candidates in the pipeline</CardDescription>
        </CardHeader>
        <CardContent>
          {recentApps.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No applications yet</p>
              <p className="text-sm mt-1">
                Applications will appear here as candidates apply
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentApps.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium">
                      {app.candidateName?.charAt(0)?.toUpperCase() || "?"}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">
                      {app.candidateName}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {app.jobTitle} &middot; {app.candidateEmail}
                    </div>
                  </div>
                  {app.aiScore && (
                    <div className="text-sm font-semibold text-primary">
                      {parseFloat(app.aiScore).toFixed(0)}%
                    </div>
                  )}
                  <Badge
                    variant="secondary"
                    className={`text-xs ${statusColors[app.status] || ""}`}
                  >
                    {app.status.replace(/_/g, " ")}
                  </Badge>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(app.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
