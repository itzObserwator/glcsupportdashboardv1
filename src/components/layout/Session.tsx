"use client";
import { useState, useEffect, createContext } from "react";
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
  if (action !== "add")
    localStorage.setItem("glc-session-change", String(Date.now()));
  return state;
}
export async function signOut() {
  try {
    await session("logout");
    location.replace("/");
  } catch {
    alert("Could not sign out. Check your connection and retry.");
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
            fail(String(err));
          }
        }}
      >
        <h1 className="text-xl font-semibold">GLC Support</h1>
        {state?.protected && (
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
          <input
            className="control"
            aria-label="Workspace password"
            type="password"
            name="password"
            required
            placeholder="Workspace password"
          />
        )}
        {error && <p role="alert">{error}</p>}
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
      </form>
    </main>
  );
}
