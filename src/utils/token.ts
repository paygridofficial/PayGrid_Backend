import jwt, { type Algorithm, type JwtPayload, type SignOptions } from "jsonwebtoken";
import appSettings from "../config/environment";
import { TokenPayload } from "../interface/token.interface/token";

const JWT_ALGORITHM: Algorithm = "HS256";

export function generateAccessToken(payload: TokenPayload): string {
  const secret = appSettings.auth.jwtKey;
  if (!secret) throw new Error("JWT key is not configured.");

  return jwt.sign(payload, secret, {
    algorithm: JWT_ALGORITHM,
    expiresIn: "5m" as SignOptions["expiresIn"],
  });
}

export function generateRefreshToken(payload: TokenPayload): string {
  const secret = appSettings.auth.jwtKey;
  if (!secret) throw new Error("JWT key is not configured.");

  return jwt.sign(payload, secret, {
    algorithm: JWT_ALGORITHM,
    expiresIn: "2h" as SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string): { id: string } {
  const secret = appSettings.auth.jwtKey;
  if (!secret) throw new Error("JWT key is not configured.");

  const decodedToken = jwt.verify(token, secret, {
    algorithms: [JWT_ALGORITHM],
  }) as JwtPayload & { id: string };

  return { id: String(decodedToken.id) };
}