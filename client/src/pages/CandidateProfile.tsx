import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  GraduationCap,
  FileText,
  Download,
  Send,
} from "lucide-react";

interface CandidateData {
  candidate: any;
  documents: any[];
  applications: any[];
  scores: any[];
  notes: any[];
}

export default function CandidateProfile() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [data, setData] = useState<CandidateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [noteText, setNoteText] = useState("");
  const [submittingNote, setSubmittingNote] = useState(false);

  const fetchData = () => {
    api
      .get(`/candidates/${params.id}`)
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, [params.id]);

  const addNote = async () => {
    if (!noteText.trim()) return;
    setSubmittingNote(true);
    try {
      await api.post(`/candidates/${params.id}/notes`, {
        content: noteText,
      });
      setNoteText("");
      fetchData();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!data) return <div className="text-center py-16 text-muted-foreground">Candidate not found</div>;

  const { candidate, documents, applications, scores, notes } = data;

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setLocation("/dashboard/candidates")}
      >
        <ArrowLeft className="w-4 h-4 mr-1" />
        Back to Candidates
      </Button>

      {/* Header */}
      <div className="flex items-start gap-6">
        <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center flex-shrink-0">
          <span className="text-2xl font-bold text-primary">
            {(candidate.nameEn || candidate.nameAr || "?").charAt(0).toUpperCase()}
          </span>
        </div>
        <div>
          <h1 className="text-2xl font-bold">
            {candidate.nameEn || candidate.nameAr || "Unknown"}
          </h1>
          {candidate.headline && (
            <p className="text-muted-foreground">{candidate.headline}</p>
          )}
          <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted-foreground">
            {candidate.email && (
              <span className="flex items-center gap-1">
                <Mail className="w-3 h-3" />
                {candidate.email}
              </span>
            )}
            {candidate.phone && (
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3" />
                {candidate.phone}
              </span>
            )}
            {candidate.location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {candidate.location}
              </span>
            )}
            {candidate.yearsOfExperience != null && (
              <span className="flex items-center gap-1">
                <Briefcase className="w-3 h-3" />
                {candidate.yearsOfExperience} years exp.
              </span>
            )}
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="experience">Experience</TabsTrigger>
          <TabsTrigger value="scores">AI Scores ({scores.length})</TabsTrigger>
          <TabsTrigger value="documents">
            Documents ({documents.length})
          </TabsTrigger>
          <TabsTrigger value="notes">Notes ({notes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {candidate.summary && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{candidate.summary}</p>
                </CardContent>
              </Card>
            )}

            {(candidate.skills as string[])?.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Skills</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {(candidate.skills as string[]).map(
                      (skill: string, i: number) => (
                        <Badge key={i} variant="secondary">
                          {skill}
                        </Badge>
                      ),
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Applications for this candidate */}
          {applications.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Applications</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {applications.map((app: any) => (
                    <div
                      key={app.id}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                    >
                      <div>
                        <Badge variant="outline" className="text-xs">
                          {app.status.replace(/_/g, " ")}
                        </Badge>
                        <span className="ml-2 text-sm">
                          via {app.appliedVia || "unknown"}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        {app.aiScore && (
                          <span className="text-sm font-semibold text-primary">
                            Score: {parseFloat(app.aiScore).toFixed(0)}%
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {new Date(app.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="experience" className="space-y-6 mt-6">
          {(candidate.experience as any[])?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Briefcase className="w-4 h-4" />
                  Work Experience
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(candidate.experience as any[]).map(
                  (exp: any, i: number) => (
                    <div
                      key={i}
                      className="border-l-2 border-primary/20 pl-4 pb-4"
                    >
                      <div className="font-medium">{exp.title}</div>
                      <div className="text-sm text-muted-foreground">
                        {exp.company}
                        {exp.location ? ` - ${exp.location}` : ""}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {exp.start_date} — {exp.is_current ? "Present" : exp.end_date}
                      </div>
                      {exp.description && (
                        <p className="text-sm mt-2">{exp.description}</p>
                      )}
                    </div>
                  ),
                )}
              </CardContent>
            </Card>
          )}

          {(candidate.education as any[])?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <GraduationCap className="w-4 h-4" />
                  Education
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(candidate.education as any[]).map(
                  (edu: any, i: number) => (
                    <div key={i} className="border-l-2 border-primary/20 pl-4">
                      <div className="font-medium">
                        {edu.degree} in {edu.field}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {edu.institution}
                        {edu.year ? ` (${edu.year})` : ""}
                      </div>
                    </div>
                  ),
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="scores" className="space-y-6 mt-6">
          {scores.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                No AI evaluations yet
              </CardContent>
            </Card>
          ) : (
            scores.map((score: any) => (
              <Card key={score.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">AI Evaluation</CardTitle>
                    <div className="text-2xl font-bold text-primary">
                      {parseFloat(score.overallScore).toFixed(0)}%
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-4 gap-4">
                    {score.skillsMatch && (
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-lg font-semibold">
                          {parseFloat(score.skillsMatch).toFixed(0)}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Skills
                        </div>
                      </div>
                    )}
                    {score.experienceMatch && (
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-lg font-semibold">
                          {parseFloat(score.experienceMatch).toFixed(0)}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Experience
                        </div>
                      </div>
                    )}
                    {score.educationMatch && (
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-lg font-semibold">
                          {parseFloat(score.educationMatch).toFixed(0)}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Education
                        </div>
                      </div>
                    )}
                    {score.cultureFit && (
                      <div className="text-center p-3 bg-muted/50 rounded-lg">
                        <div className="text-lg font-semibold">
                          {parseFloat(score.cultureFit).toFixed(0)}%
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Culture
                        </div>
                      </div>
                    )}
                  </div>
                  {score.explanation && (
                    <div className="text-sm whitespace-pre-wrap">
                      {score.explanation}
                    </div>
                  )}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>Model: {score.model}</span>
                    {score.tokensUsed && (
                      <span>Tokens: {score.tokensUsed.toLocaleString()}</span>
                    )}
                    {score.costUsd && (
                      <span>Cost: ${parseFloat(score.costUsd).toFixed(4)}</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="documents" className="space-y-6 mt-6">
          {documents.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                No documents uploaded
              </CardContent>
            </Card>
          ) : (
            documents.map((doc: any) => (
              <Card key={doc.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="w-8 h-8 text-muted-foreground" />
                    <div>
                      <div className="font-medium text-sm">
                        {doc.fileName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {doc.type} &middot;{" "}
                        {doc.fileSize
                          ? `${(doc.fileSize / 1024).toFixed(1)} KB`
                          : "Unknown size"}
                      </div>
                    </div>
                  </div>
                  {doc.downloadUrl && (
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={doc.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Download
                      </a>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="notes" className="space-y-6 mt-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex gap-3">
                <Textarea
                  placeholder="Add a note about this candidate..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={3}
                  className="flex-1"
                />
                <Button
                  onClick={addNote}
                  disabled={submittingNote || !noteText.trim()}
                  className="self-end"
                >
                  <Send className="w-4 h-4 mr-1" />
                  Add
                </Button>
              </div>
            </CardContent>
          </Card>
          {notes.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-4">
              No notes yet
            </p>
          ) : (
            notes.map((note: any) => (
              <Card key={note.id}>
                <CardContent className="p-4">
                  <p className="text-sm whitespace-pre-wrap">
                    {note.content}
                  </p>
                  <div className="text-xs text-muted-foreground mt-2">
                    {new Date(note.createdAt).toLocaleString()}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
