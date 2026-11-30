const registered = new Map<string, string>();

export async function registerTracking(id: string, carrier: string): Promise<void> {
  await Promise.resolve();
  registered.set(id, carrier);
}

export function enqueueTracking(id: string, carrier: string): void {
  registerTracking(id, carrier);
}
