/** What a finished phone number looks like: 01XXXXXXXXX, 11 digits. */
export const PHONE_NUMBER_PATTERN = '01[0-9]{9}';

/** A number that is right so far, but may still be missing digits. */
const UNFINISHED = /^(0|01[0-9]{0,8})?$/;
const FINISHED = new RegExp(`^${PHONE_NUMBER_PATTERN}$`);

/**
 * The message to show under a phone number field, or null for none.
 * Missing digits are only reported once the user has left the field.
 */
export function phoneNumberError(value: string, leftField: boolean): string | null {
  if (/[^0-9]/.test(value)) {
    return 'Only numbers (0-9) are allowed.';
  }
  if (!value || FINISHED.test(value) || (UNFINISHED.test(value) && !leftField)) {
    return null;
  }
  return 'Must be 11 digits starting with 01.';
}
