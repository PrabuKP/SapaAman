import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json());

// Local file store paths for emulation
const LOCATIONS_FILE = path.join(process.cwd(), "local_locations.json");
const CONTACTS_FILE = path.join(process.cwd(), "local_contacts.json");

// Helper to read JSON safely
function readJson(filePath: string, defaultVal: any) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf-8"));
    }
  } catch (e) {
    console.error(`Error reading ${filePath}:`, e);
  }
  return defaultVal;
}

// Helper to write JSON safely
function writeJson(filePath: string, data: any) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.error(`Error writing ${filePath}:`, e);
  }
}

// Emulate Netlify Functions API endpoints locally
app.post("/api/simpan-lokasi", (req, res) => {
  const { lat, lng, ownerId } = req.body;
  if (lat === undefined || lng === undefined || !ownerId) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const shareId = Math.random().toString(36).substring(2, 12);
  const timestamp = Date.now();

  const locations = readJson(LOCATIONS_FILE, {});
  locations[shareId] = { lat, lng, timestamp, ownerId, active: true };
  writeJson(LOCATIONS_FILE, locations);

  res.json({ shareId });
});

app.post("/api/update-lokasi", (req, res) => {
  const { shareId, lat, lng, active } = req.body;
  if (!shareId) {
    return res.status(400).json({ error: "Missing shareId" });
  }

  const locations = readJson(LOCATIONS_FILE, {});
  const existing = locations[shareId];
  if (!existing) {
    return res.status(404).json({ error: "Location session not found" });
  }

  locations[shareId] = {
    ...existing,
    lat: lat !== undefined ? lat : existing.lat,
    lng: lng !== undefined ? lng : existing.lng,
    active: active !== undefined ? active : existing.active,
    timestamp: Date.now()
  };
  writeJson(LOCATIONS_FILE, locations);

  res.json({ success: true, active: locations[shareId].active });
});

app.get("/api/baca-lokasi", (req, res) => {
  const shareId = (req.query.id || req.query.shareId) as string;
  if (!shareId) {
    return res.status(400).json({ error: "Missing shareId parameter" });
  }

  const locations = readJson(LOCATIONS_FILE, {});
  const existing = locations[shareId];
  if (!existing) {
    return res.status(404).json({ error: "Lokasi tidak ditemukan atau sesi telah berakhir" });
  }

  res.json(existing);
});

// For POST support in baca-lokasi
app.post("/api/baca-lokasi", (req, res) => {
  const shareId = req.body.shareId;
  if (!shareId) {
    return res.status(400).json({ error: "Missing shareId parameter" });
  }

  const locations = readJson(LOCATIONS_FILE, {});
  const existing = locations[shareId];
  if (!existing) {
    return res.status(404).json({ error: "Lokasi tidak ditemukan atau sesi telah berakhir" });
  }

  res.json(existing);
});

app.get("/api/kelola-kontak", (req, res) => {
  const ownerId = req.query.ownerId as string;
  if (!ownerId) {
    return res.status(400).json({ error: "Missing ownerId" });
  }

  const contactsDb = readJson(CONTACTS_FILE, {});
  const contacts = contactsDb[ownerId] || [];
  res.json({ contacts });
});

app.post("/api/kelola-kontak", (req, res) => {
  const ownerId = req.query.ownerId as string;
  const { contacts } = req.body;

  if (!ownerId) {
    return res.status(400).json({ error: "Missing ownerId" });
  }
  if (!Array.isArray(contacts)) {
    return res.status(400).json({ error: "Contacts must be an array" });
  }

  const contactsDb = readJson(CONTACTS_FILE, {});
  contactsDb[ownerId] = contacts;
  writeJson(CONTACTS_FILE, contactsDb);

  res.json({ success: true, contacts });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
