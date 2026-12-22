import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { BadgeCheck, CalendarDays, Loader2, Mail, Pencil, Phone, User, type LucideIcon } from "lucide-react";
import ProtectedRoute from "@/components/ProtectedRoute";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ProfileAddresses } from "@/components/ProfileAddresses";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { canEditPhone, formatPhone, validateProfileEdit, visibleEmail } from "@/lib/profile";

const MIN_PASSWORD_LENGTH = 8;

function DetailRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-3">
      <Icon className="w-4 h-4 mt-1 text-primary shrink-0" />
      <div className="min-w-0">
        <p className="font-body text-xs text-muted-foreground">{label}</p>
        <div className="font-body text-foreground break-words">{children}</div>
      </div>
    </div>
  );
}

function PersonalDetails() {
  const { user } = useAuth();
  const { profile, loading, updateProfile } = useProfile();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  if (loading) {
    return (
      <Card className="shadow-card border-0">
        <CardContent className="pt-6 space-y-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!profile) {
    return (
      <Card className="shadow-card border-0">
        <CardContent className="pt-6">
          <p className="font-body text-muted-foreground">
            We could not load your details. Please refresh the page and try again.
          </p>
        </CardContent>
      </Card>
    );
  }

  const email = visibleEmail(profile.email ?? user?.email);
  const phoneEditable = canEditPhone(profile.phone_verified);
  const shownPhone = formatPhone(profile.phone);

  const startEdit = () => {
    setFullName(profile.full_name ?? "");
    setPhone(profile.phone ?? "");
    setEditing(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const checked = validateProfileEdit(fullName, phoneEditable ? phone : "");
    if (!checked.ok) {
      toast.error(checked.error);
      return;
    }
    setSaving(true);
    const { error } = await updateProfile(
      phoneEditable ? { full_name: checked.fullName, phone: checked.phone } : { full_name: checked.fullName },
    );
    setSaving(false);
    if (error) {
      toast.error("Could not save your details. Please try again.");
      return;
    }
    toast.success("Profile updated");
    setEditing(false);
  };

  return (
    <Card className="shadow-card border-0">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="min-w-0">
          <CardTitle className="font-heading text-xl">Personal details</CardTitle>
          <CardDescription className="font-body">Your name and contact details.</CardDescription>
        </div>
        {!editing && (
          <Button variant="outline" size="sm" className="shrink-0 font-body" onClick={startEdit}>
            <Pencil className="w-4 h-4 mr-1" />
            Edit
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="profile-name" className="font-body">
                Full name
              </Label>
              <Input
                id="profile-name"
                className="font-body"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                autoComplete="name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-phone" className="font-body">
                Phone number
              </Label>
              <Input
                id="profile-phone"
                className="font-body"
                type="tel"
                inputMode="tel"
                placeholder="10-digit mobile number"
                value={phoneEditable ? phone : (shownPhone ?? "")}
                onChange={(event) => setPhone(event.target.value)}
                disabled={!phoneEditable}
                autoComplete="tel"
              />
              {!phoneEditable && (
                <p className="font-body text-xs text-muted-foreground">
                  This verified number is used to sign in, so it cannot be changed here.
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                className="font-body"
                onClick={() => setEditing(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" className="font-body" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save changes
              </Button>
            </div>
          </form>
        ) : (
          <div className="divide-y divide-border">
            <DetailRow icon={User} label="Full name">
              {profile.full_name || <span className="text-muted-foreground">Not added</span>}
            </DetailRow>
            <DetailRow icon={Mail} label="Email">
              {email ?? <span className="text-muted-foreground">Not added</span>}
            </DetailRow>
            <DetailRow icon={Phone} label="Phone number">
              {shownPhone ? (
                <span className="inline-flex flex-wrap items-center gap-2">
                  {shownPhone}
                  {profile.phone_verified && (
                    <span className="inline-flex items-center gap-1 text-xs text-primary">
                      <BadgeCheck className="w-4 h-4" />
                      Verified
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-muted-foreground">Not added</span>
              )}
            </DetailRow>
            <DetailRow icon={CalendarDays} label="Member since">
              {format(new Date(profile.created_at), "d MMM yyyy")}
            </DetailRow>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
  const { updatePassword } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  const close = () => {
    setOpen(false);
    setPassword("");
    setConfirm("");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) {
      toast.error(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirm) {
      toast.error("The two passwords do not match.");
      return;
    }
    setSaving(true);
    const { error } = await updatePassword(password);
    setSaving(false);
    if (error) {
      toast.error(error.message || "Could not change the password. Please try again.");
      return;
    }
    toast.success("Password changed");
    close();
  };

  return (
    <Card className="shadow-card border-0">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="min-w-0">
          <CardTitle className="font-heading text-xl">Password</CardTitle>
          <CardDescription className="font-body">Change the password you sign in with.</CardDescription>
        </div>
        {!open && (
          <Button variant="outline" size="sm" className="shrink-0 font-body" onClick={() => setOpen(true)}>
            Change password
          </Button>
        )}
      </CardHeader>
      {open && (
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="profile-new-password" className="font-body">
                New password
              </Label>
              <Input
                id="profile-new-password"
                type="password"
                className="font-body"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-confirm-password" className="font-body">
                Confirm new password
              </Label>
              <Input
                id="profile-confirm-password"
                type="password"
                className="font-body"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                autoComplete="new-password"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" className="font-body" onClick={close} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" className="font-body" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Update password
              </Button>
            </div>
          </form>
        </CardContent>
      )}
    </Card>
  );
}

function ProfilePage() {
  const { user } = useAuth();
  // Accounts created by phone have no password to change.
  const signsInWithEmail = visibleEmail(user?.email) !== null;

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Header />
      <main className="py-12">
        <div className="container mx-auto px-4 max-w-3xl space-y-6">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">My Profile</h1>
            <p className="font-body text-muted-foreground mt-1">
              See and update your details and saved addresses in one place.
            </p>
          </div>
          <PersonalDetails />
          {user && <ProfileAddresses userId={user.id} />}
          {signsInWithEmail && <PasswordCard />}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "My profile | Mangal Hands" },
      { name: "description", content: "See and update your name, contact details and saved addresses." },
      { property: "og:title", content: "My profile | Mangal Hands" },
      { property: "og:description", content: "See and update your name, contact details and saved addresses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <ProtectedRoute>
      <ProfilePage />
    </ProtectedRoute>
  ),
});
