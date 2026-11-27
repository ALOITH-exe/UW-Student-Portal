const express = require("express");
const path = require("path");
const fs = require("fs");
const { users, results, tokens } = require("./data");

const app = express();
app.use(express.json());

// Attaches req.user if a token is present, but never blocks.
app.use((req, _res, next) => {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    const userId = tokens[header.slice(7)];
    req.user = users.find((u) => u.id === userId);
  }
  next();
});

// V1 – Missing authentication: anyone can fetch any result
app.get("/api/public-results/:id", (req, res) => {
  const r = results.find((x) => x.studentId === Number(req.params.id));
  if (!r) return res.status(404).json({ message: "Not found" });
  res.json(r);
});

// V2 – IDOR: requires login but no ownership check
app.get("/api/results/:id", (req, res) => {
  if (!req.user) return res.status(401).json({ message: "Login required" });
  const r = results.find((x) => x.studentId === Number(req.params.id));
  if (!r) return res.status(404).json({ message: "Not found" });
  res.json(r);
});

// V3 – Missing function-level check: any logged-in user sees all users
app.get("/api/admin/users", (req, res) => {
  if (!req.user) return res.status(401).json({ message: "Login required" });
  res.json(users);
});

// V4 – Trusts client-supplied role header
app.get("/api/admin/stats", (req, res) => {
  if (req.headers["x-role"] === "admin") {
    return res.json({ totalUsers: users.length });
  }
  res.status(403).json({ message: "Access denied" });
});

// V5 – Mass assignment: copies every field from body into the user
app.put("/api/profile", (req, res) => {
  if (!req.user) return res.status(401).json({ message: "Login required" });
  Object.assign(req.user, req.body);   // <-- copies role, id, anything
  res.json(req.user);
});

// V6 – Path traversal: joins attacker-controlled path with no boundary check
const REPORTS_DIR = path.join(__dirname, "..", "reports");
app.get("/api/reports/:file", (req, res) => {
  if (!req.user) return res.status(401).json({ message: "Login required" });
  const filePath = path.join(REPORTS_DIR, req.params.file);
  if (!fs.existsSync(filePath)) return res.status(404).json({ message: "Not found" });
  res.sendFile(filePath);
});

// V7 – No authorization on destructive action
app.delete("/api/admin/users/:id", (req, res) => {
  if (!req.user) return res.status(401).json({ message: "Login required" });
  const idx = users.findIndex((u) => u.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ message: "Not found" });
  const [removed] = users.splice(idx, 1);
  res.json({ deleted: removed.id });
});

app.use((_req, res) => res.status(404).json({ message: "Not found" }));

module.exports = app;