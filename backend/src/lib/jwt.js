import jwt from "jsonwebtoken";

const secret = process.env.JWT_SECRET;
if (!secret && process.env.NODE_ENV === "production") {
  throw new Error("JWT_SECRET is required in production");
}

const fallback = "dev-only-change-me";

export function signToken(payload) {
  return jwt.sign(payload, secret || fallback, { expiresIn: "7d" });
}

export function verifyToken(token) {
  return jwt.verify(token, secret || fallback);
}
