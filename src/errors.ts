export type ErrorCode =
  | "blocked_url"
  | "timeout"
  | "network"
  | "http_error"
  | "not_found"
  | "too_large"
  | "bad_content_type"
  | "invalid_slug"
  | "unavailable"
  | "no_install";

export class IndexError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "IndexError";
  }
}
