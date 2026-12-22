export interface ProviderStatsBooking {
  provider_id?: string | null;
  status: string;
  total_amount?: number | null;
}

export interface ProviderStats {
  /** Every booking ever given to this provider. */
  totalJobs: number;
  completedJobs: number;
  /** Sum of the amounts of completed jobs only. */
  totalEarnings: number;
  /** Completed share of finished (completed + cancelled) jobs, 0-100; null until one job has finished. */
  successRate: number | null;
}

export function computeProviderStats(
  bookings: readonly ProviderStatsBooking[],
  providerId: string,
): ProviderStats {
  const jobs = bookings.filter((b) => b.provider_id === providerId);
  const completed = jobs.filter((b) => b.status === "completed");
  const cancelled = jobs.filter((b) => b.status === "cancelled").length;
  const finished = completed.length + cancelled;

  return {
    totalJobs: jobs.length,
    completedJobs: completed.length,
    totalEarnings: completed.reduce((sum, b) => sum + (b.total_amount ?? 0), 0),
    successRate: finished > 0 ? Math.round((completed.length / finished) * 100) : null,
  };
}
