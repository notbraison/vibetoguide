import { useEffect, useState } from "react";
import { LogOut, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Branding";
import { EventManager } from "@/components/admin/EventManager";
import { PaymentTester } from "@/components/admin/PaymentTester";
import { EmailViewer } from "@/components/admin/EmailViewer";
import { ApiError, api } from "@/lib/api";

type Tab = "event" | "payments" | "emails";

export default function Admin() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState<Tab>("event");

  useEffect(() => {
    (async () => {
      try {
        await api.adminMe();
        setAuthed(true);
      } catch {
        setAuthed(false);
      }
    })();
  }, []);

  const login = async () => {
    setSubmitting(true);
    try {
      await api.adminLogin(password);
      setAuthed(true);
      setPassword("");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const logout = async () => {
    try {
      await api.adminLogout();
    } catch {}
    setAuthed(false);
  };

  if (authed === null) {
    return (
      <div className="grid min-h-screen place-items-center bg-page-gradient text-sm text-subtle-ink">
        Checking session…
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="grid min-h-screen place-items-center bg-page-gradient px-5">
        <div className="w-full max-w-sm rounded-[32px] bg-white p-8 shadow-soft">
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-forest text-cream">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl text-ink">Admin access</h1>
            <p className="text-sm text-muted-ink">
              Enter the admin password to continue.
            </p>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login()}
            placeholder="Password"
            autoFocus
            className="w-full rounded-2xl border-2 border-transparent bg-cream px-4 py-3 text-sm focus:border-forest focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={login}
            disabled={submitting || !password}
            className="mt-4 w-full rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream hover:bg-forest-deep disabled:opacity-60"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-page-gradient">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-full border-2 border-forest/20 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-forest hover:bg-forest-soft"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-20 pt-2 sm:px-8">
        <div className="mb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
            Admin dashboard
          </p>
          <h1 className="mt-1 font-display text-3xl text-ink">
            Manage Vibe2Guide
          </h1>
        </div>

        <div className="mb-6 inline-flex rounded-full bg-white p-1 shadow-soft">
          {(
            [
              { id: "event", label: "Event" },
              { id: "payments", label: "Payments" },
              { id: "emails", label: "Emails" },
            ] as { id: Tab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                tab === t.id ? "bg-forest text-cream" : "text-subtle-ink hover:text-forest"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "event" && <EventManager />}
        {tab === "payments" && <PaymentTester />}
        {tab === "emails" && <EmailViewer />}
      </main>
    </div>
  );
}
