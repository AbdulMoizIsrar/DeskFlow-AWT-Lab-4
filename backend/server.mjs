import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  randomUUID,
  scryptSync,
  createHmac,
  timingSafeEqual,
} from "node:crypto";
const env = process.env,
  secret = env.JWT_SECRET || randomBytes(48),
  db = new DatabaseSync(env.DB_FILE || "desk.db");
const exec = (sql, ...args) => db.prepare(sql).run(...args);
const one = (sql, ...args) => db.prepare(sql).get(...args);
const all = (sql, ...args) => db.prepare(sql).all(...args);
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,tenant TEXT,company TEXT,name TEXT,email TEXT UNIQUE,password TEXT,role TEXT);
CREATE TABLE IF NOT EXISTS tickets(id INTEGER PRIMARY KEY,tenant TEXT,owner INTEGER,title TEXT,description TEXT,priority TEXT,status TEXT DEFAULT 'open');
CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY,ticket INTEGER,author TEXT,body TEXT);
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);`);
const hash = (pass, salt = randomUUID()) =>
  salt + ":" + scryptSync(pass, salt, 32).toString("hex");
function add(tenant, company, name, email, password, role) {
  return exec(
    "INSERT INTO users VALUES(NULL,?,?,?,?,?,?)",
    tenant,
    company,
    name,
    email,
    hash(password),
    role,
  ).lastInsertRowid;
}
const create = (tenant, owner, title, description, priority, status = "open") =>
  exec(
    "INSERT INTO tickets VALUES(NULL,?,?,?,?,?,?)",
    tenant,
    owner,
    title,
    description,
    priority,
    status,
  ).lastInsertRowid;
const states = ["open", "in_progress", "resolved", "closed"],
  priorities = ["low", "medium", "high"];
if (env.DEMO !== "false" && !one("SELECT id FROM users")) {
  for (const role of ["admin", "agent", "customer"])
    add(
      "acme",
      "Acme",
      { admin: "Sara Ali", agent: "Omar Khan", customer: "Mina Shah" }[role],
      role + "@acme.test",
      "DeskFlow123!",
      role,
    );
  [
    "Invoice missing from billing history",
    "Update workspace name",
    "Export stalls at 80%",
    "Reset my access code",
    "Add a new teammate",
    "Email notifications delayed",
    "Cannot open monthly report",
  ].forEach((t, i) =>
    create(
      "acme",
      3,
      t,
      "Please check this issue in our Acme workspace and let me know how to proceed.",
      priorities[i % 3],
      states[i % 4],
    ),
  );
}
const streams = new Map();
function notify(tenant) {
  for (const [res, t] of streams)
    if (t === tenant) res.write("data: changed\n\n");
}
const sign = (s) => createHmac("sha256", secret).update(s).digest("base64url");
const encode = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function token(sid, type, seconds) {
  const s =
    encode({ alg: "HS256", typ: "JWT" }) +
    "." +
    encode({ sid, type, exp: Math.floor(Date.now() / 1000) + seconds });
  return s + "." + sign(s);
}
function read(value = "", type) {
  const [a, b, c] = value.split(".");
  if (!c || sign(a + "." + b) !== c) return;
  const p = JSON.parse(Buffer.from(b, "base64url").toString());
  if (p.type === type && p.exp > Date.now() / 1000)
    return one(
      "SELECT users.id,tenant,company,name,email,role,sessions.id sid FROM sessions JOIN users ON uid=users.id WHERE sessions.id=? AND expires>?",
      p.sid,
      Date.now(),
    );
}
createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost"),
    q = url.searchParams,
    route = url.pathname.replace(/^\/api\/v1\//, ""),
    method = req.method,
    key = method + " " + route;
  const send = (data, code = 200) => {
    res.writeHead(code, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  const fail = (code, message) => send({ error: { code, message } }, code);
  try {
    let raw = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 20000) return fail(413, "Request too large");
    }
    let b;
    try {
      b = JSON.parse(raw || "{}");
      if (!b || typeof b !== "object") throw Error();
    } catch {
      return fail(400, "Invalid JSON");
    }
    const valid = (...keys) =>
      keys.every((k) => typeof b[k] === "string" && b[k].trim());
    const cookies = Object.fromEntries(
      (req.headers.cookie || "").split(/; */).map((c) => c.split("=")),
    );
    function issue(sid) {
      res.setHeader(
        "Set-Cookie",
        ["access", "refresh"].map((type, i) => {
          const ttl = i ? 604800 : 900;
          return (
            type +
            "=" +
            (sid ? token(sid, type, ttl) : "") +
            "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
            (sid ? ttl : 0) +
            (env.SECURE_COOKIE === "true" ? "; Secure" : "")
          );
        }),
      );
    }
    if (key === "GET plans")
      return send([
        { name: "Free", price: "$0", feature: "Personal support queue" },
        { name: "Pro", price: "$19", feature: "Shared inbox and reporting" },
        {
          name: "Enterprise",
          price: "Custom",
          feature: "Dedicated support and onboarding",
        },
      ]);
    if (key === "POST auth/register" || key === "POST auth/login") {
      if (
        !valid("email", "password") ||
        !/^\S+@\S+\.\S+$/.test(b.email) ||
        b.password.length < 8
      )
        return fail(
          400,
          "Enter a valid email and at least 8 password characters.",
        );
      const email = b.email.toLowerCase();
      let user = one("SELECT * FROM users WHERE email=?", email);
      if (route.endsWith("register")) {
        if (!valid("company", "name"))
          return fail(400, "Name and company are required.");
        if (user) return fail(409, "Email already registered.");
        user = {
          id: add(randomUUID(), b.company, b.name, email, b.password, "admin"),
        };
      } else if (
        !user ||
        !timingSafeEqual(
          Buffer.from(user.password),
          Buffer.from(hash(b.password, user.password.split(":")[0])),
        )
      )
        return fail(401, "Incorrect email or password.");
      const sid = randomUUID();
      exec(
        "INSERT INTO sessions VALUES(?,?,?)",
        sid,
        user.id,
        Date.now() + 604800000,
      );
      issue(sid);
      return send({ id: user.id }, route.endsWith("register") ? 201 : 200);
    }
    const session = read(cookies.access, "access"),
      refresh = read(cookies.refresh, "refresh");
    if (key === "POST auth/logout") {
      for (const u of [session, refresh])
        if (u) exec("DELETE FROM sessions WHERE id=?", u.sid);
      issue();
      return send({ ok: true });
    }
    if (key === "POST auth/refresh") {
      if (!refresh) return fail(401, "Session expired");
      issue(refresh.sid);
      return send({ ok: true });
    }
    if (!session) return fail(401, "Please sign in.");
    const { tenant, id, role, name, email, company } = session;
    if (key === "GET me") return send({ id, name, email, company, role });
    if (key === "GET events") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      });
      streams.set(res, tenant);
      res.write("retry: 1500\n\n");
      const timer = setInterval(() => {
        if (!read(cookies.access, "access")) res.end();
        else res.write(": ping\n\n");
      }, 15000);
      res.on("close", () => {
        clearInterval(timer);
        streams.delete(res);
      });
      return;
    }
    if (route === "users" || /^users\/\d+\/role$/.test(route)) {
      if (role !== "admin") return fail(403, "Administrator required.");
      if (key === "GET users")
        return send(
          all("SELECT id,name,email,role FROM users WHERE tenant=?", tenant),
        );
      if (method === "PATCH" && route.endsWith("/role")) {
        const target = Number(route.split("/")[1]);
        if (target === id || !["admin", "agent", "customer"].includes(b.role))
          return fail(400, "Invalid role or self-edit.");
        if (
          !exec(
            "UPDATE users SET role=? WHERE tenant=? AND id=?",
            b.role,
            tenant,
            target,
          ).changes
        )
          return fail(404, "User not found.");
        notify(tenant);
        return send({ role: b.role });
      }
    }
    let where = "tenant=?",
      args = [tenant];
    if (role === "customer") {
      where += " AND owner=?";
      args.push(id);
    }
    if (key === "GET stats")
      return send(
        Object.fromEntries(
          states.map((s) => [
            s,
            one(
              "SELECT count(*) n FROM tickets WHERE " + where + " AND status=?",
              ...args,
              s,
            ).n,
          ]),
        ),
      );
    if (key === "GET tickets") {
      for (const k of ["status", "priority"])
        if (q.get(k)) {
          where += " AND " + k + "=?";
          args.push(q.get(k));
        }
      if (q.get("search")) {
        where += " AND instr(lower(title||' '||description),lower(?))>0";
        args.push(q.get("search"));
      }
      const page = Math.max(1, parseInt(q.get("page")) || 1);
      return send({
        items: all(
          "SELECT * FROM tickets WHERE " +
            where +
            " ORDER BY id DESC LIMIT 5 OFFSET ?",
          ...args,
          (page - 1) * 5,
        ),
        total: one("SELECT count(*) n FROM tickets WHERE " + where, ...args).n,
      });
    }
    if (key === "POST tickets") {
      if (!valid("title", "description") || !priorities.includes(b.priority))
        return fail(400, "Check ticket fields.");
      const tid = create(tenant, id, b.title, b.description, b.priority);
      notify(tenant);
      return send({ id: tid }, 201);
    }
    const match = route.match(/^tickets\/(\d+)(\/comments)?$/);
    if (match) {
      const ticket = one(
        "SELECT * FROM tickets WHERE " + where + " AND id=?",
        ...args,
        match[1],
      );
      if (!ticket) return fail(404, "Ticket not found.");
      if (match[2] && method === "POST") {
        if (!valid("body")) return fail(400, "Write a comment.");
        exec(
          "INSERT INTO comments VALUES(NULL,?,?,?)",
          ticket.id,
          name,
          b.body,
        );
        notify(tenant);
        return send({ ok: true }, 201);
      }
      if (!match[2] && method === "GET")
        return send({
          ...ticket,
          comments: all(
            "SELECT * FROM comments WHERE ticket=? ORDER BY id",
            ticket.id,
          ),
        });
      if (!match[2] && method === "PATCH") {
        if (role === "customer") return fail(403, "Agent or admin required.");
        const next = states[states.indexOf(ticket.status) + 1];
        if (!next || b.status !== next)
          return fail(
            409,
            next
              ? "Invalid transition. Next status must be " +
                  next.replace("_", " ") +
                  "."
              : "Closed tickets cannot change status.",
          );
        exec(
          "UPDATE tickets SET status=? WHERE id=? AND tenant=?",
          next,
          ticket.id,
          tenant,
        );
        notify(tenant);
        return send({ ...ticket, status: next });
      }
    }
    fail(404, "Endpoint not found.");
  } catch (e) {
    console.error(e);
    if (!res.headersSent) fail(500, "Server error.");
  }
}).listen(Number(env.PORT_API || env.PORT || 4000), () =>
  console.log("DeskFlow API ready"),
);
