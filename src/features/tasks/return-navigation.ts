const VALIDATION_ORIGIN = "https://dashboard.invalid";

export function getDashboardReturnTo(
  value: string | null | undefined,
): string {
  // The dashboard lives at "/". Accept that path with an optional query,
  // never arbitrary internal routes, absolute URLs, or protocol-relative URLs.
  if (!value || (value !== "/" && !value.startsWith("/?"))) {
    return "/";
  }

  try {
    const url = new URL(value, VALIDATION_ORIGIN);

    if (
      url.origin !== VALIDATION_ORIGIN ||
      url.pathname !== "/"
    ) {
      return "/";
    }

    // Fragments are unnecessary for dashboard filter state.
    return `${url.pathname}${url.search}`;
  } catch {
    return "/";
  }
}