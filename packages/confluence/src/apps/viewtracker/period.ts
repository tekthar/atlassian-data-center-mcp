import { defined } from '../shape.js';

/** A report's period; Viewtracker reports on the last 90 days up to today when its ends are left out. */
export interface Period {
  startDate?: string;
  endDate?: string;
}

export const periodQuery = ({ startDate, endDate }: Period): Record<string, unknown> => defined({ startDate, endDate });

export const describePeriod = ({ startDate, endDate }: Period) => ({ from: startDate ?? '90 days ago', to: endDate ?? 'today' });
