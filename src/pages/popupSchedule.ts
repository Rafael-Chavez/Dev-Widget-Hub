export interface PopupSchedule {
  start: number;
  end: number;
}

export function localCampaignTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function campaignTimeZones(): string[] {
  const intl = Intl as typeof Intl & { supportedValuesOf?: (key: 'timeZone') => string[] };
  return Array.from(new Set(['UTC', localCampaignTimeZone(), ...(intl.supportedValuesOf?.('timeZone') ?? [
    'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
    'Europe/London', 'Europe/Paris', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney',
  ])])).sort();
}

export function validCampaignTimeZone(timeZone: string): boolean {
  if (!timeZone.trim()) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: timeZone.trim() });
    return true;
  } catch {
    return false;
  }
}

// Resolve local wall time without depending on the browser's own time zone.
// A repeated clock time uses its first occurrence. A skipped time has no match.
export function campaignInstant(value: string, timeZone: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || !validCampaignTimeZone(timeZone)) return null;
  const wall = Date.parse(value + ':00Z');
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0, 16) !== value) return null;

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: timeZone.trim(), calendar: 'gregory', numberingSystem: 'latn',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    second: '2-digit', hourCycle: 'h23',
  });
  function localAsUtc(instant: number) {
    const fields: Record<string, string> = {};
    formatter.formatToParts(instant).forEach(({ type, value }) => { fields[type] = value; });
    return Date.parse(fields.year.padStart(4, '0') + '-' + fields.month + '-' + fields.day
      + 'T' + fields.hour + ':' + fields.minute + ':' + fields.second + 'Z');
  }

  const hour = 3600000;
  const matches = [-36, -24, -12, 0, 12, 24, 36].map((sample) => {
    const instant = wall + sample * hour;
    return wall - (localAsUtc(instant) - instant);
  }).filter((instant) => Number.isFinite(instant) && localAsUtc(instant) === wall);
  return matches.length ? Math.min(...matches) : null;
}

export function resolveCampaignSchedule(start: string, end: string, timeZone: string): {
  schedule: PopupSchedule | null;
  error: string;
} {
  if (!start && !end) return { schedule: null, error: '' };
  if (!start || !end) return { schedule: null, error: 'Enter both a start and an end time.' };
  if (!validCampaignTimeZone(timeZone)) return { schedule: null, error: 'Choose a valid time zone, such as America/New_York.' };
  const startInstant = campaignInstant(start, timeZone);
  const endInstant = campaignInstant(end, timeZone);
  if (startInstant === null || endInstant === null) {
    return { schedule: null, error: 'Choose valid times in this time zone. Some times are skipped when clocks change.' };
  }
  if (endInstant <= startInstant) return { schedule: null, error: 'End time must be after start time.' };
  return { schedule: { start: startInstant, end: endInstant }, error: '' };
}
