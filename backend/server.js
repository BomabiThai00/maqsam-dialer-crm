require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();

// ---------------------------------------------------------------------------
// Config from .env
// ---------------------------------------------------------------------------
const {
  MAQSAM_BASE_URL,
  MAQSAM_ACCESS_KEY_ID,
  MAQSAM_ACCESS_SECRET,
  PORT = 4000,
} = process.env;

if (!MAQSAM_ACCESS_KEY_ID || !MAQSAM_ACCESS_SECRET) {
  console.error(
    "Missing MAQSAM_ACCESS_KEY_ID or MAQSAM_ACCESS_SECRET in .env"
  );
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(
  cors({
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    methods: ["GET", "POST"],
  })
);
app.use(express.json());

// ---------------------------------------------------------------------------
// POST /api/token
// Accepts { userEmail: "agent@example.com" }
// Returns  { token: "...", expiresIn: 60 }
// ---------------------------------------------------------------------------
app.post("/api/token", async (req, res) => {
  const { userEmail } = req.body;

  if (!userEmail) {
    return res.status(400).json({ error: "userEmail is required" });
  }

  // Build Basic-Auth header
  const credentials = Buffer.from(
    `${MAQSAM_ACCESS_KEY_ID}:${MAQSAM_ACCESS_SECRET}`
  ).toString("base64");

  const tokenUrl = `https://api.${MAQSAM_BASE_URL}/v2/token`;

  try {
    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ UserEmail: userEmail }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Maqsam API error",
        status: response.status,
        detail: data,
      });
    }

    // Maqsam returns { result: { token: "..." } }
    const token = data?.result?.token;

    if (!token) {
      return res.status(502).json({
        error: "Unexpected response shape from Maqsam",
        detail: data,
      });
    }

    // Prefer the API's own TTL when present; the Maqsam autologin window is 60s.
    const expiresIn = data?.result?.expires_in ?? 60;

    // Echo the environment the token was minted for so the frontend builds the
    // portal URL against the SAME base — preventing api/portal subdomain drift.
    return res.json({ token, expiresIn, baseUrl: MAQSAM_BASE_URL });
  } catch (err) {
    console.error("Token request failed:", err.message);
    return res.status(502).json({ error: "Could not reach Maqsam API" });
  }
});

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", base_url: MAQSAM_BASE_URL });
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`Maqsam token proxy listening on http://localhost:${PORT}`);
  console.log(`  Base URL : ${MAQSAM_BASE_URL}`);
  console.log(`  Key ID   : ${MAQSAM_ACCESS_KEY_ID.slice(0, 6)}…`);
});
