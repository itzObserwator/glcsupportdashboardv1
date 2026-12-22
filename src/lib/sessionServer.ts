import { io } from "next/cache";
import { cookies } from "next/headers";
import { scryptSync, timingSafeEqual, createHash } from "node:crypto";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  renameSync,
} from "node:fs";
const root = process.env.GLC_DESK_DIR || ".glc";
const file = root + "/session.json";
type Credentials = {
  agents?: {
    name: string;
    team: string;
    salt: string;
    hash: string;
    session?: string;
    expires?: number;
  }[];
  salt: string;
  hash: string;
  session?: string;
  expires?: number;
};
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export function load(): Credentials | null {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
}
export function store(data: Credentials) {
  mkdirSync(root, { recursive: true, mode: 0o700 });
  writeFileSync(file + ".tmp", JSON.stringify(data), { mode: 0o600 });
  renameSync(file + ".tmp", file);
}
export function verify(data: Credentials, secret: string) {
  return timingSafeEqual(
    Buffer.from(data.hash, "hex"),
    scryptSync(secret, data.salt, 64),
  );
}
export async function status() {
  await io();
  const jar = await cookies();
  const data = load();
  const token = jar.get("glc-session")?.value;
  const member = data?.agents?.find(
    (a) =>
      token && a.session === digest(token) && (a.expires ?? 0) > Date.now(),
  );
  const active = data
    ? !!token &&
      data.session === digest(token) &&
      (data.expires ?? 0) > Date.now()
    : token !== "ended";
  return {
    active: active || !!member,
    protected: !!data,
    agent: member?.name || (active && data ? "Support lead" : ""),
    team: member?.team || "",
    lead: !!data && active,
  };
}
