import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { Button, Card, TextField } from "../components/ui.jsx";

export function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  const load = useCallback(async (q) => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/projects", { params: q ? { q } : {} });
      setProjects(data.projects);
      setError("");
    } catch {
      setError("Could not load projects");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const delay = query.trim() ? 280 : 0;
    const t = setTimeout(() => {
      void load(query.trim());
    }, delay);
    return () => clearTimeout(t);
  }, [query, load]);

  async function createProject(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/api/projects", { name, description: description || null });
      setName("");
      setDescription("");
      await load(query.trim());
    } catch (err) {
      setError(err.response?.data?.error?.fieldErrors?.name?.[0] || "Could not create project");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white">Projects</h1>
        <p className="text-slate-400 mt-1">Organize workstreams and invite teammates.</p>
      </div>

      <Card title="New project" subtitle="You will be the owner and can add members by email.">
        <form onSubmit={createProject} className="grid md:grid-cols-2 gap-4 items-end">
          <TextField label="Name" id="pname" value={name} onChange={(e) => setName(e.target.value)} required />
          <TextField
            label="Description (optional)"
            id="pdesc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="md:col-span-2 flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={busy}>
              {busy ? "Creating…" : "Create project"}
            </Button>
            {error && <span className="text-sm text-rose-400">{error}</span>}
          </div>
        </form>
      </Card>

      <Card
        title="Your projects"
        subtitle={loading ? "Loading…" : query.trim() ? `${projects.length} match your search` : `${projects.length} total`}
        action={
          <input
            type="search"
            placeholder="Search by name…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 w-full min-w-[180px] max-w-xs"
            aria-label="Search projects"
          />
        }
      >
        {loading ? (
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <span className="h-5 w-5 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin inline-block" />
            Fetching projects…
          </div>
        ) : projects.length === 0 ? (
          <p className="text-slate-500 text-sm">
            {query.trim() ? "No projects match that search." : "No projects yet. Create one above to get started."}
          </p>
        ) : (
          <ul className="grid sm:grid-cols-2 gap-4">
            {projects.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/app/projects/${p.id}`}
                  className="block rounded-2xl border border-slate-700/60 bg-slate-900/40 p-4 hover:border-indigo-500/40 hover:bg-slate-900/70 transition group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-white group-hover:text-indigo-200">{p.name}</h3>
                      <p className="text-xs text-slate-500 mt-1">Owner: {p.owner.name}</p>
                    </div>
                    <span className="text-slate-600 group-hover:text-indigo-300 text-lg">→</span>
                  </div>
                  <div className="flex gap-3 mt-3 text-xs text-slate-400">
                    <span>{p._count.tasks} tasks</span>
                    <span>{p._count.members} members</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
