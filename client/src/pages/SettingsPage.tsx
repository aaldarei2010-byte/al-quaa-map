import { useAuth } from "@/contexts/AuthContext";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function SettingsPage() {
  const { user, company } = useAuth();

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Account and company settings</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your account information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Name</span>
            <span className="font-medium">{user?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Email</span>
            <span className="font-medium">{user?.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Role</span>
            <Badge variant="secondary">{user?.role}</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Company</CardTitle>
          <CardDescription>Organization details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Company Name</span>
            <span className="font-medium">{company?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Slug</span>
            <span className="font-medium">{company?.slug}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Integrations</CardTitle>
          <CardDescription>
            External service connections
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <div className="font-medium">n8n Workflow Engine</div>
              <div className="text-xs text-muted-foreground">
                Email intake automation
              </div>
            </div>
            <Badge variant="outline">Configure in n8n</Badge>
          </div>
          <div className="flex justify-between items-center">
            <div>
              <div className="font-medium">MinIO Storage</div>
              <div className="text-xs text-muted-foreground">
                File storage for CVs and videos
              </div>
            </div>
            <Badge variant="outline">Connected</Badge>
          </div>
          <div className="flex justify-between items-center">
            <div>
              <div className="font-medium">AI Models</div>
              <div className="text-xs text-muted-foreground">
                Qwen3-30B + GPT-5.4
              </div>
            </div>
            <Badge variant="outline">Requires API Keys</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
