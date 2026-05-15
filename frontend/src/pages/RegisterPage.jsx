import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Button, TextField } from "../components/ui.jsx";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register({ name, email, password });
      navigate("/app/dashboard");
    } catch (err) {
      const d = err.response?.data?.error;
      setError(typeof d === "string" ? d : d?.formErrors?.join?.(", ") || "Could not register");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md glass rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-black">Create your account</h1>
        <p className="text-black text-sm mt-1">New accounts are members by default; admins are seeded for demos.</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <TextField label="Full name" id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
          <TextField label="Email" id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <TextField
            label="Password (min 8 characters)"
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Creating account…" : "Create account"}
          </Button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{" "}
          <Link className="text-indigo-400 hover:text-indigo-300 font-medium" to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
