import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  ClipboardList,
  FolderOpen,
  RefreshCw,
} from "lucide-react";
import { fetchTenantDashboard, type TenantDashboardData } from "@/lib/tenant-api";

export function FranchiseHome({
  roleName,
  onOpen,
}: {
  roleName: string;
  onOpen: (moduleKey: string) => void;
}) {
  const [data, setData] = useState<TenantDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchTenantDashboard()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((cause: unknown) => {
        if (active)
          setError(cause instanceof Error ? cause.message : "Tenant data could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  if (loading) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground"
      >
        Loading your AYRA tenant data…
      </div>
    );
  }

  if (error || !data) {
    return (
      <section role="alert" className="rounded-2xl border border-destructive/40 bg-card p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 text-destructive" />
          <div className="min-w-0 flex-1">
            <h1 className="font-semibold">Tenant data unavailable</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {error ?? "AYRA did not return tenant data."}
            </p>
            <button
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-2"
            >
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  const metrics = [
    { label: "Child clients", value: data.children.length, icon: Building2, module: "branches" },
    { label: "Projects", value: data.projects.length, icon: FolderOpen, module: "projects" },
    { label: "Tasks", value: data.tasks.length, icon: ClipboardList, module: "tasks" },
    {
      label: "Open tasks",
      value: data.tasks.filter((task) => task.status === "queued" || task.status === "running")
        .length,
      icon: RefreshCw,
      module: "tasks",
    },
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-border bg-card p-5 md:p-7 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
              AYRA tenant workspace
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
              {data.tenant.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {roleName} · {data.tenant.status}
            </p>
          </div>
          <span className="rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-medium text-success">
            Connected to AYRA
          </span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {metrics.map(({ label, value, icon: Icon, module }) => (
            <button
              key={label}
              onClick={() => onOpen(module)}
              className="group rounded-xl border border-border bg-background p-4 text-left transition hover:border-brand/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">{label}</span>
                <Icon className="h-4 w-4 text-brand" />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums">{value}</div>
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Projects</h2>
              <p className="text-xs text-muted-foreground">Live records from your AYRA tenant.</p>
            </div>
            <button
              onClick={() => onOpen("projects")}
              className="inline-flex items-center gap-1 text-xs text-brand hover:underline"
            >
              Open <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          {data.projects.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              No projects yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {data.projects.slice(0, 5).map((project) => (
                <li key={project.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="truncate text-sm font-medium">{project.name}</span>
                  <span className="shrink-0 text-xs capitalize text-muted-foreground">
                    {project.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Recent tasks</h2>
              <p className="text-xs text-muted-foreground">Live queue status from AYRA.</p>
            </div>
            <button
              onClick={() => onOpen("tasks")}
              className="inline-flex items-center gap-1 text-xs text-brand hover:underline"
            >
              Open <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          {data.tasks.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              No tasks queued yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {data.tasks.slice(0, 5).map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-medium">{task.title}</span>
                    <span className="text-xs text-muted-foreground">{task.project_name}</span>
                  </div>
                  <span className="shrink-0 rounded-full bg-surface-2 px-2 py-1 text-[10px] capitalize">
                    {task.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
        <h2 className="font-semibold">Not connected yet</h2>
        <p className="mt-1 text-muted-foreground">
          Leads, revenue, employee records, marketplace data, and AI chat are not exposed by the
          current AYRA tenant API. No sample numbers are shown.
        </p>
      </section>
    </div>
  );
}
