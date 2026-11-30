const usedByDay = new Map<string, number>();
const dailyCap = 8;

export async function reserveDeparture(day: string): Promise<boolean> {
  const used = usedByDay.get(day) ?? 0;
  if (used >= dailyCap) return false;
  await Promise.resolve();
  usedByDay.set(day, used + 1);
  return true;
}
