export function toMoney(value: number | string | { toString(): string }): number {
  return Math.round(Number(value) * 100) / 100;
}

export function sumMoney(values: number[]): number {
  return toMoney(values.reduce((a, b) => a + b, 0));
}
