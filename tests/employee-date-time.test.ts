import { describe, expect, it } from 'vitest';
import { formatEmployeeDateTime } from "../src/shared/config/formatEmployeeDateTime";

describe('employee date and time', () => {
 it('uses day/month/year and minutes only with separate Arabic period', () => {
  const localDate = new Date(2026, 10, 29, 6, 29, 34);
  expect(formatEmployeeDateTime(localDate.toISOString())).toEqual({ date: '29/11/2026', time: '06:29', period: 'ص' });
 });
 it('formats afternoon and midnight without seconds', () => {
  expect(formatEmployeeDateTime(new Date(2026, 10, 29, 18, 5).toISOString())?.time).toBe('06:05');
  expect(formatEmployeeDateTime(new Date(2026, 10, 29, 18, 5).toISOString())?.period).toBe('م');
  expect(formatEmployeeDateTime(new Date(2026, 10, 29, 0, 0).toISOString())?.time).toBe('12:00');
 });
 it('handles invalid timestamps', () => {
  expect(formatEmployeeDateTime('invalid')).toBeNull();
 });
});
