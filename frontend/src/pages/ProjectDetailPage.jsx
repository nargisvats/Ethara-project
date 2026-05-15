import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { Badge, Button, Card, TextField } from "../components/ui.jsx";

const STATUSES = ["TODO", "IN_PROGRESS", "DONE"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];

function formatDateInput(d) {
  if (!d) return "";
  const x = new Date(d);
  const y = x.getFullYear();
  const m = String(x.getMonth() + 1).padStart(2, "0");
  const day = String(x.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function startOfToday() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [project, setProject] = useState(null);
  const [error, setError] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberBusy, setMemberBusy] = useState(false);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskPriority, setTaskPriority] = useState("MEDIUM");
  const [taskBusy, setTaskBusy] = useState(false);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [mineOnly, setMineOnly] = useState(false);
  const [sortBy, setSortBy] = useState("due");

  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [projectSaving, setProjectSaving] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get(`/api/projects/${projectId}`);
      setProject(data.project);
    } catch (err) {
      if (err.response?.status === 404) setError("Project not found or no access.");
      else setError("Could not load project");
      setProject(null);
    }
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (project) {
      setEditName(project.name);
      setEditDesc(project.description || "");
    }
  }, [project?.id, project?.name, project?.description]);

  const canManage = useMemo(() => {
    if (!project || !user) return false;
    return isAdmin || project.ownerId === user.id;
  }, [project, user, isAdmin]);

  const peopleOptions = useMemo(() => {
    if (!project) return [];
    const map = new Map();
    map.set(project.owner.id, project.owner);
    for (const m of project.members) {
      map.set(m.user.id, m.user);
    }
    return Array.from(map.values());
  }, [project]);

  const todayStart = useMemo(() => startOfToday(), []);

  const filteredTasks = useMemo(() => {
    if (!project) return [];
    const q = search.trim().toLowerCase();
    return project.tasks.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (q) {
        const inTitle = t.title.toLowerCase().includes(q);
        const inDesc = (t.description || "").toLowerCase().includes(q);
        if (!inTitle && !inDesc) return false;
      }
      if (mineOnly && t.assigneeId !== user?.id) return false;
      if (overdueOnly) {
        if (t.status === "DONE" || !t.dueDate) return false;
        if (new Date(t.dueDate) >= todayStart) return false;
      }
      return true;
    });
  }, [project, statusFilter, search, overdueOnly, mineOnly, user?.id, todayStart]);

  const orderedTasks = useMemo(() => {
    const arr = [...filteredTasks];
    const pr = { HIGH: 3, MEDIUM: 2, LOW: 1 };
    if (sortBy === "priority") {
      arr.sort((a, b) => pr[b.priority] - pr[a.priority] || a.title.localeCompare(b.title));
    } else if (sortBy === "due") {
      arr.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
    } else {
      arr.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    }
    return arr;
  }, [filteredTasks, sortBy]);

  async function addMember(e) {
    e.preventDefault();
    setMemberBusy(true);
    try {
      await api.post(`/api/projects/${projectId}/members`, { email: memberEmail });
      setMemberEmail("");
      toast.success("Teammate added");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not add member");
    } finally {
      setMemberBusy(false);
    }
  }

  async function removeMember(userId) {
    if (!confirm("Remove this member from the project?")) return;
    try {
      await api.delete(`/api/projects/${projectId}/members/${userId}`);
      toast.success("Member removed");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not remove");
    }
  }

  async function saveProject(e) {
    e.preventDefault();
    if (!canManage) return;
    setProjectSaving(true);
    try {
      const { data } = await api.patch(`/api/projects/${projectId}`, {
        name: editName.trim(),
        description: editDesc.trim() || null,
      });
      setProject((p) => (p ? { ...p, name: data.project.name, description: data.project.description } : p));
      toast.success("Project updated");
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not save project");
    } finally {
      setProjectSaving(false);
    }
  }

  async function createTask(e) {
    e.preventDefault();
    setTaskBusy(true);
    try {
      await api.post(`/api/projects/${projectId}/tasks`, {
        title: taskTitle,
        description: taskDescription || null,
        dueDate: taskDue || null,
        assigneeId: taskAssignee || null,
        priority: taskPriority,
      });
      setTaskTitle("");
      setTaskDescription("");
      setTaskDue("");
      setTaskAssignee("");
      setTaskPriority("MEDIUM");
      toast.success("Task created");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not create task");
    } finally {
      setTaskBusy(false);
    }
  }

  async function updateTask(taskId, patch) {
    try {
      const { data } = await api.patch(`/api/tasks/${taskId}`, patch);
      setProject((p) =>
        p ? { ...p, tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, ...data.task } : t)) } : p
      );
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not update task");
      await load();
    }
  }

  async function deleteProject() {
    if (!confirm("Delete this project and all tasks? This cannot be undone.")) return;
    try {
      await api.delete(`/api/projects/${projectId}`);
      toast.success("Project deleted");
      navigate("/app/projects");
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not delete");
    }
  }

  async function deleteTask(taskId) {
    if (!confirm("Delete this task?")) return;
    try {
      await api.delete(`/api/tasks/${taskId}`);
      toast.success("Task deleted");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not delete task");
    }
  }

  if (error && !project) {
    return (
      <div className="space-y-4">
        <p className="text-rose-400">{error}</p>
        <Link to="/app/projects" className="text-indigo-300 hover:text-indigo-200 text-sm">
          ← Back to projects
        </Link>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center gap-2 text-slate-400">
        <span className="h-6 w-6 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin inline-block" />
        Loading project…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/app/projects" className="text-sm text-indigo-300 hover:text-indigo-200">
            ← All projects
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold text-white mt-2">{project.name}</h1>
          {project.description && <p className="text-slate-400 mt-2 max-w-2xl">{project.description}</p>}
          <p className="text-xs text-slate-500 mt-2">
            Owner: {project.owner.name} ({project.owner.email})
          </p>
        </div>
        {canManage && (
          <Button variant="ghost" className="text-rose-300 border-rose-500/40 hover:bg-rose-950/40" onClick={deleteProject}>
            Delete project
          </Button>
        )}
      </div>

      {canManage && (
        <Card title="Project details" subtitle="Name and description are visible to everyone on the team.">
          <form onSubmit={saveProject} className="space-y-4">
            <TextField label="Project name" id="pname" value={editName} onChange={(e) => setEditName(e.target.value)} required />
            <label className="block">
              <span className="text-sm font-medium text-slate-300">Description</span>
              <textarea
                id="pdesc"
                rows={2}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
              />
            </label>
            <Button type="submit" disabled={projectSaving}>
              {projectSaving ? "Saving…" : "Save changes"}
            </Button>
          </form>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Team" subtitle="Members who can view and collaborate on tasks.">
          <ul className="space-y-2 mb-4">
            <li className="flex items-center justify-between rounded-xl bg-slate-800/40 px-3 py-2">
              <div>
                <p className="font-medium text-white">{project.owner.name}</p>
                <p className="text-xs text-slate-500">{project.owner.email}</p>
              </div>
              <Badge tone="amber">Owner</Badge>
            </li>
            {project.members
              .filter((m) => m.userId !== project.ownerId)
              .map((m) => (
                <li key={m.id} className="flex items-center justify-between rounded-xl bg-slate-800/40 px-3 py-2 gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-white truncate">{m.user.name}</p>
                    <p className="text-xs text-slate-500 truncate">{m.user.email}</p>
                  </div>
                  {canManage ? (
                    <Button variant="ghost" className="!py-1 !px-2 text-xs" onClick={() => removeMember(m.user.id)}>
                      Remove
                    </Button>
                  ) : (
                    <Badge tone="neutral">Member</Badge>
                  )}
                </li>
              ))}
          </ul>
          {canManage ? (
            <form onSubmit={addMember} className="flex flex-col sm:flex-row gap-2">
              <TextField
                label="Invite by email"
                id="invite"
                type="email"
                className="flex-1"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="colleague@company.com"
              />
              <Button type="submit" className="sm:self-end" disabled={memberBusy}>
                {memberBusy ? "Adding…" : "Add"}
              </Button>
            </form>
          ) : (
            <p className="text-sm text-slate-500">Only the project owner (or an admin) can manage the team roster.</p>
          )}
        </Card>

        <Card title="New task" subtitle="Set priority, owner, and due date so the dashboard stays accurate.">
          <form onSubmit={createTask} className="space-y-3">
            <TextField label="Title" id="ttitle" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required />
            <label className="block">
              <span className="text-sm font-medium text-slate-300">Description</span>
              <textarea
                id="tdesc"
                rows={3}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
                value={taskDescription}
                onChange={(e) => setTaskDescription(e.target.value)}
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <TextField label="Due date" id="tdue" type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
              <label className="block">
                <span className="text-sm font-medium text-slate-300">Priority</span>
                <select
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value)}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p.charAt(0) + p.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-slate-300">Assignee</span>
                <select
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {peopleOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <Button type="submit" disabled={taskBusy}>
              {taskBusy ? "Adding…" : "Add task"}
            </Button>
          </form>
        </Card>
      </div>

      <Card
        title="Tasks"
        subtitle={`${orderedTasks.length} shown · ${project.tasks.length} total in project`}
        action={
          <Button variant="ghost" className="!py-1.5 !px-3 text-xs" type="button" onClick={() => void load()}>
            Refresh
          </Button>
        }
      >
        <div className="flex flex-col lg:flex-row lg:flex-wrap gap-3 mb-4">
          <TextField
            label="Search"
            id="tsearch"
            placeholder="Title or description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="lg:flex-1 min-w-[200px]"
          />
          <label className="block">
            <span className="text-sm font-medium text-slate-300">Status</span>
            <select
              className="mt-1.5 w-full min-w-[140px] rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-300">Sort</span>
            <select
              className="mt-1.5 w-full min-w-[140px] rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="due">Due date</option>
              <option value="priority">Priority</option>
              <option value="updated">Recently updated</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-4 mb-6 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300">
            <input type="checkbox" checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)} className="rounded border-slate-600" />
            Overdue only
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300">
            <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} className="rounded border-slate-600" />
            Assigned to me
          </label>
        </div>

        {orderedTasks.length === 0 ? (
          <p className="text-slate-500 text-sm">No tasks match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-800">
                  <th className="pb-2 pr-3 font-medium">Task</th>
                  <th className="pb-2 pr-3 font-medium">Priority</th>
                  <th className="pb-2 pr-3 font-medium">Assignee</th>
                  <th className="pb-2 pr-3 font-medium">Due</th>
                  <th className="pb-2 pr-3 font-medium">Status</th>
                  <th className="pb-2 font-medium w-28" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {orderedTasks.map((t) => (
                  <tr key={t.id} className="align-top">
                    <td className="py-3 pr-3">
                      <p className="font-medium text-white">{t.title}</p>
                      {t.description && <p className="text-xs text-slate-500 mt-1 max-w-xs">{t.description}</p>}
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        className="rounded-lg border border-slate-700 bg-slate-900/80 px-2 py-1.5 text-xs"
                        value={t.priority || "MEDIUM"}
                        onChange={(e) => updateTask(t.id, { priority: e.target.value })}
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        className="w-full max-w-[160px] rounded-lg border border-slate-700 bg-slate-900/80 px-2 py-1.5 text-xs"
                        value={t.assignee?.id || ""}
                        onChange={(e) => updateTask(t.id, { assigneeId: e.target.value || null })}
                      >
                        <option value="">Unassigned</option>
                        {peopleOptions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      <input
                        type="date"
                        className="rounded-lg border border-slate-700 bg-slate-900/80 px-2 py-1.5 text-xs"
                        value={formatDateInput(t.dueDate)}
                        onChange={(e) =>
                          updateTask(t.id, { dueDate: e.target.value ? new Date(e.target.value).toISOString() : null })
                        }
                      />
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        className="rounded-lg border border-slate-700 bg-slate-900/80 px-2 py-1.5 text-xs"
                        value={t.status}
                        onChange={(e) => updateTask(t.id, { status: e.target.value })}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3">
                      <div className="flex flex-col gap-1">
                        {t.status !== "DONE" && (
                          <button
                            type="button"
                            className="text-left text-xs text-emerald-400 hover:text-emerald-300 font-medium"
                            onClick={() => updateTask(t.id, { status: "DONE" })}
                          >
                            Mark done
                          </button>
                        )}
                        {(canManage || t.createdBy?.id === user?.id) && (
                          <button
                            type="button"
                            className="text-left text-xs text-rose-400 hover:text-rose-300"
                            onClick={() => deleteTask(t.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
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
