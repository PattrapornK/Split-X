import type { Shares } from './split';

/**
 * An expense and a settle-up payment use the same shape:
 * - expense: `paidBy` paid `amountCents`, and each member owes their entry in `shares`.
 * - settlement: `paidBy` paid back `amountCents`, and `shares` holds the receiver only.
 */
export interface Entry {
  amountCents: number;
  paidBy: string;
  shares: Shares;
}

/** Net balance per member. Positive = others owe them, negative = they owe others. */
export function netBalances(entries: Entry[], memberIds: string[]): Record<string, number> {
  const net: Record<string, number> = Object.fromEntries(memberIds.map((id) => [id, 0]));
  for (const e of entries) {
    net[e.paidBy] = (net[e.paidBy] ?? 0) + e.amountCents;
    for (const [id, share] of Object.entries(e.shares)) {
      net[id] = (net[id] ?? 0) - share;
    }
  }
  return net;
}

export interface Transfer {
  from: string;
  to: string;
  amountCents: number;
}

/** Fewest simple payments that settle everyone up (greedy: largest debtor pays largest creditor). */
export function suggestedTransfers(net: Record<string, number>): Transfer[] {
  const debtors = Object.entries(net)
    .filter(([, v]) => v < 0)
    .map(([id, v]) => ({ id, amt: -v }))
    .sort((a, b) => b.amt - a.amt);
  const creditors = Object.entries(net)
    .filter(([, v]) => v > 0)
    .map(([id, v]) => ({ id, amt: v }))
    .sort((a, b) => b.amt - a.amt);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amt, creditors[j].amt);
    if (amount > 0) transfers.push({ from: debtors[i].id, to: creditors[j].id, amountCents: amount });
    debtors[i].amt -= amount;
    creditors[j].amt -= amount;
    if (debtors[i].amt === 0) i++;
    if (creditors[j].amt === 0) j++;
  }
  return transfers;
}
