const request = require("supertest");
const app = require("../src/vulnerable-app");
const { resetData } = require("../src/data");

beforeEach(() => resetData());

const auth = (t) => ["Authorization", `Bearer ${t}`];

describe("Vulnerable app – exploits succeed", () => {
  test("V2 IDOR: student reads another student's result", async () => {
    const r = await request(app).get("/api/results/1002").set(...auth("student-token"));
    expect(r.status).toBe(200);
    expect(r.body.studentId).toBe(1002);
  });

  test("V3: student calls admin user list", async () => {
    const r = await request(app).get("/api/admin/users").set(...auth("student-token"));
    expect(r.status).toBe(200);
    expect(Array.isArray(r.body)).toBe(true);
  });

  test("V4: client-supplied X-Role header grants admin", async () => {
    const r = await request(app).get("/api/admin/stats").set("X-Role", "admin");
    expect(r.status).toBe(200);
    expect(r.body.totalUsers).toBe(4);
  });

  test("V5: student escalates to admin via mass assignment", async () => {
    const r = await request(app)
      .put("/api/profile")
      .set(...auth("student-token"))
      .send({ role: "admin" });
    expect(r.status).toBe(200);
    expect(r.body.role).toBe("admin");
  });
});