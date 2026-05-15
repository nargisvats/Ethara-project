import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { api } from "../api/client.js";
import { Button, Card, TextField } from "../components/ui.jsx";

export function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name || "");
  const [nameBusy, setNameBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    if (user?.name != null) setName(user.name);
  }, [user?.name]);

  async function saveName(e) {
    e.preventDefault();
    setNameBusy(true);
    try {
      await updateProfile({ name });
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err.response?.data?.error?.fieldErrors?.name?.[0] || "Could not update profile");
    } finally {
      setNameBusy(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    setPwBusy(true);
    try {
      await api.patch("/api/auth/password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password changed");
    } catch (err) {
      toast.error(
        typeof err.response?.data?.error === "string"
          ? err.response.data.error
          : "Could not change password"
      );
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <div className="space-y-8 max-w-xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 mt-1">Update how you appear to teammates and keep your account secure.</p>
      </div>

      <Card title="Profile" subtitle="Your name is shown on tasks and in the team list.">
        <form onSubmit={saveName} className="space-y-4">
          <TextField label="Display name" id="dispname" value={name} onChange={(e) => setName(e.target.value)} required />
          <TextField label="Email" id="em" type="email" value={user?.email || ""} disabled className="opacity-60" />
          <Button type="submit" disabled={nameBusy}>
            {nameBusy ? "Saving…" : "Save profile"}
          </Button>
        </form>
      </Card>

      <Card title="Password" subtitle="Use at least 8 characters for your new password.">
        <form onSubmit={changePassword} className="space-y-4">
          <TextField
            label="Current password"
            id="curpw"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <TextField
            label="New password"
            id="newpw"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={8}
            required
          />
          <Button type="submit" disabled={pwBusy}>
            {pwBusy ? "Updating…" : "Change password"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
