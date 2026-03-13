import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, MapPin, Clock, Users, Edit } from "lucide-react";

interface Job {
  id: string;
  title: string;
  description: string;
  requirements: string | null;
  skills: string[];
  location: string | null;
  locationType: string | null;
  department: string | null;
  experienceMin: number | null;
  experienceMax: number | null;
  educationLevel: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  status: string;
  intakeEmail: string | null;
  createdAt: string;
}

interface StatusCount {
  status: string;
  count: number;
}

const statusBadge: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800",
  active: "bg-green-100 text-green-800",
  paused: "bg-yellow-100 text-yellow-800",
  closed: "bg-red-100 text-red-800",
};

export default function JobDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [job, setJob] = useState<Job | null>(null);
  const [statusCounts, setStatusCounts] = useState<StatusCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/jobs/${params.id}`)
      .then((res) => {
        setJob(res.data.job);
        setStatusCounts(res.data.statusCounts);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [params.id]);

  const updateStatus = async (status: string) => {
    try {
      const { data } = await api.patch(`/jobs/${params.id}`, { status });
      setJob(data.job);
    } catch (err) {
      console.error("Update status error:", err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!job) {
    return <div className="text-center py-16 text-muted-foreground">Job not found</div>;
  }

  const totalApps = statusCounts.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/dashboard/jobs")}
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{job.title}</h1>
            <Badge
              variant="secondary"
              className={statusBadge[job.status] || ""}
            >
              {job.status}
            </Badge>
          </div>
          <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
            {job.location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {job.location}
                {job.locationType && ` (${job.locationType})`}
              </span>
            )}
            {job.department && <span>{job.department}</span>}
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {totalApps} applications
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(job.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Select value={job.status} onValueChange={updateStatus}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Pipeline Overview */}
      {statusCounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Application Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {statusCounts.map((sc) => (
                <div
                  key={sc.status}
                  className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2 text-sm"
                >
                  <span className="capitalize">
                    {sc.status.replace(/_/g, " ")}
                  </span>
                  <span className="font-bold">{sc.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Description</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none whitespace-pre-wrap">
                {job.description}
              </div>
            </CardContent>
          </Card>

          {job.requirements && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Requirements</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none whitespace-pre-wrap">
                  {job.requirements}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {(job.skills as string[])?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Required Skills</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {(job.skills as string[]).map((skill, i) => (
                    <Badge key={i} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {job.experienceMin != null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Experience</span>
                  <span>
                    {job.experienceMin}
                    {job.experienceMax ? `–${job.experienceMax}` : "+"} years
                  </span>
                </div>
              )}
              {job.educationLevel && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Education</span>
                  <span>{job.educationLevel}</span>
                </div>
              )}
              {job.salaryMin && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Salary</span>
                  <span>
                    {job.salaryMin.toLocaleString()}
                    {job.salaryMax
                      ? `–${job.salaryMax.toLocaleString()}`
                      : "+"}{" "}
                    {job.salaryCurrency}
                  </span>
                </div>
              )}
              {job.intakeEmail && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Intake Email</span>
                  <span className="text-xs">{job.intakeEmail}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Button
            className="w-full"
            onClick={() =>
              setLocation(
                `/dashboard/applications?jobId=${job.id}`,
              )
            }
          >
            View Applications
          </Button>
        </div>
      </div>
    </div>
  );
}
