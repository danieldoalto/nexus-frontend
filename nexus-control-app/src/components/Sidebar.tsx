import { Plus, Trash2, Server, LogOut } from "lucide-react";
import type { Device } from "../types";

interface SidebarProps {
  devices: Device[];
  selectedDeviceId: string | null;
  onSelectDevice: (id: string) => void;
  onAddDeviceClick: () => void;
  onDeleteDevice: (id: string) => void;
  onLogout: () => void;
}

export function Sidebar({
  devices,
  selectedDeviceId,
  onSelectDevice,
  onAddDeviceClick,
  onDeleteDevice,
  onLogout,
}: SidebarProps) {
  return (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      <div className="flex items-center justify-between h-16 px-4 border-b border-sidebar-border shrink-0">
        <div className="flex items-center gap-2">
          <Server className="w-5 h-5 text-sidebar-primary" />
          <span className="font-bold text-base text-sidebar-primary">Nexus Control</span>
        </div>
        <button
          onClick={onAddDeviceClick}
          className="p-1.5 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent rounded transition-colors"
          title="Add Device"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="text-[11px] font-semibold text-sidebar-foreground/50 uppercase tracking-wider px-2 mb-3">
          Devices
        </div>
        {devices.length === 0 ? (
          <div className="px-2 text-xs text-sidebar-foreground/50 text-center py-8">
            No devices configured.
          </div>
        ) : (
          <ul className="space-y-1">
            {devices.map((device) => (
              <li key={device.id}>
                <div
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer text-sm transition-all group ${
                    selectedDeviceId === device.id
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  }`}
                  onClick={() => onSelectDevice(device.id)}
                >
                  <div className="truncate flex-1 min-w-0">
                    <div className="font-medium truncate">{device.name}</div>
                    <div className="text-[10px] font-mono text-sidebar-foreground/40 truncate">
                      {device.url}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onDeleteDevice(device.id);
                    }}
                    className="text-sidebar-foreground/40 hover:text-red-400 p-1 transition-colors shrink-0 ml-2"
                    title="Remove Device"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-sidebar-border p-3 shrink-0">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors cursor-pointer" onClick={onLogout}>
          <div className="w-8 h-8 rounded-full bg-sidebar-primary/20 flex items-center justify-center text-sidebar-primary text-xs font-bold">
            A
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">Admin</p>
            <p className="text-[10px] text-sidebar-foreground/50 truncate">admin@nexus.local</p>
          </div>
          <LogOut className="w-4 h-4 text-sidebar-foreground/40 hover:text-sidebar-foreground shrink-0" />
        </div>
      </div>
    </div>
  );
}
