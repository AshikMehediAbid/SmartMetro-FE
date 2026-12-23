import { phoneNumberError } from './phone-number';

describe('phoneNumberError', () => {
  const DIGITS_ONLY = 'Only numbers (0-9) are allowed.';
  const FORMAT = 'Must be 11 digits starting with 01.';

  it('should accept 11 digits starting with 01', () => {
    expect(phoneNumberError('01712345678', true)).toBeNull();
  });

  it('should reject anything but digits right away', () => {
    for (const value of ['017a', '+8801712345678', '01712 345678']) {
      expect(phoneNumberError(value, false)).toBe(DIGITS_ONLY);
    }
  });

  it('should reject a wrong start or too many digits right away', () => {
    for (const value of ['1', '02', '017123456789']) {
      expect(phoneNumberError(value, false)).toBe(FORMAT);
    }
  });

  it('should report missing digits only after the user leaves the field', () => {
    for (const value of ['0', '01', '0171234567']) {
      expect(phoneNumberError(value, false)).toBeNull();
      expect(phoneNumberError(value, true)).toBe(FORMAT);
    }
  });

  it('should say nothing about an empty field', () => {
    expect(phoneNumberError('', true)).toBeNull();
  });
});
