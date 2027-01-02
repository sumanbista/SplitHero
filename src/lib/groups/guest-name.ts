export const GUEST_NAME_COOKIE = "splithero_guest_name";
export const GUEST_NAME_HEADER = "x-splithero-guest-name";
export const GUEST_NAME_MAX_LENGTH = 40;

export function cleanGuestName(value: string | null | undefined) {
  const collapsed = (value ?? "")
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  return Array.from(collapsed).slice(0, GUEST_NAME_MAX_LENGTH).join("").trim();
}

/** Base64 keeps non-ASCII names legal in an HTTP header. */
export function guestNameHeaders(
  value: string | null | undefined,
): Record<string, string> {
  const name = cleanGuestName(value);

  return name
    ? { [GUEST_NAME_HEADER]: Buffer.from(name, "utf8").toString("base64") }
    : {};
}
