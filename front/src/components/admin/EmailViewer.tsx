import { useEffect, useMemo, useState } from "react";
import { Download, Mail, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { TestEmail, api, ApiError } from "@/lib/api";

export function EmailViewer() {
  const [emails, setEmails] = useState<TestEmail[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const list = await api.listTestEmails();
      setEmails(list);
      if (!selectedId && list.length) setSelectedId(list[0].id);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = useMemo(
    () => emails.find((e) => e.id === selectedId) || null,
    [emails, selectedId],
  );

  const downloadHtml = (e: TestEmail) => {
    const blob = new Blob([e.html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `email-${e.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="rounded-[28px] bg-white p-4 shadow-soft">
        <div className="mb-3 flex items-center justify-between px-2">
          <h3 className="font-display text-base text-ink">Sent emails</h3>
          <button
            type="button"
            onClick={load}
            className="rounded-full p-1.5 text-subtle-ink hover:bg-cream"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
        {loading ? (
          <p className="p-4 text-sm text-subtle-ink">Loading…</p>
        ) : emails.length === 0 ? (
          <p className="rounded-2xl bg-cream p-4 text-sm text-subtle-ink">
            No emails yet.
          </p>
        ) : (
          <ul className="max-h-[60vh] space-y-1 overflow-auto pr-1">
            {emails.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(e.id)}
                  className={`block w-full rounded-2xl px-3 py-3 text-left transition-colors ${
                    e.id === selectedId
                      ? "bg-forest-soft"
                      : "hover:bg-cream"
                  }`}
                >
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-subtle-ink">
                    <Mail className="h-3 w-3" />
                    {new Date(e.sentAt).toLocaleString()}
                  </div>
                  <div className="mt-1 truncate text-sm font-semibold text-ink">
                    {e.subject}
                  </div>
                  <div className="truncate text-[11px] text-subtle-ink">{e.to}</div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-[28px] bg-white shadow-soft">
        {selected ? (
          <div className="flex h-full flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream p-4">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-ink">
                  {selected.subject}
                </div>
                <div className="truncate text-[11px] text-subtle-ink">
                  To {selected.to}
                </div>
              </div>
              <button
                type="button"
                onClick={() => downloadHtml(selected)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-cream hover:bg-forest-deep"
              >
                <Download className="h-3.5 w-3.5" /> HTML
              </button>
            </div>
            <iframe
              title="Email preview"
              srcDoc={selected.html}
              className="min-h-[60vh] w-full rounded-b-[28px] bg-white"
              sandbox=""
            />
          </div>
        ) : (
          <div className="grid h-full place-items-center p-12 text-sm text-subtle-ink">
            Select an email to preview
          </div>
        )}
      </div>
    </div>
  );
}
