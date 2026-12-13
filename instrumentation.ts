import type { Instrumentation } from "next"
// Envelopes sin cookies, URL, mensajes crudos ni datos del huésped.
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  _request,
  context,
) => {
  const dsn = process.env.SENTRY_DSN
  if (!dsn) return
  try {
    const source = new URL(dsn)
    const project = source.pathname.split("/").pop()
    if (source.protocol !== "https:" || !project || !source.username) return
    const event_id = crypto.randomUUID().replaceAll("-", "")
    const body = [
      { event_id, dsn },
      { type: "event" },
      {
        event_id,
        timestamp: Date.now() / 1000,
        platform: "javascript",
        level: "error",
        transaction: context.routePath,
        message:
          "Next.js · " +
          context.routeType +
          " · " +
          context.routePath +
          " · " +
          (error instanceof Error ? error.name : "Error"),
        tags: {
          digest:
            error instanceof Error && "digest" in error ? String(error.digest) : "unknown",
        },
      },
    ]
      .map((x) => JSON.stringify(x))
      .join("\n")
    await fetch(
      source.origin +
        "/api/" +
        project +
        "/envelope/?sentry_key=" +
        encodeURIComponent(source.username),
      { method: "POST", body, signal: AbortSignal.timeout(2000) },
    )
  } catch {
    /* No interferir con el manejo original del error. */
  }
}
