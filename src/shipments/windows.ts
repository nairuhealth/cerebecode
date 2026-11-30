export function slicePage<T>(rows: T[], page: number, pageSize: number): T[] {
  const start = Math.max(0, (page - 1) * pageSize);
  const end = start + pageSize - 1;
  return rows.slice(start, end);
}
