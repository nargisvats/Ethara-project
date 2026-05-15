import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { Badge, Card } from "../components/ui.jsx";

function statusTone(s) {
  if (s === "DONE") return "emerald";
  if (s === "IN_PROGRESS") return "sky";
  return "neutral";
}

function priorityTone(p) {
  if (p === "HIGH") return "rose";
  if (p === "LOW") return "zinc";
  return "amber";
}

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: d } = await api.get("/api/dashboard");
        if (!cancelled) setData(d);
      } catch {
        if (!cancelled) setError("Could not load dashboard");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return <p className="text-rose-400">{error}</p>;
  }
  if (!data) {
    return (
      <div className="flex items-center gap-3 text-slate-400">
        <div className="h-8 w-8 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
        Loading dashboard…
      </div>
    );
  }

  const { summary, overdueTasks, recentTasks } = data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 mt-1">A quick read on workload, status mix, and overdue work.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="glass rounded-2xl p-5">
          <p className="text-sm text-slate-400">Projects</p>
          <p className="text-3xl font-bold text-white mt-1">{summary.projectCount}</p>
        </div>
        <div className="glass rounded-2xl p-5">
          <p className="text-sm text-slate-400">Total tasks</p>
          <p className="text-3xl font-bold text-white mt-1">{summary.totalTasks}</p>
        </div>
        <div className="glass rounded-2xl p-5 ring-1 ring-sky-500/25">
          <p className="text-sm text-sky-200/90">My open</p>
          <p className="text-3xl font-bold text-sky-100 mt-1">{summary.myOpenAssigned ?? 0}</p>
          <p className="text-[11px] text-slate-500 mt-1">Assigned to you, not done</p>
        </div>
        <div className="glass rounded-2xl p-5 ring-1 ring-amber-500/30">
          <p className="text-sm text-amber-200/90">Overdue</p>
          <p className="text-3xl font-bold text-amber-100 mt-1">{summary.overdueCount}</p>
        </div>
        <div className="glass rounded-2xl p-5">
          <p className="text-sm text-slate-400">High priority</p>
          <p className="text-3xl font-bold text-rose-200 mt-1">{summary.byPriority?.HIGH ?? 0}</p>
        </div>
        <div className="glass rounded-2xl p-5">
          <p className="text-sm text-slate-400">Done</p>
          <p className="text-3xl font-bold text-emerald-300 mt-1">{summary.byStatus.DONE}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card title="Status & priority" subtitle="Across all projects you can access">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Status</p>
              <div className="space-y-2">
                {[
                  { label: "To do", key: "TODO", tone: "neutral" },
                  { label: "In progress", key: "IN_PROGRESS", tone: "sky" },
                  { label: "Done", key: "DONE", tone: "emerald" },
                ].map((row) => (
                  <div key={row.key} className="flex items-center justify-between gap-3">
                    <span className="text-slate-300 text-sm">{row.label}</span>
                    <Badge tone={row.tone}>{summary.byStatus[row.key]}</Badge>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Priority</p>
              <div className="space-y-2">
                {[
                  { label: "High", key: "HIGH", tone: "rose" },
                  { label: "Medium", key: "MEDIUM", tone: "amber" },
                  { label: "Low", key: "LOW", tone: "zinc" },
                ].map((row) => (
                  <div key={row.key} className="flex items-center justify-between gap-3">
                    <span className="text-slate-300 text-sm">{row.label}</span>
                    <Badge tone={row.tone}>{summary.byPriority?.[row.key] ?? 0}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <div className="lg:col-span-2">
          <Card
            title="Overdue & at risk"
            subtitle="Open tasks with a due date before today"
            action={
              summary.overdueCount > 0 ? (
                <Link to="/app/projects" className="text-sm text-indigo-300 hover:text-indigo-200 font-medium">
                  Go to projects
                </Link>
              ) : null
            }
          >
          {overdueTasks.length === 0 ? (
            <p className="text-slate-500 text-sm">Nothing overdue — nice work.</p>
          ) : (
            <ul className="space-y-3">
              {overdueTasks.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-800/40 px-3 py-2">
                  <div>
                    <Link to={`/app/projects/${t.project.id}`} className="font-medium text-white hover:text-indigo-200">
                      {t.title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t.project.name} · due {formatDate(t.dueDate)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1 justify-end">
                    <Badge tone={priorityTone(t.priority)}>{(t.priority || "MEDIUM").toLowerCase()}</Badge>
                    <Badge tone={statusTone(t.status)}>{t.status.replace("_", " ")}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
          </Card>
        </div>
      </div>

      <Card title="Recent tasks" subtitle="Latest updates in your workspace">
        {recentTasks.length === 0 ? (
          <p className="text-slate-500 text-sm">No tasks yet. Create a project and add your first task.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-800">
                  <th className="pb-2 pr-4 font-medium">Task</th>
                  <th className="pb-2 pr-4 font-medium">Project</th>
                  <th className="pb-2 pr-4 font-medium">Assignee</th>
                  <th className="pb-2 pr-4 font-medium">Due</th>
                  <th className="pb-2 pr-4 font-medium">Priority</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {recentTasks.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-800/30">
                    <td className="py-2 pr-4">
                      <Link to={`/app/projects/${t.project.id}`} className="text-white font-medium hover:text-indigo-200">
                        {t.title}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 text-slate-400">{t.project.name}</td>
                    <td className="py-2 pr-4 text-slate-400">{t.assignee?.name || "—"}</td>
                    <td className="py-2 pr-4 text-slate-400">{formatDate(t.dueDate)}</td>
                    <td className="py-2 pr-4">
                      <Badge tone={priorityTone(t.priority)}>{(t.priority || "MEDIUM").toLowerCase()}</Badge>
                    </td>
                    <td className="py-2">
                      <Badge tone={statusTone(t.status)}>{t.status.replace("_", " ")}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
