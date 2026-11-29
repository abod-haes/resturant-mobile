const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
const timeFormatter = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

/** Format in the device timezone; API timestamps remain unchanged. */
export function formatEmployeeDateTime(value: string): { date: string; time: string; period: 'ص' | 'م' } | null {
 const date = new Date(value);
 if (Number.isNaN(date.getTime())) return null;
 const parts = timeFormatter.formatToParts(date);
 const hour = parts.find(part => part.type === 'hour')?.value ?? '';
 const minute = parts.find(part => part.type === 'minute')?.value ?? '';
 const period = parts.find(part => part.type === 'dayPeriod')?.value === 'PM' ? 'م' : 'ص';
 return { date: dateFormatter.format(date), time: hour + ':' + minute, period };
}
