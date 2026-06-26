import express from "express";
import cors from "cors";
import { exec } from "child_process";

const app = express();
app.use(cors());
app.use(express.json());

const YTDLP = "/usr/local/bin/yt-dlp";

function runYtDlp(args) {
  return new Promise((resolve, reject) => {
    exec(`${YTDLP} ${args}`, { maxBuffer: 1024 * 1024 * 20 }, (err, stdout) => {
      if (err) return reject(err);
      try {
        resolve(JSON.parse(stdout));
      } catch {
        resolve(stdout);
      }
    });
  });
}

app.get("/api/healthz", (req, res) => {
  res.json({ ok: true });
});

app.get("/api/extract", async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ error: "Missing URL" });

  try {
    const data = await runYtDlp(`-j "${url}"`);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: "Extraction failed", details: e.message });
  }
});

app.post("/api/extract-mass", async (req, res) => {
  const urls = req.body.urls;
  if (!urls || !Array.isArray(urls)) {
    return res.status(400).json({ error: "urls must be an array" });
  }

  const results = [];

  for (const url of urls) {
    try {
      const data = await runYtDlp(`-j "${url}"`);
      results.push({ url, success: true, data });
    } catch (e) {
      results.push({ url, success: false, error: e.message });
    }
  }

  res.json(results);
});

app.get("/api/extract-channel", async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ error: "Missing channel URL" });

  try {
    const playlist = await runYtDlp(`-J --flat-playlist "${url}"`);
    res.json(playlist);
  } catch (e) {
    res.status(500).json({ error: "Channel extraction failed", details: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Backend running on port", PORT));
