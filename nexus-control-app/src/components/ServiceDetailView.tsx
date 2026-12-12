import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Play,
  Square,
  RotateCcw,
  Activity,
  Terminal,
  Trash2,
  X,
  ExternalLink,
  Globe,
  Shield,
  FileText,
  BarChart3,
  Link2,
} from "lucide-react";
import type { ServiceDetail, JobResponse } from "../types";
import { apiFetch } from "../utils/api";
import { ServiceEditor } from "./ServiceEditor";

interface ServiceDetailViewProps {
  deviceId: string;
  serviceId: string;
  onBack: () => void;
  initialTab?: "overview" | "editor";
}

export function ServiceDetailView({
  deviceId,
  serviceId,
  onBack,
  initialTab = "overview",
}: ServiceDetailViewProps) {
  const [detail, setDetail] = useState<ServiceDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionResult, setActionResult] = useState<{
    success: boolean;
    stdout: string;
    stderr: string;
  } | null>(null);

  const [activeJobs, setActiveJobs] = useState<Record<string, string>>({});
  const [jobResults, setJobResults] = useState<Record<string, JobResponse>>({});
  const [activeTab, setActiveTab] = useState<"overview" | "editor">(initialTab);

  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDeleteService = async () => {
    setDeleting(true);
    try {
      const res = await apiFetch(
        `/api/proxy/${deviceId}/service-folders/${serviceId}?confirm=true`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(
          errorData.detail || errorData.error || "Failed to delete service"
        );
      }
      setShowDeleteConfirm(false);
      onBack();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(
        `/api/proxy/${deviceId}/services/${serviceId}`
      );
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch service details");
      }
      const data = await res.json();
      setDetail(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [deviceId, serviceId]);

  const handleAction = async (action: "start" | "stop" | "restart") => {
    setActionLoading(action);
    setActionResult(null);
    try {
      const res = await apiFetch(
        `/api/proxy/${deviceId}/services/${serviceId}/action`,
        {
          method: "POST",
          body: JSON.stringify({ action }),
        }
      );
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to perform action");
      }
      const data = await res.json();
      setActionResult(data);
      await fetchDetail();
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRunScript = async (scriptId: string) => {
    try {
      const res = await apiFetch(
        `/api/proxy/${deviceId}/services/${serviceId}/scripts/${scriptId}/run`,
        { method: "POST" }
      );
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to start script");
      }
      const data = await res.json();
      setActiveJobs((prev) => ({ ...prev, [scriptId]: data.job_id }));
      pollJob(scriptId, data.job_id);
    } catch (err: any) {
      alert(`Failed to run script: ${err.message}`);
    }
  };

  const pollJob = async (scriptId: string, jobId: string) => {
    try {
      const res = await apiFetch(`/api/proxy/${deviceId}/jobs/${jobId}`);
      if (!res.ok) {
        if (res.status === 404) {
          setActiveJobs((prev) => {
            const next = { ...prev };
            delete next[scriptId];
            return next;
          });
        }
        return;
      }
      const data: JobResponse = await res.json();
      if (data.status === "completed" || data.status === "failed") {
        setJobResults((prev) => ({ ...prev, [scriptId]: data }));
        setActiveJobs((prev) => {
          const next = { ...prev };
          delete next[scriptId];
          return next;
        });
      } else {
        setTimeout(() => pollJob(scriptId, jobId), 2000);
      }
    } catch (err) {
      console.error("Error polling job", err);
    }
  };

  if (loading && !detail) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <Activity className="animate-spin text-muted-foreground w-8 h-8" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="flex-1 p-8 bg-background">
        <button
          onClick={onBack}
          className="flex items-center text-muted-foreground hover:text-foreground mb-4 transition-colors text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Voltar ao Dashboard
        </button>
        <div className="bg-destructive/10 border border-destructive/50 text-destructive p-4 rounded-lg text-sm font-mono">
          Error: {error}
        </div>
      </div>
    );
  }

  const handleOpenLink = (link: any) => {
    if (link.open_mode === "window") {
      window.open(link.url, "_blank", "noopener,noreferrer,width=1000,height=800");
    } else if (link.open_mode === "tab") {
      window.open(link.url, "_blank", "noopener,noreferrer");
    } else {
      window.open(link.url, "_blank");
    }
  };

  const getLinkIcon = (kind: string) => {
    switch (kind) {
      case "web": return <Globe className="w-4 h-4" />;
      case "admin": return <Shield className="w-4 h-4" />;
      case "docs": return <FileText className="w-4 h-4" />;
      case "monitoring": return <BarChart3 className="w-4 h-4" />;
      default: return <Link2 className="w-4 h-4" />;
    }
  };

  const getLinkStyle = (kind: string) => {
    switch (kind) {
      case "web": return "text-blue-400 hover:text-blue-300 hover:bg-blue-950/20 border-blue-900/50 hover:border-blue-500";
      case "admin": return "text-red-400 hover:text-red-300 hover:bg-red-950/20 border-red-900/50 hover:border-red-500";
      case "docs": return "text-green-400 hover:text-green-300 hover:bg-green-950/20 border-green-900/50 hover:border-green-500";
      case "monitoring": return "text-purple-400 hover:text-purple-300 hover:bg-purple-950/20 border-purple-900/50 hover:border-purple-500";
      default: return "text-foreground hover:text-primary hover:bg-accent/30 border-border hover:border-muted-foreground";
    }
  };

  const isRunning =
    detail.status === "active" ||
    detail.status === "running" ||
    detail.status_exit_code === 0;

  return (
    <div className="space-y-6">
      <header className="shrink-0 border-b border-border bg-card">
        <div className="px-4 sm:px-6 lg:px-8 py-4 space-y-3">
          <button
            onClick={onBack}
            className="flex items-center text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wider"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Voltar ao Dashboard
          </button>

          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">{detail.name}</h1>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${
                  isRunning
                    ? "bg-green-500/20 text-green-400 border-green-800/50"
                    : "bg-red-500/20 text-red-400 border-red-800/50"
                }`}
              >
                {isRunning ? "● running" : "● stopped"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2">
            <button
              onClick={() => handleAction("start")}
              disabled={!!actionLoading}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors text-xs font-bold uppercase"
            >
              <Play className="w-4 h-4" />
              <span className="hidden sm:inline">Start</span>
            </button>
            <button
              onClick={() => handleAction("stop")}
              disabled={!!actionLoading}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors text-xs font-bold uppercase"
            >
              <Square className="w-4 h-4" />
              <span className="hidden sm:inline">Stop</span>
            </button>
            <button
              onClick={() => handleAction("restart")}
              disabled={!!actionLoading}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors text-xs font-bold uppercase"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">Restart</span>
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-destructive/10 border border-destructive/50 text-destructive hover:bg-destructive/20 rounded-lg transition-colors text-xs font-bold uppercase"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          </div>
        </div>

        <div className="border-t border-border flex gap-6 px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => setActiveTab("overview")}
            className={`py-3 text-xs font-bold uppercase tracking-widest border-b-2 transition-colors ${
              activeTab === "overview"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab("editor")}
            className={`py-3 text-xs font-bold uppercase tracking-widest border-b-2 transition-colors ${
              activeTab === "editor"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Configuration Editor
          </button>
        </div>
      </header>

      <main className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6 flex-1">
        {activeTab === "editor" ? (
          <ServiceEditor deviceId={deviceId} serviceId={serviceId} />
        ) : (
          <>
            {actionResult && (
              <div
                className={`p-4 rounded-lg border ${
                  actionResult.success
                    ? "bg-card border-green-900/50"
                    : "bg-card border-destructive/50"
                }`}
              >
                <h3
                  className={`font-semibold text-sm mb-2 ${
                    actionResult.success ? "text-green-400" : "text-destructive"
                  }`}
                >
                  Action {actionResult.success ? "Succeeded" : "Failed"}
                </h3>
                {actionResult.stdout && (
                  <pre className="bg-muted border border-border p-3 rounded text-xs font-mono text-green-500 whitespace-pre-wrap overflow-x-auto">
                    {actionResult.stdout}
                  </pre>
                )}
                {actionResult.stderr && (
                  <pre className="bg-muted border border-border p-3 rounded text-xs font-mono text-red-400 whitespace-pre-wrap mt-2 overflow-x-auto">
                    {actionResult.stderr}
                  </pre>
                )}
              </div>
            )}

            {detail.links && detail.links.length > 0 && (
              <div className="rounded-lg border border-border bg-card overflow-hidden">
                <div className="px-5 py-3 border-b border-border bg-accent/30">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-widest flex items-center gap-2">
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                    Access Links
                  </h3>
                </div>
                <div className="p-5 flex flex-wrap gap-3">
                  {detail.links.map((link) => (
                    <div key={link.id} className="relative group">
                      <button
                        onClick={() => handleOpenLink(link)}
                        className={`flex items-center gap-2 px-4 py-2 border rounded text-xs font-semibold transition-all ${getLinkStyle(link.kind)}`}
                      >
                        {getLinkIcon(link.kind)}
                        <span>{link.name}</span>
                        <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-lg border border-border bg-card overflow-hidden">
              <div className="px-5 py-3 border-b border-border bg-accent/30">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-widest flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5" />
                  Custom Scripts
                </h3>
              </div>
              <div className="divide-y divide-border">
                {(!detail.custom_scripts || detail.custom_scripts.length === 0) ? (
                  <div className="p-5 text-muted-foreground text-xs text-center">
                    No custom scripts configured.
                  </div>
                ) : (
                  detail.custom_scripts.map((script) => {
                    const running = !!activeJobs[script.id];
                    const result = jobResults[script.id];
                    return (
                      <div key={script.id} className="p-5">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <h4 className="font-semibold text-foreground text-sm">{script.name}</h4>
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">{script.file}</p>
                          </div>
                          <button
                            onClick={() => handleRunScript(script.id)}
                            disabled={running}
                            className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/30 text-primary hover:border-primary rounded text-xs font-bold uppercase transition-colors disabled:opacity-50"
                          >
                            {running && <Activity className="w-3.5 h-3.5 animate-spin" />}
                            {running ? "Running..." : "Run"}
                          </button>
                        </div>
                        {result && !running && (
                          <div
                            className={`mt-3 p-3 rounded border text-sm ${
                              result.status === "completed" && result.exit_code === 0
                                ? "bg-muted border-border"
                                : "bg-destructive/10 border-destructive/30"
                            }`}
                          >
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-xs font-bold text-muted-foreground uppercase">Result</span>
                              <span className="text-xs font-mono text-muted-foreground">Exit: {result.exit_code}</span>
                            </div>
                            {result.stdout && (
                              <pre className="text-xs font-mono bg-black/20 border border-border p-3 rounded overflow-x-auto text-green-500">{result.stdout}</pre>
                            )}
                            {result.stderr && (
                              <pre className="text-xs font-mono bg-black/20 border border-border p-3 rounded overflow-x-auto text-red-400 mt-2">{result.stderr}</pre>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card overflow-hidden">
              <div className="px-5 py-3 border-b border-border bg-accent/30">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-widest">Service Status Logs</h3>
              </div>
              <div className="p-5">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-bold text-muted-foreground uppercase mb-1">Standard Output</h4>
                    <pre className="bg-muted border border-border text-green-500 p-3 rounded text-xs font-mono overflow-x-auto whitespace-pre-wrap min-h-[4rem]">
                      {detail.status_stdout || "(empty)"}
                    </pre>
                  </div>
                  {detail.status_stderr && (
                    <div>
                      <h4 className="text-xs font-bold text-muted-foreground uppercase mb-1">Standard Error</h4>
                      <pre className="bg-muted border border-border text-red-400 p-3 rounded text-xs font-mono overflow-x-auto whitespace-pre-wrap min-h-[4rem]">
                        {detail.status_stderr}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Delete Service</h2>
              <button onClick={() => setShowDeleteConfirm(false)} className="text-muted-foreground hover:text-foreground" disabled={deleting}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-muted-foreground mb-4">This will delete all configuration files and scripts.</p>
              <p className="text-xs font-mono bg-muted border border-border p-2.5 rounded text-destructive truncate mb-6">
                services_config/{serviceId}
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleting}
                  className="px-4 py-2 text-xs font-bold text-foreground bg-secondary border border-border hover:bg-accent rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteService}
                  disabled={deleting}
                  className="px-4 py-2 text-xs font-bold text-white bg-destructive hover:opacity-90 rounded transition-colors disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}