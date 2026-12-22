export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Checks the email format used by the authentication API.
export function isValidEmail(email: string) {
  return emailPattern.test(email.trim());
}

// Checks that a name contains between 1 and 100 characters after trimming.
export function isValidName(name: string) {
  const length = name.trim().length;
  return length >= 1 && length <= 100;
}
