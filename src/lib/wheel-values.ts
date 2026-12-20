// Include the exact existing target, even when it falls between normal increments.
export function wheelValues(current: number, step: number, defaultMaximum: number) {
  const maximum = Math.max(defaultMaximum, Math.ceil(current / step) * step);
  const values = Array.from({ length: Math.round(maximum / step) + 1 }, (_, i) => Math.round(i * step * 100) / 100);
  if (!values.includes(current)) values.push(current);
  return values.sort((a, b) => a - b);
}