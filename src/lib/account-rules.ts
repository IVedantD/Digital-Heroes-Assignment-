const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

export function checkEmail(value: string) {
  const email = value.trim();
  if (/[A-Z]/.test(email)) return "Email must be lowercase.";
  if (!email || email.length > 254 || !EMAIL.test(email)) return "Enter a full email address in lowercase, like name@company.com.";
  return null;
}

export function checkNewPassword(value: string) {
  if (value.length < 8 || value.length > 72) return "Use a password of 8 to 72 characters.";
  if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/\d/.test(value) || !/[^A-Za-z0-9]/.test(value)) {
    return "Password needs an uppercase letter, a lowercase letter, a number, and a symbol.";
  }
  return null;
}

export function checkSignInPassword(value: string) {
  if (!value || value.length > 72) return "Enter your password.";
  return null;
}

export function checkName(value: string) {
  const name = value.trim();
  if (name.length < 2 || name.length > 80) return "Enter your name.";
  if (!/^[\p{L}][\p{L} .'-]*$/u.test(name)) return "Name can use letters, spaces, apostrophes and hyphens.";
  return null;
}

export function checkCompany(value: string) {
  if (value.trim().length > 80) return "Company name is too long.";
  return null;
}

export function checkPhone(value: string) {
  const phone = value.trim();
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!/^[+\d][\d\s()-]{7,20}$/.test(phone) || digits.length < 8 || digits.length > 15) return "Enter a phone number with 8 to 15 digits.";
  return null;
}
