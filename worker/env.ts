export interface Env {
  ASSETS?: Fetcher;
  DB?: D1Database;
  PRESENCE: DurableObjectNamespace;
  ENVIRONMENT?: string;
  CTF_CHALLENGE_ID?: string;
  AUTH_SECRET?: string;
}
