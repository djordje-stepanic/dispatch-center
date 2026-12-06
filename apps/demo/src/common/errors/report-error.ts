// The one place errors leave the app. In production this would send them to an error tracker,
// such as Azure Application Insights or Sentry, with the release and the brand. The demo only
// logs them. Errors the user can't do anything about still get a message on screen elsewhere.
export function reportError(error: unknown, where: string) {
  console.error(`[${where}]`, error);
}
