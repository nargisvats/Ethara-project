import { Link } from "react-router-dom";
import { Button } from "../components/ui.jsx";

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-6 py-5 flex items-center justify-between max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <span className="h-9 w-9 rounded-lg bg-gradient-to-br from-brand-500 to-accent flex items-center justify-center font-bold text-white text-sm">
            E
          </span>
          <span className="font-semibold text-lg">Ethara</span>
        </div>
        <div className="flex gap-2">
          <Link to="/login">
            <Button variant="ghost" className="!py-2">
              Log in
            </Button>
          </Link>
          <Link to="/register">
            <Button className="!py-2">Get started</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 pb-20 pt-8 text-center">
        <p className="text-sm font-medium text-black tracking-wide uppercase mb-4">Team Task Manager</p>
        <h1 className="text-4xl md:text-5xl font-bold text-black max-w-2xl leading-tight">
          Projects, people, and progress — in one calm workspace.
        </h1>
        <p className="mt-5 text-lg text-black max-w-xl">
          Create projects, invite your team, assign tasks with clear owners and due dates, and stay ahead of overdue work
          with a dashboard built for focus.
        </p>
        <div className="mt-10 flex flex-wrap gap-3 justify-center">
          <Link to="/register">
            <Button>Create free account</Button>
          </Link>
          <Link to="/login">
            <Button variant="secondary">I already have an account</Button>
          </Link>
        </div>

        <div className="mt-20 grid md:grid-cols-3 gap-4 max-w-4xl w-full text-left">
          {[
            { t: "Role-based access", d: "Admins see the full picture; members collaborate inside their projects." },
            { t: "Assignments & status", d: "Every task has an owner, a status, and optional due dates for accountability." },
            { t: "Overdue at a glance", d: "The dashboard highlights what needs attention before it slips." },
          ].map((x) => (
            <div key={x.t} className="glass rounded-2xl p-5">
              <h3 className="font-semibold text-white">{x.t}</h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">{x.d}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
