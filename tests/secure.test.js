const request = require("supertest");
const app = require("../src/app");
const { hasPermission } = require("../src/policies");
const { resetData } = require("../src/data");

beforeEach(() => resetData());

const auth = (t) => ["Authorization", `Bearer ${t}`];

describe("Secure app – RBAC enforcement", () => {
  test("student can read own result", async () => {
    const r = await request(app).get("/api/results/1001").set(...auth("student-token"));
    expect(r.status).toBe(200);
    expect(r.body.studentId).toBe(1001);
  });

  test("teacher can read another student's result", async () => {
    const r = await request(app).get("/api/results/1002").set(...auth("teacher-token"));
    expect(r.status).toBe(200);
    expect(r.body.studentId).toBe(1002);
  });

  test("admin can read user list", async () => {
    const r = await request(app).get("/api/admin/users").set(...auth("admin-token"));
    expect(r.status).toBe(200);
    expect(Array.isArray(r.body)).toBe(true);
  });

  test("missing token returns 401", async () => {
    const r = await request(app).get("/api/results/1001");
    expect(r.status).toBe(401);
  });

  test("invalid token returns 401", async () => {
    const r = await request(app).get("/api/results/1001").set(...auth("garbage-token"));
    expect(r.status).toBe(401);
  });

  test("student cannot read another student's result", async () => {
    const r = await request(app).get("/api/results/1002").set(...auth("student-token"));
    expect(r.status).toBe(403);
  });

  test("student cannot access admin user list", async () => {
    const r = await request(app).get("/api/admin/users").set(...auth("student-token"));
    expect(r.status).toBe(403);
  });

  test("teacher cannot access admin user list", async () => {
    const r = await request(app).get("/api/admin/users").set(...auth("teacher-token"));
    expect(r.status).toBe(403);
  });

  test("fake X-Role: admin header does not grant admin", async () => {
    const r = await request(app)
      .get("/api/admin/stats")
      .set(...auth("student-token"))
      .set("X-Role", "admin");
    expect(r.status).toBe(403);
  });

  test("student cannot escalate to admin via profile update", async () => {
    const r = await request(app)
      .put("/api/profile")
      .set(...auth("student-token"))
      .send({ role: "admin", name: "Ayesha Khan" });
    expect(r.status).toBe(200);
    expect(r.body.role).toBe("student");
  });

  test("student cannot download reports", async () => {
    const r = await request(app).get("/api/reports/summary.txt").set(...auth("student-token"));
    expect(r.status).toBe(403);
  });

  test("path traversal is blocked", async () => {
    const r = await request(app)
      .get("/api/reports/..%2F..%2Fpackage.json")
      .set(...auth("admin-token"));
    expect([400, 404]).toContain(r.status);
  });

  test("student cannot delete a user", async () => {
    const r = await request(app).delete("/api/admin/users/1002").set(...auth("student-token"));
    expect(r.status).toBe(403);
  });

  test("unknown route returns 404", async () => {
    const r = await request(app).get("/api/nonexistent");
    expect(r.status).toBe(404);
  });

  test("unknown role has no permission", () => {
    expect(hasPermission("hacker", "view_own_result")).toBe(false);
  });

  test("admin can delete a user", async () => {
    const r = await request(app).delete("/api/admin/users/1002").set(...auth("admin-token"));
    expect(r.status).toBe(200);
  });

  test("student can update own name", async () => {
    const r = await request(app)
      .put("/api/profile")
      .set(...auth("student-token"))
      .send({ name: "Ayesha K." });
    expect(r.status).toBe(200);
    expect(r.body.name).toBe("Ayesha K.");
  });

  test("teacher can download reports", async () => {
    const r = await request(app).get("/api/reports/summary.txt").set(...auth("teacher-token"));
    expect(r.status).toBe(200);
    expect(r.text).toContain("Synthetic");
  });
});