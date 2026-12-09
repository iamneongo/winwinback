/** This app runs as a long-lived standalone Docker server. */
export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    const { startAccountDeletionWorker } = await import("./lib/account-deletion/service");
    startAccountDeletionWorker();
  }
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build" &&
    process.env.MOBILE_PUSH_ENABLED !== "false"
  ) {
    const { startMobilePushWorker } = await import("./lib/mobile/push");
    startMobilePushWorker();
  }
}
