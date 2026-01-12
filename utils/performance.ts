export async function withPerformanceTracking<T>(
  actionName: string,
  fn: () => Promise<T>
): Promise<T> {
  const start = performance.now();
  try {
    const result = await fn();
    const duration = performance.now() - start;
    console.log(`[Performance] Action ${actionName} took ${duration.toFixed(2)}ms`);
    return result;
  } catch (error) {
    const duration = performance.now() - start;
    console.error(`[Performance] Action ${actionName} failed after ${duration.toFixed(2)}ms`, error);
    throw error;
  }
}
