import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { Badge, Button, Card, TextField } from "../components/ui.jsx";

const STATUS_OPTIONS = ["ALL", "TODO", "IN_PROGRESS", "DONE"];
const PRIORITY_OPTIONS = ["ALL", "LOW", "MEDIUM", "HIGH"];

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusTone(status) {
  if (status === "DONE") return "emerald";
  if (status === "IN_PROGRESS") return "sky";
  return "neutral";
}

function priorityTone(priority) {
  if (priority === "HIGH") return "rose";
  if (priority === "LOW") return "zinc";
  return "amber";
}

export function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [priority, setPriority] = useState("ALL");
  const [overdueOnly, setOverdueOnly] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/api/tasks");
        if (mounted) {
          setTasks(data.tasks);
          setError("");
        }
      } catch {
        if (mounted) setError("Could not load tasks");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredTasks = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return tasks.filter((task) => {
      if (status !== "ALL" && task.status !== status) return false;
      if (priority !== "ALL" && task.priority !== priority) return false;
      if (query.trim()) {
        const text = query.trim().toLowerCase();
        if (!task.title.toLowerCase().includes(text) && !(task.description || "").toLowerCase().includes(text)) {
          return false;
        }
      }
      if (overdueOnly) {
        if (task.status === "DONE" || !task.dueDate) return false;
        if (new Date(task.dueDate) >= startOfToday) return false;
      }
      return true;
    });
  }, [tasks, status, priority, query, overdueOnly]);

  const projectOptions = useMemo(() => {
    const map = new Map();
    tasks.forEach((task) => {
      if (task.project?.id) {
        map.set(task.project.id, task.project.name);
      }
    });
    return Array.from(map.entries());
  }, [tasks]);
  const [projectFilter, setProjectFilter] = useState("ALL");

  const tasksToShow = useMemo(() => {
    return filteredTasks.filter((task) => projectFilter === "ALL" || task.project?.id === projectFilter);
  }, [filteredTasks, projectFilter]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white">Tasks</h1>
        <p className="text-slate-400 mt-1">See the tasks you can access across your projects.</p>
      </div>

      <Card
        title="Filters"
        subtitle={loading ? "Loading tasks…" : `${tasksToShow.length} tasks shown`}
        action={
          <Button variant="ghost" className="!py-1.5 !px-3 text-xs" onClick={() => void window.location.reload()}>
            Refresh
          </Button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <TextField
            label="Search"
            id="task-search"
            placeholder="Title or description…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <label className="block">
            <span className="text-sm font-medium text-slate-300">Status</span>
            <select
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option.replace("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-300">Priority</span>
            <select
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-300">Project</span>
            <select
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option value="ALL">All projects</option>
              {projectOptions.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-4 pt-4 text-sm text-slate-300">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)} className="rounded border-slate-600" />
            Overdue only
          </label>
          <span>{user?.role === "ADMIN" ? "Admin can view all tasks." : "Members see tasks in projects they own or join."}</span>
        </div>
        {error && <p className="text-sm text-rose-400 mt-3">{error}</p>}
      </Card>

      {loading ? (
        <div className="flex items-center gap-3 text-slate-400">
          <div className="h-8 w-8 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
          <span>Loading tasks…</span>
        </div>
      ) : (
        <Card title="Task list" subtitle="Manage and inspect tasks across your projects">
          {tasksToShow.length === 0 ? (
            <p className="text-slate-500 text-sm">No tasks match the current filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[720px]">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-800">
                    <th className="pb-2 pr-3 font-medium">Task</th>
                    <th className="pb-2 pr-3 font-medium">Project</th>
                    <th className="pb-2 pr-3 font-medium">Assignee</th>
                    <th className="pb-2 pr-3 font-medium">Due</th>
                    <th className="pb-2 pr-3 font-medium">Priority</th>
                    <th className="pb-2 pr-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {tasksToShow.map((task) => (
                    <tr key={task.id} className="hover:bg-slate-800/20">
                      <td className="py-3 pr-3">
                        <div className="font-medium text-white">{task.title}</div>
                        {task.description && <p className="text-xs text-slate-500 mt-1">{task.description}</p>}
                      </td>
                      <td className="py-3 pr-3 text-slate-400">{task.project?.name || "—"}</td>
                      <td className="py-3 pr-3 text-slate-400">{task.assignee?.name || "Unassigned"}</td>
                      <td className="py-3 pr-3 text-slate-400">{formatDate(task.dueDate)}</td>
                      <td className="py-3 pr-3">
                        <Badge tone={priorityTone(task.priority)}>{task.priority.toLowerCase()}</Badge>
                      </td>
                      <td className="py-3 pr-3">
                        <Badge tone={statusTone(task.status)}>{task.status.replace("_", " ")}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
