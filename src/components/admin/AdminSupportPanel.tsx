"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Ticket = { id: string; title: string; description: string; status: string };

const STATUS_HE: Record<string, string> = {
  open: "פתוח",
  in_progress: "בתהליך",
  resolved: "טופל",
  pr_created: "טופל",
  closed: "סגור",
};

const SERVICE_REQUESTS = [
  { type: "billing_setup", title: "הפעלת תשלום ל-MelaMedia" },
  { type: "whatsapp_connect", title: "חיבור WhatsApp" },
  { type: "phone_number_change", title: "שינוי מספר טלפון" },
  { type: "payment_provider_setup", title: "הגדרת תשלומים" },
] as const;

export function AdminSupportPanel() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ ticket: Ticket; comments?: Array<{ body: string; author: { name: string } }> } | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [requestMsg, setRequestMsg] = useState<string | null>(null);

  const [submitError, setSubmitError] = useState("");
  const [listError, setListError] = useState(false);
  const [detailError, setDetailError] = useState(false);

  async function openServiceRequest(type: string) {
    setBusy(true);
    setRequestMsg(null);
    setSubmitError("");
    try {
      const res = await fetch("/api/support/service-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, pagePath: "/admin/support" }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setRequestMsg("הפנייה נפתחה.");
      await loadList();
    } catch {
      setSubmitError("לא התקבל אישור לפתיחת הפנייה. בדקו את הרשימה לפני שליחה חוזרת.");
    } finally {
      setBusy(false);
    }
  }

  const loadList = useCallback(async () => {
    try {
      const res = await fetch("/api/support/tickets");
      if (!res.ok) throw new Error("list");
      const data = await res.json();
      if (!Array.isArray(data.tickets)) throw new Error("list");
      setTickets(data.tickets);
      setListError(false);
    } catch {
      setListError(true);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    setDetail(null);
    setDetailError(false);
    void fetch(`/api/support/tickets/${encodeURIComponent(selectedId)}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("detail");
        const data = await res.json();
        if (data.ticket?.id !== selectedId) throw new Error("detail");
        if (!controller.signal.aborted) setDetail(data);
      })
      .catch(() => { if (!controller.signal.aborted) setDetailError(true); });
    return () => controller.abort();
  }, [selectedId]);

  return (
    <div dir="rtl" lang="he" className="space-y-6 break-words">
      <Link href="/admin" className="text-sm text-terex-muted hover:text-terex-navy">
        → חזרה ל-CMS
      </Link>
      <h1 className="text-2xl font-black text-terex-navy">תמיכה</h1>
      {requestMsg ? <p role="status" className="text-sm text-green-700">{requestMsg}</p> : null}
      {submitError && <p role="alert" className="text-sm text-red-800">{submitError}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {SERVICE_REQUESTS.map((r) => (
          <button
            key={r.type}
            type="button"
            disabled={busy}
            onClick={() => void openServiceRequest(r.type)}
            className="rounded border border-dashed border-terex-border px-3 py-2 text-start text-sm hover:bg-terex-sand/40 disabled:opacity-50"
          >
            {r.title}
          </button>
        ))}
      </div>
      <form
        className="space-y-3 rounded-xl border border-terex-border p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setRequestMsg(null);
          setSubmitError("");
          if (!title.trim() || !description.trim()) {
            setSubmitError("יש להזין כותרת ותיאור לפנייה.");
            return;
          }
          setBusy(true);
          try {
            const res = await fetch("/api/support/tickets", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ title, description }),
            });
            if (!res.ok) throw new Error("submit");
            setRequestMsg("הפנייה נפתחה.");
            setTitle("");
            setDescription("");
            await loadList();
          } catch {
            setSubmitError("לא התקבל אישור לשליחה. הטיוטה נשמרה בטופס. בדקו את הרשימה לפני שליחה חוזרת.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <input disabled={busy} aria-label="כותרת" required className="w-full rounded border px-3 py-2" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="כותרת" />
        <textarea disabled={busy} aria-label="תיאור" required rows={4} className="w-full rounded border px-3 py-2" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="תיאור" />
        <button type="submit" disabled={busy} className="rounded bg-terex-navy px-4 py-2 text-white text-sm">
          {busy ? "שולח…" : "שליחה"}
        </button>
      </form>
      <div className="grid gap-4 md:grid-cols-2">
        <ul className="space-y-2">
          {listError && <li role="alert">טעינת הפניות נכשלה. <button className="underline" type="button" onClick={() => void loadList()}>נסו שוב</button></li>}
          {tickets.map((t) => (
            <li key={t.id}>
              <button type="button" className="w-full rounded border px-3 py-2 text-start" onClick={() => setSelectedId(t.id)}>
                <div className="font-semibold">{t.title}</div>
                <div className="text-xs text-terex-muted">{STATUS_HE[t.status] ?? t.status}</div>
              </button>
            </li>
          ))}
        </ul>
        <div className="rounded border p-4 text-sm">
          {detailError ? (
            <p role="alert">לא ניתן להציג את פרטי הפנייה.</p>
          ) : !detail ? (
            <p className="text-terex-muted">{selectedId ? "טוען פנייה…" : "בחרו פנייה."}</p>
          ) : (
            <>
              <p className="font-bold">{detail.ticket.title}</p>
              <p className="text-terex-muted">{STATUS_HE[detail.ticket.status] ?? detail.ticket.status}</p>
              <p className="mt-2 whitespace-pre-wrap">{detail.ticket.description}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
