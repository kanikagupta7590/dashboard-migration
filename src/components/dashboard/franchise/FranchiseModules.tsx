import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  AlertCircle,
  Building2,
  ClipboardList,
  FolderOpen,
  Loader2,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  createTenantClient,
  createTenantProject,
  createTenantTask,
  fetchTenantDashboard,
  type TenantDashboardData,
} from "@/lib/tenant-api";

const DISABLED_MODULES: Record<string, string> = {
  "ai-chat": "AYRA has no tenant-scoped chat endpoint available for this dashboard.",
  ai: "AYRA has no tenant-scoped AI suite endpoint available for this dashboard.",
  leads: "AYRA has no tenant-scoped leads endpoint available yet.",
  revenue: "AYRA has no tenant-scoped revenue endpoint available yet.",
  employees: "AYRA has no tenant-scoped employee endpoint available yet.",
  performance: "AYRA has no tenant-scoped performance endpoint available yet.",
  growth: "AYRA has no tenant-scoped growth endpoint available yet.",
  reports: "AYRA has no tenant-scoped reports endpoint available yet.",
  explore: "Explore is not connected to an AYRA tenant API yet.",
  marketplace: "Marketplace is not connected to an AYRA tenant API yet.",
  library: "Library is not connected to an AYRA tenant API yet.",
  achievements: "Achievements are not connected to an AYRA tenant API yet.",
  ams: "AMS is not connected to an AYRA tenant API yet.",
  "ams-center": "AMS Center is not connected to an AYRA tenant API yet.",
  pricing: "Pricing is not connected to an AYRA tenant API yet.",
};

const inputClass =
  "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/50";

export function FranchiseModulePage({
  moduleKey,
  onBack,
}: {
  moduleKey: string;
  onBack: () => void;
}) {
  const [data, setData] = useState<TenantDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [client, setClient] = useState({ name: "", owner_email: "", password: "" });
  const [projectName, setProjectName] = useState("");
  const [task, setTask] = useState({ project_id: "", title: "", description: "" });
  const isClientModule = moduleKey === "branches" || moduleKey === "clients";
  const title = isClientModule
    ? "Child clients"
    : moduleKey === "projects"
      ? "Projects"
      : moduleKey === "tasks"
        ? "Tasks"
        : moduleKey.replaceAll("-", " ");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    fetchTenantDashboard()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((cause: unknown) => {
        if (active)
          setLoadError(cause instanceof Error ? cause.message : "Tenant data could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function submitClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setRequestError(null);
    setNotice(null);
    try {
      await createTenantClient(client);
      setClient({ name: "", owner_email: "", password: "" });
      setNotice("Client account created in AYRA.");
      setReloadKey((key) => key + 1);
    } catch (cause) {
      setRequestError(cause instanceof Error ? cause.message : "Client could not be created.");
    } finally {
      setBusy(false);
    }
  }

  async function submitProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setRequestError(null);
    setNotice(null);
    try {
      await createTenantProject({ name: projectName });
      setProjectName("");
      setNotice("Project created in AYRA.");
      setReloadKey((key) => key + 1);
    } catch (cause) {
      setRequestError(cause instanceof Error ? cause.message : "Project could not be created.");
    } finally {
      setBusy(false);
    }
  }

  async function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setRequestError(null);
    setNotice(null);
    try {
      await createTenantTask(task);
      setTask({ project_id: "", title: "", description: "" });
      setNotice("Task queued in AYRA.");
      setReloadKey((key) => key + 1);
    } catch (cause) {
      setRequestError(cause instanceof Error ? cause.message : "Task could not be queued.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm hover:bg-surface-2"
        >
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </button>
        <div className="min-w-0">
          <h1 className="text-xl font-bold capitalize">{title}</h1>
          <p className="text-xs text-muted-foreground">Tenant-scoped records from AYRA.</p>
        </div>
        <button
          onClick={() => setReloadKey((key) => key + 1)}
          className="ml-auto inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs hover:bg-surface-2"
          aria-label="Refresh tenant data"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {requestError && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {requestError}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success"
        >
          {notice}
        </p>
      )}
      {loadError && (
        <div role="alert" className="rounded-2xl border border-destructive/40 bg-card p-5 text-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
            <div className="flex-1">
              <strong>Tenant data unavailable</strong>
              <p className="mt-1 text-muted-foreground">{loadError}</p>
            </div>
          </div>
        </div>
      )}
      {loading && (
        <div
          role="status"
          className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground"
        >
          <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
          Loading AYRA records…
        </div>
      )}
      {!loading &&
        !loadError &&
        data &&
        (isClientModule ? (
          <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-brand" />
              <h2 className="font-semibold">Child clients ({data.children.length})</h2>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Branches are represented by child client tenants in AYRA. Revenue, city, and manager
              details are not part of this API.
            </p>
            {data.children.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                No child clients yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Client</th>
                      <th className="py-2 pr-3">Owner email</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.children.map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-3 pr-3 font-medium">{entry.name}</td>
                        <td className="py-3 pr-3">{entry.owner_email}</td>
                        <td className="py-3 pr-3 capitalize">{entry.status}</td>
                        <td className="py-3">{new Date(entry.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <form
              onSubmit={submitClient}
              className="mt-5 grid gap-3 border-t border-border pt-5 md:grid-cols-2"
            >
              <h3 className="md:col-span-2 text-sm font-semibold">Create child client</h3>
              <label className="text-xs text-muted-foreground">
                Client name
                <input
                  required
                  maxLength={120}
                  className={inputClass}
                  value={client.name}
                  onChange={(event) => setClient({ ...client, name: event.target.value })}
                />
              </label>
              <label className="text-xs text-muted-foreground">
                Owner email
                <input
                  required
                  type="email"
                  autoComplete="email"
                  className={inputClass}
                  value={client.owner_email}
                  onChange={(event) => setClient({ ...client, owner_email: event.target.value })}
                />
              </label>
              <label className="text-xs text-muted-foreground md:col-span-2">
                Temporary password (minimum 12 characters)
                <input
                  required
                  minLength={12}
                  type="password"
                  autoComplete="new-password"
                  className={inputClass}
                  value={client.password}
                  onChange={(event) => setClient({ ...client, password: event.target.value })}
                />
              </label>
              <button
                disabled={busy}
                className="inline-flex w-fit items-center gap-2 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-50 md:col-span-2"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{" "}
                Create client
              </button>
            </form>
          </section>
        ) : moduleKey === "projects" ? (
          <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-brand" />
              <h2 className="font-semibold">Projects ({data.projects.length})</h2>
            </div>
            {data.projects.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                No projects yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {data.projects.map((project) => (
                  <li
                    key={project.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <span className="font-medium">{project.name}</span>
                    <span className="text-xs capitalize text-muted-foreground">
                      {project.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <form
              onSubmit={submitProject}
              className="mt-5 flex flex-wrap items-end gap-3 border-t border-border pt-5"
            >
              <label className="min-w-[220px] flex-1 text-xs text-muted-foreground">
                Project name
                <input
                  required
                  maxLength={120}
                  className={inputClass}
                  value={projectName}
                  onChange={(event) => setProjectName(event.target.value)}
                />
              </label>
              <button
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{" "}
                Create project
              </button>
            </form>
          </section>
        ) : moduleKey === "tasks" ? (
          <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-brand" />
              <h2 className="font-semibold">Tasks ({data.tasks.length})</h2>
            </div>
            {data.tasks.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                No tasks queued yet.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[500px] text-left text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Task</th>
                      <th className="py-2 pr-3">Project</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.tasks.map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-3 pr-3 font-medium">{entry.title}</td>
                        <td className="py-3 pr-3">{entry.project_name}</td>
                        <td className="py-3 pr-3 capitalize">{entry.status}</td>
                        <td className="py-3">{new Date(entry.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <form onSubmit={submitTask} className="mt-5 grid gap-3 border-t border-border pt-5">
              <h3 className="text-sm font-semibold">Queue AYRA task</h3>
              <label className="text-xs text-muted-foreground">
                Project
                <select
                  required
                  className={inputClass}
                  value={task.project_id}
                  onChange={(event) => setTask({ ...task, project_id: event.target.value })}
                >
                  <option value="">Select a project</option>
                  {data.projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-muted-foreground">
                Task title
                <input
                  required
                  maxLength={500}
                  className={inputClass}
                  value={task.title}
                  onChange={(event) => setTask({ ...task, title: event.target.value })}
                />
              </label>
              <label className="text-xs text-muted-foreground">
                Description
                <textarea
                  maxLength={4000}
                  className={inputClass}
                  rows={3}
                  value={task.description}
                  onChange={(event) => setTask({ ...task, description: event.target.value })}
                />
              </label>
              <button
                disabled={busy || data.projects.length === 0}
                className="inline-flex w-fit items-center gap-2 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{" "}
                Queue task
              </button>
              {data.projects.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Create a project before queueing a task.
                </p>
              )}
            </form>
          </section>
        ) : (
          <section className="rounded-2xl border border-warning/30 bg-warning/5 p-5">
            <h2 className="font-semibold capitalize">{title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {DISABLED_MODULES[moduleKey] ?? "This module has no AYRA tenant endpoint yet."} Demo
              data and write controls are disabled.
            </p>
          </section>
        ))}
    </div>
  );
}
