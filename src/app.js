const express = require("express");
const path = require("path");
const fs = require("fs");
const { users, results } = require("./data");
const { authenticate, authorize, authorizeOwnerOr } = require("./auth");

const app = express();
app.use(express.json());

app.get(
  "/api/results/:studentId",
  authenticate,
  authorizeOwnerOr("view_all_results"),
  (req, res) => {
    const r = results.find((x) => x.studentId === Number(req.params.studentId));
    if (!r) return res.status(404).json({ message: "Result not found" });
    res.json(r);
  }
);

app.get("/api/admin/users", authenticate, authorize("view_admin_panel"), (_req, res) => {
  res.json(users.map((u) => ({ id: u.id, name: u.name, role: u.role })));
});

app.get("/api/admin/stats", authenticate, authorize("view_admin_panel"), (_req, res) => {
  res.json({ totalUsers: users.length });
});

app.put("/api/profile", authenticate, authorize("update_own_profile"), (req, res) => {
  if (typeof req.body.name === "string" && req.body.name.trim().length > 0) {
    req.user.name = req.body.name.trim();
  }
  res.json({ id: req.user.id, name: req.user.name, role: req.user.role });
});

app.delete("/api/admin/users/:id", authenticate, authorize("manage_users"), (req, res) => {
  const id = Number(req.params.id);
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return res.status(404).json({ message: "User not found" });
  if (users[idx].id === req.user.id) {
    return res.status(400).json({ message: "Cannot delete yourself" });
  }
  const [removed] = users.splice(idx, 1);
  res.json({ deleted: removed.id });
});

const REPORTS_DIR = path.join(__dirname, "..", "reports");
app.get("/api/reports/:file", authenticate, authorize("download_reports"), (req, res) => {
  const requested = req.params.file;
  const base = path.basename(requested);
  const resolved = path.resolve(REPORTS_DIR, base);
  if (resolved !== path.join(REPORTS_DIR, base)) {
    return res.status(400).json({ message: "Invalid path" });
  }
  if (!resolved.startsWith(REPORTS_DIR + path.sep)) {
    return res.status(400).json({ message: "Invalid path" });
  }
  if (!fs.existsSync(resolved)) {
    return res.status(404).json({ message: "File not found" });
  }
  res.sendFile(resolved);
});
app.use((_req, res) => res.status(404).json({ message: "Not found" }));
module.exports = app;