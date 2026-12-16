"use client";
import { useEffect, useRef, useState } from "react";
import {
  checkInEventTicket,
  getCheckInCount,
} from "@/tickets-portal/actions/check-in";
import { createQrDetector } from "./qr-detector";
export function EventCheckIn({
  eventId,
  days,
  timezone,
}: {
  eventId: string;
  days: { key: string; label: string; date: string; startsAt?: string }[];
  timezone: string;
}) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [day, setDay] = useState(
    days.find(
      (d) =>
        new Intl.DateTimeFormat("en-CA", {
          timeZone: timezone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date(d.startsAt ?? d.date)) === today,
    )?.key ??
      days[0]?.key ??
      "",
  );
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [admissions, setAdmissions] = useState(0);
  const [count, setCount] = useState<{ day: string; value: number | null }>();
  useEffect(() => {
    let current = true;
    if (day)
      void getCheckInCount(eventId, day)
        .then((value) => current && setCount({ day, value }))
        .catch(() => current && setCount({ day, value: null }));
    return () => {
      current = false;
    };
  }, [eventId, day, admissions]);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const interval = useRef<ReturnType<typeof setInterval> | null>(null);
  // Each start or stop begins a new session, so a slow camera start that has
  // been superseded releases its stream instead of leaving the camera on.
  const session = useRef(0);
  function stop() {
    session.current++;
    if (interval.current) clearInterval(interval.current);
    interval.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setScanning(false);
  }
  useEffect(
    () => () => {
      session.current++;
      if (interval.current) clearInterval(interval.current);
      stream.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  async function camera() {
    setError("");
    setMessage("");
    stop();
    const current = session.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error(
          "Camera requires HTTPS and a supported browser. Enter the ticket code below.",
        );
      const detector = await createQrDetector();
      if (current !== session.current) return;
      const opened = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (current !== session.current) {
        opened.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = opened;
      setScanning(true);
      if (!video.current) throw Error("Camera preview unavailable");
      video.current.srcObject = stream.current;
      await video.current.play();
      if (current !== session.current) return;
      let detecting = false;
      interval.current = setInterval(() => {
        if (detecting || !video.current) return;
        detecting = true;
        void detector
          .detect(video.current)
          .then((rows) => {
            if (current === session.current && rows[0]?.rawValue) {
              setCode(rows[0].rawValue);
              setMessage(
                "Ticket captured. Review the event day, then confirm admission.",
              );
              stop();
            }
          })
          .catch(() => {})
          .finally(() => {
            detecting = false;
          });
      }, 350);
    } catch (e) {
      if (current !== session.current) return;
      stop();
      setError(
        e instanceof Error
          ? e.message
          : "Unable to open camera. Enter the ticket code below.",
      );
    }
  }
  return (
    <section className="mx-auto max-w-2xl space-y-5 rounded-xl border border-stone-200 bg-white p-6 text-stone-900">
      <h1 className="text-2xl font-bold">Event check-in</h1>
      <p className="text-sm text-stone-600">
        Choose the day, scan a ticket or enter its code, then confirm admission.
        Viewing or scanning alone does not admit a ticket.
      </p>
      <label className="block text-sm">
        Event day
        <select
          className="mt-1 w-full rounded border border-stone-300 p-3"
          value={day}
          onChange={(e) => {
            setDay(e.target.value);
            setMessage("");
            setError("");
          }}
        >
          {days.map((d) => (
            <option key={d.key} value={d.key}>
              {d.label} ·{" "}
              {new Date(d.date).toLocaleDateString("en-NG", {
                timeZone: timezone,
              })}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm font-semibold" aria-live="polite">
        Checked in for this day:{" "}
        {count?.day !== day ? "…" : (count.value ?? "unavailable")}
      </p>
      <video
        ref={video}
        playsInline
        muted
        className={scanning ? "w-full rounded-lg" : "hidden"}
        aria-label="Ticket QR camera preview"
      />
      <button
        className="rounded border border-stone-300 px-4 py-2 text-sm font-semibold"
        onClick={() => (scanning ? stop() : void camera())}
        disabled={busy}
      >
        {scanning ? "Stop camera" : "Scan QR with camera"}
      </button>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          stop();
          setBusy(true);
          setError("");
          setMessage("");
          void checkInEventTicket(eventId, code, day)
            .then((result) => {
              if (result.error) setError(result.error);
              else {
                setMessage(result.message ?? "Ticket admitted");
                setCode("");
                setAdmissions((n) => n + 1);
              }
            })
            .catch(() =>
              setError(
                "Check-in request failed. Verify the ticket before retrying.",
              ),
            )
            .finally(() => setBusy(false));
        }}
      >
        <label className="block text-sm">
          Ticket code
          <input
            className="mt-1 w-full rounded border border-stone-300 p-3 font-mono"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            autoComplete="off"
            placeholder="Printed code or scanned QR value"
          />
        </label>
        <button
          className="rounded bg-stone-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
          disabled={busy || !code.trim() || !day}
        >
          {busy ? "Checking ticket…" : "Confirm admission"}
        </button>
      </form>
      {error && (
        <p role="alert" className="rounded bg-red-50 p-4 text-red-800">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded bg-green-50 p-4 text-green-900">
          {message}
        </p>
      )}
    </section>
  );
}
