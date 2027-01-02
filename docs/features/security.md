# Rate limits and security audit

## Rate limits

Sensitive actions are counted in Postgres (`consume_security_rate_limit`,
migration 08). The key is an HMAC of the account id, or the client IP when signed
out, plus a scope (usually the group id). Raw IPs are not stored. Rows unused for
8 days are cleaned up. Limits are in `src/lib/security/rate-limit-policy.ts`, for
example:

| Action | Limit |
| --- | --- |
| Sign in | 10 per 15 minutes |
| Sign up | 5 per hour |
| Create a group | 10 per hour |
| Add an expense | 120 per hour |
| Record a payment | 120 per hour |

Because the HMAC key is the service-role key, rotating that key resets all
counters.

## Audit log

`security_audit_log` records allowed, denied, rate-limited and replayed events
for some sign-in, invitation, group-settings and expense actions. Coverage is not
complete across actions. It has no UI; query it in Supabase. Write failures are
swallowed so they never block the user's action.

## Headers

`next.config.ts` sets `nosniff`, frame denial, opener, referrer and permissions
policies, plus HSTS in production. There is no Content-Security-Policy.
