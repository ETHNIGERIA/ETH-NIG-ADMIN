"use server";
import { unstable_rethrow } from "next/navigation";
import {
  ticketsApiGet,
  ticketsApiPost,
} from "@/tickets-portal/lib/tickets-api.server";
export async function checkInEventTicket(
  eventId: string,
  rawCode: string,
  dayKey: string,
): Promise<{ message?: string; error?: string }> {
  const code = rawCode
    .trim()
    .replace(/^lbw-ticket:v1:/i, "")
    .toUpperCase();
  if (!/^[A-Z0-9-]{6,80}$/.test(code) || !dayKey)
    return { error: "Enter a valid ticket code and choose an event day." };
  try {
    const admitted = await ticketsApiPost<
      { attendeeName?: string; attendeeEmail?: string; tierName?: string },
      { dayKey: string }
    >(
      `/admin/events/${encodeURIComponent(eventId)}/tickets/${encodeURIComponent(code)}/check-in`,
      { dayKey },
    );
    const holder = [
      admitted.attendeeName ?? admitted.attendeeEmail,
      admitted.tierName,
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      message: `Admitted: ${holder || "ticket holder"} (ticket ${code}).`,
    };
  } catch (error) {
    unstable_rethrow(error);
    return {
      error: error instanceof Error ? error.message : "Check-in failed",
    };
  }
}

/** Admissions so far for one day; null when the count cannot be read. */
export async function getCheckInCount(
  eventId: string,
  dayKey: string,
): Promise<number | null> {
  try {
    const result = await ticketsApiGet<{ checkedIn: number }>(
      `/admin/events/${encodeURIComponent(eventId)}/tickets/attendance?dayKey=${encodeURIComponent(dayKey)}`,
    );
    return result.checkedIn;
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
