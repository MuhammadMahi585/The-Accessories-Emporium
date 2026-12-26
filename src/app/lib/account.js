import { ApiError, text } from "./api";

const COMMON = new Set(["password", "password1", "password12", "password123", "12345678", "123456789", "1234567890", "qwertyui", "qwerty123", "11111111", "00000000", "pakistan", "pakistan123", "iloveyou", "abcd1234", "abc12345", "admin123", "admin1234"]);
export const PASSWORD_ROUNDS = 12;

export function readEmail(value) {
  const email = text(value, 255).toLowerCase();
  // Short and simple on purpose: a complicated pattern can be used to freeze the server.
  if (email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/.test(email)) throw new ApiError("Enter a valid email address.");
  return email;
}

export function newPassword(value) {
  if (typeof value !== "string" || value.length < 8) throw new ApiError("Use at least 8 characters for the password.");
  if (Buffer.byteLength(value) > 72) throw new ApiError("Use 72 characters or fewer for the password.");
  if (COMMON.has(value.toLowerCase()) || new Set(value).size < 4) throw new ApiError("That password is easy to guess. Choose a different one.");
  return value;
}

export function readPhone(value) {
  const number = text(value, 24).replace(/[\s-]/g, "");
  if (!/^\+?\d{10,15}$/.test(number)) throw new ApiError("Enter a valid phone number, for example 03001234567.");
  return number;
}

export const readAddress = (from = {}) => ({
  street: text(from.street, 200),
  city: text(from.city, 80),
  state: text(from.state, 80),
  postalCode: text(from.postalCode, 20),
  country: text(from.country, 60) || "Pakistan",
});
