import { teams } from "@/lib/desk";
import { cookies } from "next/headers";
import { randomBytes, scryptSync } from "node:crypto";
import {
  status,
  load,
  store,
  verify,
  digest,
  adminHost,
  sessionCookie,
} from "@/lib/sessionServer";
export async function GET() {
  return Response.json(await status(), {
    headers: { "Cache-Control": "no-store" },
  });
}
export async function POST(req: Request) {
  if (
    !req.headers.get("origin") ||
    new URL(req.headers.get("origin")!).host !== req.headers.get("host") ||
    req.headers.get("content-type") !== "application/json"
  )
    return new Response(null, { status: 403 });
  const {
    action,
    password = "",
    next = "",
    name = "",
    team = "",
  } = await req.json();
  const jar = await cookies();
  const data = load();
  const token = randomBytes(32).toString("hex");
  const options = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: req.url.startsWith("https:"),
    path: "/",
  };
  const me = await status();
  const error = (error: string) => Response.json({ error }, { status: 400 });
  if (adminHost && action === "login" && name && name !== "Support lead")
    return error("Only the support lead can sign in to this dashboard.");
  const member = data?.agents?.find(
    (a) => a.name === (action === "login" ? name : me.agent),
  );
  if (action === "logout") {
    if (data && me.active) {
      if (adminHost) delete data.admin;
      else {
        const target = member || data;
        delete target.session;
        delete target.expires;
      }
      store(data);
    }
    jar.set(sessionCookie, "ended", { ...options, maxAge: 31536000 });
  } else {
    if (
      typeof password !== "string" ||
      typeof next !== "string" ||
      password.length > 256 ||
      next.length > 256
    )
      return error("Check password length.");
    if (action === "add") {
      if (
        !me.lead ||
        !data ||
        !verify(data, password) ||
        next.length < 12 ||
        typeof name !== "string" ||
        !name.trim() ||
        name.length > 60 ||
        typeof team !== "string" ||
        !teams.includes(team) ||
        name.trim() === "Support lead" ||
        teams.includes(name.trim()) ||
        data.agents?.some((a) => a.name === name.trim())
      )
        return error(
          "Check the lead password, unique agent name, team and new password.",
        );
      const salt = randomBytes(16).toString("hex");
      store({
        ...data,
        agents: [
          ...(data.agents || []),
          {
            name: name.trim(),
            team,
            salt,
            hash: scryptSync(next, salt, 64).toString("hex"),
          },
        ],
      });
      return Response.json({ ok: true });
    }
    if (action === "deactivate" || action === "reactivate") {
      if (
        !me.lead ||
        !data ||
        !verify(data, password) ||
        typeof name !== "string" ||
        !name.trim() ||
        name.trim() === "Support lead"
      )
        return error("Check the lead password and executive name.");
      const target = data.agents?.find((a) => a.name === name.trim());
      if (!target) return error("Support executive not found.");
      if (action === "deactivate") {
        target.disabled = true;
        delete target.session;
        delete target.expires;
      } else {
        delete target.disabled;
      }
      store(data);
      return Response.json({ ok: true });
    }
    if (action !== "login" && action !== "change")
      return error("Unknown action.");
    if (action === "login" && member?.disabled)
      return error("This support executive account is deactivated.");
    if (
      data &&
      (!verify(member || data, password) ||
        (action === "login" && name && name !== "Support lead" && !member))
    )
      return error("Incorrect agent or password.");
    let credentials = data;
    if (action === "change") {
      if (
        !data &&
        !["localhost", "127.0.0.1", "[::1]"].includes(
          new URL(req.headers.get("origin")!).hostname,
        )
      )
        return error("Set up the lead on localhost.");
      if (!me.active || next.length < 12)
        return error("Sign in and choose at least 12 characters.");
      const salt = randomBytes(16).toString("hex"),
        changes = { salt, hash: scryptSync(next, salt, 64).toString("hex") };
      if (member) Object.assign(member, changes);
      else {
        // A lead password rotation invalidates both dashboard sessions.
        credentials = { agents: data?.agents, ...changes };
      }
    }
    if (credentials) {
      const auth = { session: digest(token), expires: Date.now() + 28800000 };
      if (adminHost) credentials.admin = auth;
      else Object.assign(member || credentials, auth);
      store(credentials);
    }
    jar.set(sessionCookie, token, { ...options, maxAge: 28800 });
  }
  return Response.json(await status());
}
