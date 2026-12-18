// Money is summed in integer cents to avoid floating point drift (0.1 + 0.2).
export const toCents = (amount: number) => Math.round(amount * 100);
export const fromCents = (cents: number) => cents / 100;
