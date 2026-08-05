/**
 * Contact-information filter for chat messages.
 *
 * Marketplaces usually strip contact details (phone numbers, emails, off-site
 * links) from chat so buyers and sellers don't move the deal off-platform and
 * get scammed. Matches are replaced with a placeholder; the raw text stays in
 * `Message.content` so an admin can review it via /api/admin/messages/flagged.
 *
 * Phones are detected by *normalization*, not by matching a fixed set of
 * formats: people write "0312-3456789", "+92 312 345 6789", "0092-312.3456789",
 * "0312 345 6789", even with Arabic-Indic digits — and the old per-format
 * regexes let every variation through. Instead we grab each run of digits
 * (allowing spaces / - / . / ( ) between them), strip +92/0092 and all
 * separators, and accept the token only if what's left is a real Pakistani
 * mobile: 03 + nine digits.
 */
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const URL_RE = /\b(?:https?:\/\/|www\.)\S+\b/g;

// A "number-ish" token: starts and ends on a digit, anything in between that
// isn't a letter or symbol. Covers 0312, 0312-3456789, 0300 123 4567, +92 …,
// 0092-312.3456789, "0 3 1 2 3 4 5 6 7 8 9".
const TOKEN_RE = /\d[\d\s().\-/]*\d|\d/g;

const PLACEHOLDER = {
  phone: '[contact filtered]',
  email: '[email filtered]',
  link: '[link filtered]',
};

// Arabic-Indic (٠١٢٣…) and Persian (۰۱۲۳…) digits -> ASCII 0-9. Both ranges
// are 10 contiguous code points, so the mapping is arithmetic.
const normalizeDigits = (s) =>
  s
    .replace(/[٠-٩]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x06f0));

/**
 * Does a digit-run form a valid Pakistani mobile once prefixes/separators are
 * stripped? Accepts 03XXXXXXXXX, 92 3XXXXXXXXX and 0092 3XXXXXXXXX.
 */
const isPkMobile = (raw) => {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0092')) digits = '0' + digits.slice(4); // 0092 3xx…
  else if (digits.startsWith('92')) digits = '0' + digits.slice(2); // +92 3xx…
  return /^03\d{9}$/.test(digits);
};

/**
 * Scan a message for contact info.
 * @param {string} text
 * @returns {{ flagged: boolean, sanitized: string }}
 */
const sanitizeMessage = (text) => {
  if (!text) return { flagged: false, sanitized: '' };

  let flagged = false;
  let sanitized = normalizeDigits(String(text));

  // Emails + links first (their placeholders contain no digits, so the phone
  // pass below can't accidentally touch them).
  for (const { re, label } of [
    { re: EMAIL_RE, label: 'email' },
    { re: URL_RE, label: 'link' },
  ]) {
    if (new RegExp(re.source, re.flags).test(sanitized)) {
      flagged = true;
      sanitized = sanitized.replace(new RegExp(re.source, re.flags), () => PLACEHOLDER[label]);
    }
  }

  // Phones: replace every number-ish token, keep it unless its digits are a
  // valid Pakistani mobile.
  sanitized = sanitized.replace(TOKEN_RE, (token) => {
    if (isPkMobile(token)) {
      flagged = true;
      return PLACEHOLDER.phone;
    }
    return token;
  });

  return { flagged, sanitized };
};

module.exports = { sanitizeMessage };
