/**
 * Normalizes a phone number string to digits only and checks if it matches a stored phone number.
 * Supports 10-digit local numbers matching "+91 ..." stored numbers while rejecting empty or partial guesses.
 */
export function doPhoneNumbersMatch(storedPhone?: string | null, inputPhone?: string | null): boolean {
  if (!storedPhone || !inputPhone) return false;
  const storedDigits = String(storedPhone).replace(/\D/g, '');
  const inputDigits = String(inputPhone).replace(/\D/g, '');
  if (!storedDigits || !inputDigits) return false;

  if (storedDigits === inputDigits) return true;
  if (inputDigits.length >= 10 && storedDigits.endsWith(inputDigits)) return true;
  if (storedDigits.length >= 10 && inputDigits.endsWith(storedDigits)) return true;
  return storedPhone.trim() === inputPhone.trim();
}
