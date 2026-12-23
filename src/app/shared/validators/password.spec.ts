import { passwordError } from './password';

describe('passwordError', () => {
  it('should reject fewer than 6 characters once the user leaves the field', () => {
    expect(passwordError('12345', false)).toBeNull();
    expect(passwordError('12345', true)).toBe('Must be at least 6 characters.');
  });

  it('should accept 6 characters or more', () => {
    expect(passwordError('123456', true)).toBeNull();
  });

  it('should say nothing about an empty field', () => {
    expect(passwordError('', true)).toBeNull();
  });
});
