import { useEffect, useState } from "react";
import { Check, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { TestPayment, api, ApiError } from "@/lib/api";

export function PaymentTester() {
  const [items, setItems] = useState<TestPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState("Cancelled by user");

  const load = async () => {
    try {
      const list = await api.listTestPayments();
      setItems(list);
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : "Could not load";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    const id = setInterval(load, 4000);
    return () => clearInterval(id);
  }, []);

  const complete = async (p: TestPayment) => {
    try {
      await api.simulatePayment({
        checkoutRequestId: p.checkoutRequestId,
        status: "SUCCESS",
        transactionId: `TEST${Math.floor(Math.random() * 1e9).toString(36).toUpperCase()}`,
      });
      toast.success("Marked completed");
      void load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed");
    }
  };
  const fail = async (p: TestPayment) => {
    try {
      await api.simulatePayment({
        checkoutRequestId: p.checkoutRequestId,
        status: "CANCELLED",
        error: errMsg,
      });
      toast.success("Marked failed");
      void load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed");
    }
  };

  return (
    <div className="rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-ink">Payment tester</h2>
          <p className="text-sm text-muted-ink">
            Simulate M-Pesa webhook callbacks for in-flight checkouts.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-full border-2 border-forest/20 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-forest hover:bg-forest-soft"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle-ink">
          Failure message
        </span>
        <input
          value={errMsg}
          onChange={(e) => setErrMsg(e.target.value)}
          className="mt-1.5 w-full rounded-2xl border-2 border-transparent bg-cream px-4 py-3 text-sm focus:border-forest focus:bg-white focus:outline-none"
        />
      </label>

      <div className="mt-6">
        {loading ? (
          <p className="text-sm text-subtle-ink">Loading…</p>
        ) : items.length === 0 ? (
          <p className="rounded-2xl bg-cream p-6 text-center text-sm text-subtle-ink">
            No pending checkouts. Start a checkout from / to see one here.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((p) => (
              <li
                key={p.checkoutRequestId}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl bg-cream p-4 sm:flex"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-ink">
                    {p.name} · KSh {p.amount.toLocaleString()}
                  </div>
                  <div className="truncate text-[11px] text-subtle-ink">
                    {p.phone} · {p.checkoutRequestId}
                  </div>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      p.status === "PENDING"
                        ? "bg-warning-bg text-[#8a6d1a]"
                        : p.status === "SUCCESS"
                          ? "bg-success-bg text-forest"
                          : "bg-error-bg text-[#a23a3a]"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                {p.status === "PENDING" && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => complete(p)}
                      className="inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1.5 text-xs font-semibold text-cream hover:bg-forest-deep"
                    >
                      <Check className="h-3.5 w-3.5" /> Complete
                    </button>
                    <button
                      type="button"
                      onClick={() => fail(p)}
                      className="inline-flex items-center gap-1 rounded-full border-2 border-[#a23a3a]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#a23a3a] hover:bg-error-bg"
                    >
                      <X className="h-3.5 w-3.5" /> Fail
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
