import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import api from "@/api";
import { useAppSelector } from "@/store/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Lock, Mail, KeyRound, Save } from "lucide-react";
import { toast } from "sonner";

type ProfileData = {
  email: string;
  createdAt?: string;
  apiKey: string;
  smtp: { host: string; port: number; secure: boolean; user: string; hasPassword: boolean } | null;
};

const errMsg = (err: any, fallback: string) => err?.response?.data?.message || fallback;

const Profile = () => {
  const user = useAppSelector((state) => state.auth.user);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [regenPassword, setRegenPassword] = useState("");
  const [busy, setBusy] = useState("");

  const load = async () => {
    try {
      const { data } = await api.get("/auth/profile");
      setProfile(data);
      setEmail(data.email);
    } catch (err: any) {
      toast.error(errMsg(err, "Could not load your profile"));
    }
  };

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) return <Navigate to="/login" replace />;

  const saveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("email");
    try {
      const { data } = await api.patch("/auth/profile", { email });
      toast.success(data.message || "Profile updated");
      load();
    } catch (err: any) {
      toast.error(errMsg(err, "Could not update profile"));
    } finally {
      setBusy("");
    }
  };

  const changeAccountPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) return toast.error("New password must be at least 6 characters");
    if (newPassword !== confirmPassword) return toast.error("New passwords do not match");
    setBusy("account");
    try {
      const { data } = await api.post("/auth/change-password", { currentPassword, newPassword });
      if (data.apiKey) sessionStorage.setItem("apiKey", data.apiKey);
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      toast.success("RichMailer account password updated");
      load();
    } catch (err: any) {
      toast.error(errMsg(err, "Could not update password"));
    } finally {
      setBusy("");
    }
  };

  const updateSmtpPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smtpPassword) return toast.error("Enter your Google App Password");
    setBusy("smtp");
    try {
      const { data } = await api.patch("/config/password", { smtpPassword });
      setSmtpPassword("");
      toast.success(data.message || "SMTP password updated and verified");
      load();
    } catch (err: any) {
      toast.error(errMsg(err, "Mail server rejected this password"));
    } finally {
      setBusy("");
    }
  };

  const regenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("key");
    try {
      const { data } = await api.post("/auth/regenerate-api-key", { currentPassword: regenPassword });
      if (data.apiKey) sessionStorage.setItem("apiKey", data.apiKey);
      setRegenPassword("");
      toast.success(data.message || "API key regenerated");
      load();
    } catch (err: any) {
      toast.error(errMsg(err, "Could not regenerate API key"));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-slide-up space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
          <User className="w-8 h-8 text-primary" /> Profile
        </h1>
        <p className="text-muted-foreground mt-1">Update your account and email-sending settings</p>
      </div>

      {/* Account profile */}
      <div className="glass-card rounded-xl p-8">
        <h2 className="text-lg font-semibold mb-1">Account profile</h2>
        <p className="text-sm text-muted-foreground mb-5">Your RichMailer account email.</p>
        <form onSubmit={saveEmail} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="profile-email">RichMailer account email</Label>
            <Input id="profile-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
          </div>
          <Button type="submit" className="h-11 font-semibold gap-2" disabled={busy === "email"}>
            <Save className="w-4 h-4" /> {busy === "email" ? "Saving..." : "Save profile"}
          </Button>
        </form>
      </div>

      {/* SMTP / Google App Password */}
      <div className="glass-card rounded-xl p-8">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Mail className="w-5 h-5 text-primary" /> Email sending password (SMTP)
        </h2>
        <p className="text-sm text-muted-foreground mb-5">
          {profile?.smtp
            ? <>Currently sending as <span className="font-medium text-foreground">{profile.smtp.user}</span> via {profile.smtp.host}:{profile.smtp.port}.</>
            : "No SMTP configuration saved yet. Save it from the Dashboard first."}
        </p>
        <form onSubmit={updateSmtpPassword} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="smtp-password">Google App Password (for Gmail SMTP) *</Label>
            <Input
              id="smtp-password"
              type="password"
              placeholder="16-character App Password"
              value={smtpPassword}
              onChange={(e) => setSmtpPassword(e.target.value)}
              className="h-11"
            />
            <p className="text-xs text-muted-foreground">
              Create it at myaccount.google.com/apppasswords inside the sending Gmail account.
              This is <strong>not</strong> your normal Google account password and{" "}
              <strong>not</strong> your RichMailer account password. We verify it with Google
              before saving, so a wrong password will be rejected here.
            </p>
          </div>
          <Button type="submit" className="h-11 font-semibold gap-2" disabled={busy === "smtp" || !profile?.smtp}>
            <Save className="w-4 h-4" /> {busy === "smtp" ? "Verifying with Google..." : "Update Google App Password"}
          </Button>
        </form>
      </div>

      {/* RichMailer account password */}
      <div className="glass-card rounded-xl p-8">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Lock className="w-5 h-5 text-primary" /> RichMailer account password
        </h2>
        <p className="text-sm text-muted-foreground mb-5">
          The password you use to sign in to RichMailer. This is <strong>not</strong> your
          Google password.
        </p>
        <form onSubmit={changeAccountPassword} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current-password">Current RichMailer account password</Label>
            <Input id="current-password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">New RichMailer account password</Label>
            <Input id="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm new RichMailer account password</Label>
            <Input id="confirm-password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="h-11" />
          </div>
          <Button type="submit" className="h-11 font-semibold gap-2" disabled={busy === "account"}>
            <Save className="w-4 h-4" /> {busy === "account" ? "Updating..." : "Update account password"}
          </Button>
        </form>
      </div>

      {/* API key */}
      <div className="glass-card rounded-xl p-8">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-primary" /> API key
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Your personal API key. Keep it secret — anyone with it can send mail as you.
        </p>
        <div className="font-mono text-xs break-all bg-muted rounded-lg p-3 mb-5">
          {profile?.apiKey || "Loading..."}
        </div>
        <form onSubmit={regenerateKey} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="regen-password">RichMailer account password (to regenerate API key)</Label>
            <Input id="regen-password" type="password" value={regenPassword} onChange={(e) => setRegenPassword(e.target.value)} className="h-11" />
          </div>
          <Button type="submit" variant="outline" className="h-11 font-semibold" disabled={busy === "key"}>
            {busy === "key" ? "Regenerating..." : "Regenerate API key"}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
