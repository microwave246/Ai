import { daysUntil } from './date';

export type ReturnStatus = 'expired' | 'urgent' | 'soon' | 'ok' | null;

export function getReturnStatus(returnByDate: string | null): ReturnStatus {
  if (!returnByDate) return null;
  const remaining = daysUntil(returnByDate);
  if (remaining < 0) return 'expired';
  if (remaining <= 3) return 'urgent';
  if (remaining <= 7) return 'soon';
  return 'ok';
}

export function formatReturnLabel(returnByDate: string | null): string {
  if (!returnByDate) return 'No return window';
  const remaining = daysUntil(returnByDate);
  if (remaining < 0) return 'Return window closed';
  if (remaining === 0) return 'Returns due today';
  if (remaining === 1) return '1 day left to return';
  return `${remaining} days left to return`;
}
