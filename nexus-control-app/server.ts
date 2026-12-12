import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();


// Device interface
interface Device {
  id: string;
  name: string;
  url: string;
}

const DATA_FILE = path.join(process.cwd(), "devices.json");

// Helper to read/write devices
function getDevices(): Device[] {
  if (!fs.existsSync(DATA_FILE)) {
    return [];
  }
  try {
    const data = fs.readFileSync(DATA_FILE, "utf8");
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

function saveDevices(devices: Device[]) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(devices, null, 2), "utf8");
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Auth setup
  const tokens = new Set<string>();
  const ADMIN_USER = process.env.ADMIN_USERNAME || "admin";
  const ADMIN_PASS = process.env.ADMIN_PASSWORD || "admin";

  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    if (username === ADMIN_USER && password === ADMIN_PASS) {
      const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
      tokens.add(token);
      res.json({ token });
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const token = authHeader.split(" ")[1];
    if (!tokens.has(token)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    next();
  };

  // API routes
  app.get("/api/devices", requireAuth, (req, res) => {
    res.json(getDevices());
  });

  app.post("/api/devices", requireAuth, (req, res) => {
    const devices = getDevices();
    const newDevice: Device = {
      id: Date.now().toString(),
      name: req.body.name,
      url: req.body.url.replace(/\/$/, ""), // remove trailing slash
    };
    devices.push(newDevice);
    saveDevices(devices);
    res.json(newDevice);
  });

  app.delete("/api/devices/:id", requireAuth, (req, res) => {
    let devices = getDevices();
    devices = devices.filter((d) => d.id !== req.params.id);
    saveDevices(devices);
    res.json({ success: true });
  });

  // Proxy route for device API
  // This forwards requests to the device agent
  app.all("/api/proxy/:deviceId/*", requireAuth, async (req, res) => {
    const devices = getDevices();
    const device = devices.find((d) => d.id === req.params.deviceId);
    
    if (!device) {
      res.status(404).json({ error: "Device not found" });
      return;
    }

    const prefix = `/api/proxy/${device.id}/`;
    const apiPathAndQuery = req.originalUrl.substring(req.originalUrl.indexOf(prefix) + prefix.length);
    const targetUrl = `${device.url}/api/v1/${apiPathAndQuery}`;

    try {
      // Detect if URL is a local IP, which the cloud server cannot reach
      const urlObj = new URL(targetUrl);
      const isLocal = /^(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(urlObj.hostname);
      const allowLocal = process.env.ALLOW_LOCAL_IP === "true";
      
      if (isLocal && !allowLocal) {
        return res.status(400).json({ 
          error: `Cannot connect to ${urlObj.hostname}. The app is running in the cloud and cannot reach your local network. Please use a public URL (like ngrok) or run this app locally.` 
        });
      }

      const fetchOptions: RequestInit = {
        method: req.method,
        headers: {
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(15000)
      };

      if (req.method !== "GET" && req.method !== "HEAD") {
        fetchOptions.body = JSON.stringify(req.body);
      }

      const fetchRes = await fetch(targetUrl, fetchOptions);
      
      const contentType = fetchRes.headers.get("content-type");
      let data;
      if (contentType && contentType.includes("application/json")) {
        data = await fetchRes.json();
      } else {
        data = await fetchRes.text();
      }

      res.status(fetchRes.status).json(data);
    } catch (error: any) {
      // console.warn(`Proxy error to ${targetUrl}:`, error.message || error);
      res.status(504).json({ error: "Failed to connect to device agent (Timeout or unreachable)" });
    }
  });

  // Catch-all for API routes to prevent Vite from sending HTML
  app.all("/api/*", (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.url}` });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    } else {
      console.warn("Production mode: dist/ not found. Run 'npm run build' first.");
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
