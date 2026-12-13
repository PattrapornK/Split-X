import { describe, expect, it } from '@jest/globals';
import { formatMoney, parseAmount, toInputString } from '../money';
import { equalSplit, isValidSplit, remaining } from '../split';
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
});

describe('split', () => {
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
