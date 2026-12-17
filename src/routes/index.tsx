import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getAuthenticatedRole, EXISTING_LOGIN_URL } from "@/lib/auth-bridge";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/")({
  // SSR-disabled so we can read the existing client-side auth without leaking.
  ssr: false,
  head: () => ({ meta: [{ title: "Software Vala — Redirecting…" }] }),
  component: RoleBridge,
});

function RoleBridge() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"detecting" | "error">("detecting");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const role = await getAuthenticatedRole();
        if (cancelled) return;
        if (role) {
          navigate({ to: "/dashboard/$role", params: { role }, replace: true });
        } else {
          window.location.replace(EXISTING_LOGIN_URL);
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (status === "detecting" || status === "error") {
    return (
      <div className="min-h-dvh grid place-items-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-4">
          <div
            aria-hidden="true"
            className="grid h-14 w-14 place-items-center rounded-full bg-gradient-brand text-lg font-black text-brand-foreground ring-2 ring-white/15 shadow-glow"
          >
            SV
          </div>
          {status === "detecting" ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking AYRA sign-in…
            </div>
          ) : (
            <div role="alert" className="text-sm text-destructive">
              AYRA sign-in could not be verified.{" "}
              <a className="underline" href={EXISTING_LOGIN_URL}>
                Open AYRA login
              </a>
              .
            </div>
          )}
        </div>
      </div>
    );
  }
}
