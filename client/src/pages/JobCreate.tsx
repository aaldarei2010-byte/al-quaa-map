import { useState } from "react";
import { useLocation } from "wouter";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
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
import { ArrowLeft } from "lucide-react";

export default function JobCreate() {
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    requirements: "",
    skills: "",
    location: "",
    locationType: "onsite",
    department: "",
    experienceMin: "",
    experienceMax: "",
    educationLevel: "",
    salaryMin: "",
    salaryMax: "",
    salaryCurrency: "USD",
    intakeEmail: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload = {
        ...form,
        skills: form.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        experienceMin: form.experienceMin
          ? parseInt(form.experienceMin)
          : null,
        experienceMax: form.experienceMax
          ? parseInt(form.experienceMax)
          : null,
        salaryMin: form.salaryMin ? parseInt(form.salaryMin) : null,
        salaryMax: form.salaryMax ? parseInt(form.salaryMax) : null,
      };

      const { data } = await api.post("/jobs", payload);
      setLocation(`/dashboard/jobs/${data.job.id}`);
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to create job");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/dashboard/jobs")}
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Create Job</h1>
          <p className="text-muted-foreground">
            Post a new job opening
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg">
            {error}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Job Title *</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Senior Software Engineer"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe the role, responsibilities, and what makes it exciting..."
                rows={6}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="requirements">Requirements</Label>
              <Textarea
                id="requirements"
                value={form.requirements}
                onChange={(e) =>
                  setForm({ ...form, requirements: e.target.value })
                }
                placeholder="List the key requirements for this position..."
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="skills">Skills (comma-separated)</Label>
              <Input
                id="skills"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                placeholder="React, TypeScript, Node.js, PostgreSQL"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="e.g. Dubai, UAE"
                />
              </div>
              <div className="space-y-2">
                <Label>Location Type</Label>
                <Select
                  value={form.locationType}
                  onValueChange={(v) =>
                    setForm({ ...form, locationType: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="onsite">On-site</SelectItem>
                    <SelectItem value="remote">Remote</SelectItem>
                    <SelectItem value="hybrid">Hybrid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  value={form.department}
                  onChange={(e) =>
                    setForm({ ...form, department: e.target.value })
                  }
                  placeholder="e.g. Engineering"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="educationLevel">Education Level</Label>
                <Input
                  id="educationLevel"
                  value={form.educationLevel}
                  onChange={(e) =>
                    setForm({ ...form, educationLevel: e.target.value })
                  }
                  placeholder="e.g. Bachelor's degree"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Experience (years)</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    type="number"
                    value={form.experienceMin}
                    onChange={(e) =>
                      setForm({ ...form, experienceMin: e.target.value })
                    }
                    placeholder="Min"
                  />
                  <span className="text-muted-foreground">to</span>
                  <Input
                    type="number"
                    value={form.experienceMax}
                    onChange={(e) =>
                      setForm({ ...form, experienceMax: e.target.value })
                    }
                    placeholder="Max"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Salary Range</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    type="number"
                    value={form.salaryMin}
                    onChange={(e) =>
                      setForm({ ...form, salaryMin: e.target.value })
                    }
                    placeholder="Min"
                  />
                  <span className="text-muted-foreground">to</span>
                  <Input
                    type="number"
                    value={form.salaryMax}
                    onChange={(e) =>
                      setForm({ ...form, salaryMax: e.target.value })
                    }
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="intakeEmail">
                Intake Email (for n8n automation)
              </Label>
              <Input
                id="intakeEmail"
                type="email"
                value={form.intakeEmail}
                onChange={(e) =>
                  setForm({ ...form, intakeEmail: e.target.value })
                }
                placeholder="jobs+role@company.com"
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3 justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation("/dashboard/jobs")}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Job"}
          </Button>
        </div>
      </form>
    </div>
  );
}
