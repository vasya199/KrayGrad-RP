import { createHash, timingSafeEqual } from 'node:crypto';

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{20,128}$/;

export function verifyFounderPassword(password: unknown): boolean {
  const expected = process.env.FOUNDER_CONSOLE_PASSWORD;
  if (
    typeof password !== 'string' ||
    password.length > 128 ||
    typeof expected !== 'string' ||
    !passwordPattern.test(expected)
  ) return false;

  const suppliedHash = createHash('sha256').update(password).digest();
  const expectedHash = createHash('sha256').update(expected).digest();
  return timingSafeEqual(suppliedHash, expectedHash);
}
