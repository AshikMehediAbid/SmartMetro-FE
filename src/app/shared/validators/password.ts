export const MIN_PASSWORD_LENGTH = 6;

/**
 * The message to show under a new password field, or null for none.
 * Waits until the user has left the field.
 */
export function passwordError(value: string, leftField: boolean): string | null {
  return leftField && value && value.length < MIN_PASSWORD_LENGTH
    ? `Must be at least ${MIN_PASSWORD_LENGTH} characters.`
    : null;
}
