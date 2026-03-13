import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { ListChecks, Download, Share2 } from "lucide-react";

interface Shortlist {
  id: string;
  name: string;
  description: string | null;
  status: string;
  candidateIds: string[];
  applicationIds: string[];
  shareToken: string | null;
  exportedAt: string | null;
  createdAt: string;
}

export default function Shortlists() {
  const [shortlists, setShortlists] = useState<Shortlist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/shortlist")
      .then((res) => setShortlists(res.data.shortlists))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const exportShortlist = async (id: string) => {
    try {
      const response = await api.get(`/shortlist/${id}/export`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "shortlist.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Export failed:", err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Shortlists</h1>
        <p className="text-muted-foreground">
          Curated candidate packages for employers
        </p>
      </div>

      {shortlists.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <ListChecks className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
            <p className="text-muted-foreground">No shortlists created yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Create shortlists from the Applications page by selecting candidates
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {shortlists.map((sl) => (
            <Card key={sl.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-lg">{sl.name}</h3>
                    {sl.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {sl.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                      <Badge variant="outline">{sl.status}</Badge>
                      <span>
                        {(sl.candidateIds as string[])?.length || 0} candidates
                      </span>
                      <span>
                        Created{" "}
                        {new Date(sl.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportShortlist(sl.id)}
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Export
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
