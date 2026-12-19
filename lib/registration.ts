const INDIA_TZ = "Asia/Kolkata";

function calendarDateInIndia(value: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: INDIA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

/** Close registration when today's date in India is the auction date or later. */
export function isRegistrationClosed(
  auctionDate?: Date | string | null
): boolean {
  if (!auctionDate) return false;
  return calendarDateInIndia(new Date()) >= calendarDateInIndia(auctionDate);
}
