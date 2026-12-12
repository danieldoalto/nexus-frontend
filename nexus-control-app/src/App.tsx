import { useState, useEffect, type FormEvent } from "react";
import { ResponsiveLayout } from "./components/ResponsiveLayout";
import { Sidebar } from "./components/Sidebar";
import { DeviceDashboard } from "./components/DeviceDashboard";
import { Login } from "./components/Login";
import { Server, X } from "lucide-react";
import { apiFetch } from "./utils/api";
import type { Device } from "./types";

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    !!localStorage.getItem("token")
  );
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState("");
  const [newDeviceUrl, setNewDeviceUrl] = useState("");
  const [deviceToDelete, setDeviceToDelete] = useState<Device | null>(null);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setIsAuthenticated(false);
  };

  useEffect(() => {
    if (!isAuthenticated) return;

    apiFetch("/api/devices")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setDevices(data);
          if (data.length > 0 && !selectedDeviceId) {
            setSelectedDeviceId(data[0].id);
          }
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const handleAddDevice = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch("/api/devices", {
        method: "POST",
        body: JSON.stringify({ name: newDeviceName, url: newDeviceUrl }),
      });
      if (!res.ok) throw new Error("Failed to add device");
      const newDevice = await res.json();
      setDevices([...devices, newDevice]);
      setSelectedDeviceId(newDevice.id);
      setShowAddModal(false);
      setNewDeviceName("");
      setNewDeviceUrl("");
    } catch {
      alert("Failed to add device");
    }
  };

  const confirmDeleteDevice = async () => {
    if (!deviceToDelete) return;
    try {
      await apiFetch(`/api/devices/${deviceToDelete.id}`, { method: "DELETE" });
      setDevices(devices.filter((d) => d.id !== deviceToDelete.id));
      if (selectedDeviceId === deviceToDelete.id) {
        setSelectedDeviceId(null);
      }
      setDeviceToDelete(null);
    } catch {
      console.error("Failed to delete device");
    }
  };

  if (!isAuthenticated) {
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId);

  return (
    <ResponsiveLayout
      sidebar={
        <Sidebar
          devices={devices}
          selectedDeviceId={selectedDeviceId}
          onSelectDevice={setSelectedDeviceId}
          onAddDeviceClick={() => setShowAddModal(true)}
          onDeleteDevice={(id) => {
            const d = devices.find((x) => x.id === id);
            if (d) setDeviceToDelete(d);
          }}
          onLogout={handleLogout}
        />
      }
      header={
        selectedDevice ? (
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-foreground truncate">
              {selectedDevice.name}
            </h1>
            <span className="hidden sm:inline text-xs font-mono text-muted-foreground truncate">
              {selectedDevice.url}
            </span>
          </div>
        ) : undefined
      }
    >
      {selectedDevice ? (
        <DeviceDashboard device={selectedDevice} />
      ) : (
        <div className="flex flex-col items-center justify-center text-muted-foreground py-16">
          <Server className="w-16 h-16 mb-4 text-muted-foreground/30" />
          <h2 className="text-xl font-medium text-foreground mb-2">
            No Device Selected
          </h2>
          <p className="text-sm">
            Select a device from the sidebar or add a new one.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-6 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-colors text-sm"
          >
            Add New Device
          </button>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">
                Add New Device
              </h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddDevice} className="p-6">
              <div className="space-y-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-muted-foreground uppercase">
                    Device Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Raspberry Pi"
                    value={newDeviceName}
                    onChange={(e) => setNewDeviceName(e.target.value)}
                    className="bg-background border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-muted-foreground uppercase">
                    Agent API URL
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="e.g., http://192.168.1.10:8001"
                    value={newDeviceUrl}
                    onChange={(e) => setNewDeviceUrl(e.target.value)}
                    className="bg-background border border-input rounded-lg px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-bold text-foreground bg-secondary border border-border hover:bg-accent rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-primary hover:opacity-90 rounded-lg transition-colors"
                >
                  Save Agent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deviceToDelete && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">
                Remove Device
              </h2>
              <button
                onClick={() => setDeviceToDelete(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-muted-foreground mb-2">
                Remove this device from Nexus Control?
              </p>
              <p className="text-sm font-semibold text-foreground truncate">
                {deviceToDelete.name}
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setDeviceToDelete(null)}
                  className="px-4 py-2 text-xs font-bold text-foreground bg-secondary border border-border hover:bg-accent rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteDevice}
                  className="px-4 py-2 text-xs font-bold text-white bg-destructive hover:opacity-90 rounded-lg transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ResponsiveLayout>
  );
}