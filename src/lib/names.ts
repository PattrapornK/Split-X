import type { Household } from './data';

/** Show "You" for the current user and the partner's chosen name otherwise. */
export function memberName(h: Household, id: string, uid: string | null) {
  if (id === uid) return 'You';
  return h.members[id]?.name ?? 'Someone';
}
