const DEFAULT_TIMEZONE = "America/Fortaleza";

export function getReservationTimezone(): string {
  const configured = process.env.NEXT_PUBLIC_AGENCY_TIMEZONE?.trim() || DEFAULT_TIMEZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: configured });
    return configured;
  } catch (error) {
    console.error("[reservas] Invalid NEXT_PUBLIC_AGENCY_TIMEZONE; using America/Fortaleza:", error);
    return DEFAULT_TIMEZONE;
  }
}

export function getMinimumBookingHours(): number {
  const configured = Number(process.env.NEXT_PUBLIC_BOOKING_MIN_HOURS);
  return Number.isFinite(configured) && configured >= 0 && configured <= 720
    ? configured
    : 24;
}

export function dateTimeToUtc(value: string): Date | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (!match) return null;
  const [, yearText, monthText, dayText, hourText = "12", minuteText = "00"] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59
  ) {
    return null;
  }

  const timezone = getReservationTimezone();
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  let candidate = localAsUtc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = formatter.formatToParts(new Date(candidate));
    const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
    const representedAsUtc = Date.UTC(
      part("year"),
      part("month") - 1,
      part("day"),
      part("hour"),
      part("minute"),
    );
    const adjustment = representedAsUtc - localAsUtc;
    if (adjustment === 0) return new Date(candidate);
    candidate -= adjustment;
  }
  return null;
}
