import { describe, expect, it } from '@jest/globals';
import { dayLabel, monthGrid } from '../dates';
import { currencySymbol, formatMoney, parseAmount, toInputString } from '../money';
import { equalSplit, isValidSplit, remaining, splitAt } from '../split';
import { netBalances, suggestedTransfers } from '../balance';

describe('money', () => {
  it('parses amounts into minor units', () => {
    expect(parseAmount('120')).toBe(12000);
    expect(parseAmount('120.5')).toBe(12050);
    expect(parseAmount('1,250.75')).toBe(125075);
    expect(parseAmount('0.01')).toBe(1);
  });
  it('rejects invalid input', () => {
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('1.234')).toBeNull();
    expect(parseAmount('-5')).toBeNull();
  });
  it('round-trips to input strings', () => {
    expect(toInputString(12050)).toBe('120.50');
    expect(toInputString(12000)).toBe('120');
    expect(toInputString(5)).toBe('0.05');
  });
  it('formats with currency', () => {
    expect(formatMoney(125075, 'USD')).toContain('1,250.75');
  });
  it('uses the short symbol and drops .00 on whole amounts', () => {
    expect(formatMoney(45000, 'THB')).toBe('฿450');
    expect(formatMoney(45050, 'THB')).toBe('฿450.50');
    expect(currencySymbol('THB')).toBe('฿');
    expect(currencySymbol('EUR')).toBe('€');
  });
});

describe('dates', () => {
  it('names recent days', () => {
    expect(dayLabel('2026-12-28', '2026-12-28')).toBe('Today');
    expect(dayLabel('2026-12-27', '2026-12-28')).toBe('Yesterday');
    expect(dayLabel('2026-12-31', '2027-01-01')).toBe('Yesterday');
    expect(dayLabel('2025-03-04', '2026-12-28')).toContain('2025');
  });
  it('lays out a month starting on Monday', () => {
    const feb = monthGrid(2027, 1); // 1 Feb 2027 is a Monday
    expect(feb[0]).toBe('2027-02-01');
    expect(feb).toHaveLength(28);
    const dec = monthGrid(2026, 11); // 1 Dec 2026 is a Tuesday
    expect(dec.slice(0, 2)).toEqual([null, '2026-12-01']);
    expect(dec[dec.length - 1]).toBe('2026-12-31');
  });
});

describe('split', () => {
  it('splits by where the bar is dragged, in whole units', () => {
    expect(splitAt(100000, 0.62)).toBe(62000);
    expect(splitAt(99950, 0.507)).toBe(49975); // snaps to an even split near the middle
    expect(splitAt(99950, 1)).toBe(99950);
    expect(splitAt(99950, -0.2)).toBe(0);
    expect(splitAt(199, 0.99)).toBe(199); // never more than the total
  });
  it('splits evenly and keeps leftover cents', () => {
    expect(equalSplit(1001, ['a', 'b'])).toEqual({ a: 501, b: 500 });
    expect(equalSplit(1000, ['a', 'b', 'c'])).toEqual({ a: 334, b: 333, c: 333 });
  });
  it('validates exact amounts', () => {
    expect(isValidSplit(1000, { a: 700, b: 300 })).toBe(true);
    expect(isValidSplit(1000, { a: 700, b: 200 })).toBe(false);
    expect(isValidSplit(1000, { a: 1100, b: -100 })).toBe(false);
    expect(isValidSplit(0, { a: 0, b: 0 })).toBe(false);
    expect(remaining(1000, { a: 700, b: 200 })).toBe(100);
  });
});

describe('balance', () => {
  const members = ['pat', 'bf'];

  it('works out who owes whom with exact amounts', () => {
    const net = netBalances(
      [
        { amountCents: 100000, paidBy: 'pat', shares: { pat: 40000, bf: 60000 } }, // groceries
        { amountCents: 30000, paidBy: 'bf', shares: { pat: 15000, bf: 15000 } }, // dinner
      ],
      members,
    );
    expect(net).toEqual({ pat: 45000, bf: -45000 });
    expect(suggestedTransfers(net)).toEqual([{ from: 'bf', to: 'pat', amountCents: 45000 }]);
  });

  it('a settle-up payment brings balances to zero', () => {
    const net = netBalances(
      [
        { amountCents: 100000, paidBy: 'pat', shares: { pat: 50000, bf: 50000 } },
        { amountCents: 50000, paidBy: 'bf', shares: { pat: 50000 } }, // settlement
      ],
      members,
    );
    expect(net).toEqual({ pat: 0, bf: 0 });
    expect(suggestedTransfers(net)).toEqual([]);
  });

  it('settles more than two people', () => {
    const net = { a: 3000, b: -1000, c: -2000 };
    expect(suggestedTransfers(net)).toEqual([
      { from: 'c', to: 'a', amountCents: 2000 },
      { from: 'b', to: 'a', amountCents: 1000 },
    ]);
  });
});
