// Stands in for the sign-in check, so a test can choose who is signed in.
export const visitor = { userId: "a".repeat(24), type: "admin" };
export const requireUser = async () => visitor;
export const requireAdmin = async () => visitor;
export const requireCustomer = async () => visitor;
