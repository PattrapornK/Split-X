export type Shares = Record<string, number>; // memberId -> minor units

/**
 * Split a total as evenly as possible. Leftover cents go to the first members,
 * so the shares always add up exactly to the total.
 */
export function equalSplit(totalCents: number, memberIds: string[]): Shares {
  const shares: Shares = {};
  if (memberIds.length === 0) return shares;
  const base = Math.floor(totalCents / memberIds.length);
  let remainder = totalCents - base * memberIds.length;
  for (const id of memberIds) {
    shares[id] = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder--;
  }
  return shares;
}

export function sumShares(shares: Shares): number {
  return Object.values(shares).reduce((a, b) => a + b, 0);
}

/** Amount still to assign (positive) or over-assigned (negative). */
export function remaining(totalCents: number, shares: Shares): number {
  return totalCents - sumShares(shares);
}

export function isValidSplit(totalCents: number, shares: Shares): boolean {
  return (
    totalCents > 0 &&
    Object.values(shares).every((v) => Number.isInteger(v) && v >= 0) &&
    remaining(totalCents, shares) === 0
  );
}

/**
 * One person's share when the split bar is dragged to `fraction` (0 to 1).
 * Lands on whole units (no stray cents) and snaps to an even split near the middle.
 */
export function splitAt(totalCents: number, fraction: number): number {
  if (fraction <= 0) return 0;
  if (fraction >= 1) return totalCents;
  if (Math.abs(fraction - 0.5) < 0.02) return Math.ceil(totalCents / 2);
  return Math.min(totalCents, Math.round((totalCents * fraction) / 100) * 100);
}
