"use client";
import Image from "next/image";
import { useState, useEffect, createContext } from "react";
import { Eye, EyeOff } from "lucide-react";
import { errorMessage } from "@/lib/desk";
import { showToast } from "@/components/ui/Toast";
export const Protected = createContext(false);
export async function session(
  action: string,
  password = "",
  next = "",
  name = "",
  team = "",
) {
  const r = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, password, next, name, team }),
  });
  const state = await r.json();
  if (!r.ok) throw Error(state.error || "Session unavailable");
  if (!["add", "deactivate", "reactivate"].includes(action))
    localStorage.setItem("glc-session-change", String(Date.now()));
  return state;
}
export async function signOut() {
  try {
    await session("logout");
    location.replace("/");
  } catch {
    showToast("Could not sign out. Check your connection and retry.");
  }
}
export function Session({
  children,
  initial,
}: {
  children: React.ReactNode;
  initial: { active: boolean; protected: boolean };
}) {
  const [state, set] = useState<
    { active: boolean; protected: boolean } | undefined
  >(initial);
  const [error, fail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  useEffect(() => {
    async function check() {
      try {
        const r = await fetch("/api/session", { cache: "no-store" });
        if (!r.ok) throw Error();
        set(await r.json());
        fail("");
      } catch {
        set(undefined);
        fail("Session unavailable. Retry to continue.");
      }
    }
    function refresh(e: StorageEvent) {
      if (e.key === "glc-session-change") location.reload();
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) location.reload();
    }
    void check();
    const timer = setInterval(check, 60000);
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", restore);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("focus", check);
    };
  }, []);
  if (state?.active)
    return (
      <Protected.Provider value={state.protected}>
        {children}
      </Protected.Provider>
    );
  return (
    <main className="grid min-h-screen place-items-center p-5">
      <form
        className="panel stack w-full max-w-sm"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!state) return location.reload();
          try {
            await session(
              "login",
              String(new FormData(e.currentTarget).get("password") || ""),
              "",
              String(new FormData(e.currentTarget).get("name") || "").trim(),
            );
            location.reload();
          } catch (err) {
            fail(errorMessage(err, "Unable to sign in. Check your credentials."));
          }
        }}
      >
        <Image
          src="/images/glc-logo.png"
          alt="Green Land Capital"
          width={121}
          height={58}
          priority
          className="h-auto w-[121px] object-contain"
        />
        <h1 className="text-xl font-semibold">
          {process.env.NEXT_PUBLIC_GLC_ADMIN === "1"
            ? "Support admin · Lead sign-in"
            : "GLC Support"}
        </h1>
        {state?.protected && process.env.NEXT_PUBLIC_GLC_ADMIN !== "1" && (
          <label>
            Agent name
            <input
              className="control"
              name="name"
              autoComplete="username"
              placeholder="Leave blank for Support lead"
            />
          </label>
        )}
        {state?.protected && (
          <div className="relative">
            <input
              className="control control-password"
              aria-label="Workspace password"
              type={showPassword ? "text" : "password"}
              name="password"
              required
              placeholder="Workspace password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-[#a53229]">
            {error}
          </p>
        )}
        {state || error ? (
          <button className="primary">
            {!state
              ? "Retry"
              : state.protected
                ? "Sign in"
                : "Open demo workspace"}
          </button>
        ) : (
          <p>Opening workspace…</p>
        )}
        <small className="text-xs leading-relaxed text-[#5c7488]">
          {state?.protected
            ? "Contact your Support lead if you need a password reset or agent account."
            : "Set a Support lead password in Account / Team & access on localhost to protect both dashboards."}
        </small>
      </form>
    </main>
  );
}
