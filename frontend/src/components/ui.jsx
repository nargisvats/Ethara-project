function fieldError(msg) {
  if (!msg) return null;
  return <p className="text-xs text-rose-600 mt-1">{msg}</p>;
}

export function TextField({ label, id, error, className = "", ...props }) {
  return (
    <label className={`block ${className}`} htmlFor={id}>
      <span className="text-sm font-medium text-black">{label}</span>
      <input
        id={id}
        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-black placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/60 focus:border-brand-500/50 transition"
        {...props}
      />
      {fieldError(error)}
    </label>
  );
}

export function Button({ children, variant = "primary", className = "", ...props }) {
  const styles =
    variant === "primary"
      ? "bg-gradient-to-r from-brand-500 to-accent hover:from-brand-600 hover:to-accent text-white shadow-lg shadow-brand-500/30"
      : variant === "ghost"
        ? "bg-transparent border border-slate-300 text-black hover:bg-slate-100"
        : "bg-slate-200 text-black border border-slate-300 hover:bg-slate-300";
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:pointer-events-none ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ title, subtitle, action, children }) {
  return (
    <section className="glass rounded-2xl p-5 md:p-6">
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            {title && <h2 className="text-lg font-semibold text-black">{title}</h2>}
            {subtitle && <p className="text-sm text-black mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Badge({ children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-slate-200 text-black",
    indigo: "bg-brand-100 text-black",
    sky: "bg-accent/20 text-black",
    amber: "bg-amber-100 text-black",
    rose: "bg-rose-100 text-black",
    emerald: "bg-emerald-100 text-black",
    violet: "bg-violet-100 text-black",
    zinc: "bg-zinc-200 text-black",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}
