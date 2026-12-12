import { useEffect, useState } from "react";
import { apiFetch } from "../utils/api";
import { FileText, Save, RefreshCw, Code, AlertCircle, Plus, Trash2 } from "lucide-react";
import type { ServiceFile } from "../types";

interface ServiceEditorProps {
  deviceId: string;
  serviceId: string;
}

export function ServiceEditor({ deviceId, serviceId }: ServiceEditorProps) {
  const [files, setFiles] = useState<ServiceFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [originalContent, setOriginalContent] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleCreateFileSubmit = async () => {
    const trimmed = newFileName.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setShowCreateModal(false);
    setNewFileName("");
    try {
      const res = await apiFetch(
        `/api/proxy/${deviceId}/service-folders/${serviceId}/files`,
        {
          method: "POST",
          body: JSON.stringify({ path: trimmed, content: "" }),
        }
      );
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || errorData.error || "Failed to create file");
      }
      await fetchFiles();
      await loadFile(trimmed);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFileSubmit = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);
    setShowDeleteModal(false);
    try {
      const res = await apiFetch(
        `/api/proxy/${deviceId}/service-folders/${serviceId}/files?path=${encodeURIComponent(selectedFile)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || errorData.error || "Failed to delete file");
      }
      setSelectedFile(null);
      setFileContent("");
      setOriginalContent("");
      await fetchFiles();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchFiles = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(
        `/api/proxy/${deviceId}/service-folders/${serviceId}/files`
      );
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch files");
      }
      const data = await res.json();
      setFiles(data.files || []);
      if (data.files && data.files.length > 0 && !selectedFile) {
        loadFile(data.files[0].path);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadFile = async (path: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(
        `/api/proxy/${deviceId}/service-folders/${serviceId}/files/content?path=${encodeURIComponent(path)}`
      );
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to load file content");
      }
      const data = await res.json();
      setSelectedFile(path);
      setFileContent(data.content || "");
      setOriginalContent(data.content || "");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const saveFile = async () => {
    if (!selectedFile) return;
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch(
        `/api/proxy/${deviceId}/service-folders/${serviceId}/files/content`,
        {
          method: "PUT",
          body: JSON.stringify({ path: selectedFile, content: fileContent }),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || "Failed to save file");
      }
      setOriginalContent(fileContent);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const insertLinksTemplate = () => {
    const itemTemplateLines = [
      "  - id: \"app\"",
      "    name: \"Abrir App\"",
      "    url: \"http://localhost:3000\"",
      "    kind: \"web\" # web | admin | docs | monitoring | other",
      "    open_mode: \"tab\" # tab | window | external",
    ];

    setFileContent((prev) => {
      const lines = prev.split("\n");
      const linksIndex = lines.findIndex((line) =>
        /^\s*links:\s*(\[\])?\s*(#.*)?$/.test(line)
      );

      if (linksIndex === -1) {
        const template = `
# Links de acesso rápido para o serviço (Quick Links)
links:
  - id: "app"
    name: "Abrir App"
    url: "http://localhost:3000"
    kind: "web" # web | admin | docs | monitoring | other
    open_mode: "tab" # tab | window | external
`;
        const trimmed = prev.trimEnd();
        return trimmed ? `${trimmed}\n${template}` : template.trimStart();
      } else {
        const linksLine = lines[linksIndex];
        if (/\s*links:\s*\[\]/.test(linksLine)) {
          lines[linksIndex] = "links:\n" + itemTemplateLines.join("\n");
        } else {
          let insertIndex = linksIndex + 1;
          while (insertIndex < lines.length) {
            const line = lines[insertIndex];
            if (line.trim() === "" || /^\s+/.test(line) || /^\s*#/.test(line)) {
              insertIndex++;
            } else {
              break;
            }
          }
          lines.splice(insertIndex, 0, ...itemTemplateLines);
        }
        return lines.join("\n");
      }
    });
  };

  useEffect(() => {
    fetchFiles();
  }, [deviceId, serviceId]);

  const hasChanges = fileContent !== originalContent;

  return (
    <div className="flex h-[600px] bg-card border border-border rounded-lg overflow-hidden">
      <div className="w-64 border-r border-border flex flex-col bg-background shrink-0">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-widest">
            Files
          </h3>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowCreateModal(true)}
              title="Create File"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
            {selectedFile && (
              <button
                onClick={() => setShowDeleteModal(true)}
                title="Delete File"
                className="text-muted-foreground hover:text-destructive transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={fetchFiles}
              title="Refresh Files"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {files.map((f) => (
            <button
              key={f.path}
              onClick={() => loadFile(f.path)}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs text-left transition-colors ${
                selectedFile === f.path
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{f.path}</span>
            </button>
          ))}
          {files.length === 0 && !loading && (
            <div className="p-4 text-center text-xs text-muted-foreground">
              No files found
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <div className="h-12 border-b border-border flex items-center justify-between px-4 bg-background shrink-0">
          <div className="flex items-center gap-2 text-sm font-mono text-foreground truncate mr-4">
            <Code className="w-4 h-4 text-muted-foreground shrink-0" />
            <span className="truncate">{selectedFile || "No file selected"}</span>
            {hasChanges && (
              <span className="w-2 h-2 rounded-full bg-yellow-500 ml-2 shrink-0" />
            )}
          </div>
          <div className="flex items-center gap-2">
            {(selectedFile === "service.yml" ||
              selectedFile === "service.yaml" ||
              selectedFile?.endsWith("/service.yml") ||
              selectedFile?.endsWith("/service.yaml")) && (
              <button
                onClick={insertLinksTemplate}
                className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-secondary border border-border hover:border-muted-foreground text-foreground text-xs font-bold rounded transition-colors"
                title="Insert Quick Links Template"
              >
                <Plus className="w-3 h-3" /> Add Links
              </button>
            )}
            <button
              onClick={saveFile}
              disabled={!hasChanges || saving}
              className="shrink-0 flex items-center gap-2 px-3 py-1.5 bg-primary hover:opacity-90 disabled:opacity-50 text-primary-foreground text-xs font-bold rounded transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-destructive/10 border-b border-destructive/50 p-2 text-xs font-mono text-destructive flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <textarea
          value={fileContent}
          onChange={(e) => setFileContent(e.target.value)}
          disabled={loading || !selectedFile}
          className="flex-1 w-full p-4 bg-black/20 text-foreground font-mono text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
          spellCheck="false"
        />
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-lg max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-foreground mb-2">
              Create New File
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Enter the name/path of the new file. Use slashes for subdirectories.
            </p>
            <input
              type="text"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="e.g., config.json"
              className="w-full bg-background border border-input text-foreground rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary mb-4 font-mono"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateFileSubmit();
                if (e.key === "Escape") {
                  setShowCreateModal(false);
                  setNewFileName("");
                }
              }}
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setNewFileName("");
                }}
                className="px-4 py-2 text-xs font-bold text-foreground hover:bg-secondary rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateFileSubmit}
                disabled={!newFileName.trim()}
                className="px-4 py-2 text-xs font-bold text-white bg-primary hover:opacity-90 disabled:opacity-50 rounded-lg transition-colors"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-lg max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-foreground mb-2">
              Delete File
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Delete{" "}
              <span className="font-mono text-destructive font-bold">
                {selectedFile}
              </span>
              ? This cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-xs font-bold text-foreground hover:bg-secondary rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteFileSubmit}
                className="px-4 py-2 text-xs font-bold text-white bg-destructive hover:opacity-90 rounded-lg transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}