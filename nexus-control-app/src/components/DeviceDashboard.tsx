import { useEffect, useState, type FormEvent } from "react";
import type { Device, ServiceSummary } from "../types";
import { ServiceDetailView } from "./ServiceDetailView";
import { ServiceCard } from "./ServiceCard";
import { DashboardGrid } from "./DashboardGrid";
import { RefreshCw, Plus, X } from "lucide-react";
import { apiFetch } from "../utils/api";

interface DeviceDashboardProps {
  device: Device;
}

export function DeviceDashboard({ device }: DeviceDashboardProps) {
  const [services, setServices] = useState<ServiceSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [initialTab, setInitialTab] = useState<"overview" | "editor">("overview");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newServiceId, setNewServiceId] = useState("");
  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceDesc, setNewServiceDesc] = useState("");
  const [newServiceTags, setNewServiceTags] = useState("");
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const fetchServices = async (forceReload = false) => {
    setLoading(true);
    setError(null);
    try {
      if (forceReload) {
        try {
          await apiFetch(`/api/proxy/${device.id}/services/reload`, {
            method: "POST",
          });
        } catch (e) {
          console.warn("Failed to force reload services:", e);
        }
      }
      const res = await apiFetch(`/api/proxy/${device.id}/services`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(
          errorData.error || `Failed to fetch: ${res.statusText}`
        );
      }
      const data = await res.json();
      setServices(data);
      if (selectedServiceId && !data.find((s: any) => s.id === selectedServiceId)) {
        setSelectedServiceId(null);
      }
    } catch (err: any) {
      setError(err.message || "Error connecting to device agent.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateService = async (e: FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    setCreateError(null);
    try {
      const tagsArray = newServiceTags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      const res = await apiFetch(
        `/api/proxy/${device.id}/service-folders`,
        {
          method: "POST",
          body: JSON.stringify({
            id: newServiceId,
            name: newServiceName || null,
            description: newServiceDesc,
            tags: tagsArray,
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(
          errorData.detail || errorData.error || "Failed to create service"
        );
      }

      await fetchServices();
      const createdId = newServiceId;
      setNewServiceId("");
      setNewServiceName("");
      setNewServiceDesc("");
      setNewServiceTags("");
      setShowCreateModal(false);

      setInitialTab("editor");
      setSelectedServiceId(createdId);
    } catch (err: any) {
      setCreateError(err.message || "Failed to create service.");
    } finally {
      setCreateLoading(false);
    }
  };

  useEffect(() => {
    fetchServices(true);
  }, [device.id]);

  if (selectedServiceId) {
    return (
      <ServiceDetailView
        deviceId={device.id}
        serviceId={selectedServiceId}
        onBack={() => {
          setSelectedServiceId(null);
          setInitialTab("overview");
          fetchServices();
        }}
        initialTab={initialTab}
      />
    );
  }

  return (
    <>
      <div className="flex items-center justify-end gap-2 mb-4">
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-white bg-primary hover:opacity-90 rounded-lg transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">New Service</span>
        </button>
        <button
          onClick={() => fetchServices(true)}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-foreground bg-secondary border border-border hover:border-primary/50 rounded-lg transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
          />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>
      {loading && services.length === 0 ? (
          <div className="flex justify-center items-center h-64">
            <RefreshCw className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="bg-destructive/10 border border-destructive/50 text-destructive p-4 rounded-lg">
            <h3 className="font-semibold text-sm mb-1">Connection Error</h3>
            <p className="text-xs font-mono">{error}</p>
          </div>
        ) : services.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <div className="w-16 h-16 rounded-full bg-muted border border-border flex items-center justify-center mb-4">
              <Plus className="w-8 h-8" />
            </div>
            <p className="text-sm">No services found on this device.</p>
          </div>
        ) : (
          <DashboardGrid>
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                onSelect={setSelectedServiceId}
              />
            ))}
          </DashboardGrid>
        )}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Create New Service</h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setCreateError(null);
                }}
                className="text-muted-foreground hover:text-foreground"
                disabled={createLoading}
                type="button"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateService} className="p-6">
              {createError && (
                <div className="mb-4 bg-destructive/10 border border-destructive/50 p-3 rounded text-xs font-mono text-destructive">
                  Error: {createError}
                </div>
              )}

              <div className="space-y-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-muted-foreground uppercase">
                    Service ID / Folder Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., my_new_service"
                    pattern="^[a-z0-9_\-]+$"
                    title="Lowercase, numbers, hyphens and underscores only"
                    value={newServiceId}
                    onChange={(e) => setNewServiceId(e.target.value)}
                    className="bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    disabled={createLoading}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-muted-foreground uppercase">
                    Display Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., My New Web Service"
                    value={newServiceName}
                    onChange={(e) => setNewServiceName(e.target.value)}
                    className="bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    disabled={createLoading}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-muted-foreground uppercase">
                    Description
                  </label>
                  <textarea
                    placeholder="Short description..."
                    value={newServiceDesc}
                    onChange={(e) => setNewServiceDesc(e.target.value)}
                    rows={2}
                    className="bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                    disabled={createLoading}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-muted-foreground uppercase">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., web, database, local"
                    value={newServiceTags}
                    onChange={(e) => setNewServiceTags(e.target.value)}
                    className="bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    disabled={createLoading}
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setCreateError(null);
                  }}
                  disabled={createLoading}
                  className="px-4 py-2 text-xs font-bold text-foreground bg-secondary border border-border hover:bg-accent rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="px-4 py-2 text-xs font-bold text-white bg-primary hover:opacity-90 rounded-lg transition-colors disabled:opacity-50"
                >
                  {createLoading ? "Creating..." : "Create Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}