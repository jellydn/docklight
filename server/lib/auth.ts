import { randomBytes, scrypt, timingSafeEqual, createHash } from "crypto";
import jwt from "jsonwebtoken";
import { promisify } from "util";
import { findAppPermission, findPermission, getUserByEmail, getUserByUsername } from "./db.js";
import { logger } from "./logger.js";
import type { NextFunction, Request, Response } from "express";
import type { AppPermissionAction, PermissionResource, UserRole } from "./db.js";

const scryptAsync = promisify(scrypt);

const DEFAULT_JWT_SECRET = "docklight-dev-secret-change-in-production";
const NODE_ENV = process.env.NODE_ENV ?? "";
const IS_DEV_OR_TEST = NODE_ENV === "development" || NODE_ENV === "test";

// Explicit production safety check - fail closed if JWT_SECRET is not set and not in dev/test
if (!IS_DEV_OR_TEST && !process.env.JWT_SECRET) {
	const error =
		"JWT_SECRET environment variable is REQUIRED in non-development environments. " +
		"Add it to your environment: export JWT_SECRET=$(openssl rand -base64 32)";
	logger.error(error);
	throw new Error(error);
}

export const USES_DEFAULT_JWT_SECRET = !process.env.JWT_SECRET;
const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_JWT_SECRET;

export interface JWTPayload {
	authenticated: boolean;
	userId?: number;
	username?: string;
	role?: UserRole;
	twoFactorAuthenticated?: boolean;
	iat?: number;
	exp?: number;
}

// Augment Express Request to carry decoded JWT user info
declare global {
	// eslint-disable-next-line @typescript-eslint/no-namespace
	namespace Express {
		interface Request {
			user?: JWTPayload;
		}
	}
}

export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16).toString("hex");
	const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
	return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
	try {
		const [salt, key] = hash.split(":");
		if (!salt || !key) return false;
		const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
		const keyBuffer = Buffer.from(key, "hex");
		if (derivedKey.length !== keyBuffer.length) return false;
		return timingSafeEqual(derivedKey, keyBuffer);
	} catch {
		return false;
	}
}

export function generateToken(
	user?: {
		id: number;
		username: string;
		role: UserRole;
		twoFactorAuthenticated?: boolean;
	} | null
): string {
	const payload: JWTPayload = { authenticated: true };
	if (user) {
		payload.userId = user.id;
		payload.username = user.username;
		payload.role = user.role;
		payload.twoFactorAuthenticated = user.twoFactorAuthenticated ?? false;
	}
	return jwt.sign(payload, JWT_SECRET, { expiresIn: "24h" });
}

export function verifyToken(token: string): JWTPayload | null {
	try {
		return jwt.verify(token, JWT_SECRET) as JWTPayload;
	} catch (_error) {
		return null;
	}
}

export function hashResetToken(token: string): string {
	return createHash("sha256").update(token).digest("hex");
}

export async function login(
	username: string,
	password: string
): Promise<{ id: number; username: string; role: UserRole } | null> {
	const user = getUserByUsername(username) ?? getUserByEmail(username.trim().toLowerCase());
	if (!user) return null;

	const valid = await verifyPassword(password, user.password_hash);
	if (!valid) return null;

	return { id: user.id, username: user.username, role: user.role };
}

export function setAuthCookie(
	res: Response,
	user?: {
		id: number;
		username: string;
		role: UserRole;
		twoFactorAuthenticated?: boolean;
	} | null
): void {
	const token = generateToken(user);
	res.cookie("session", token, {
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "strict",
		maxAge: 24 * 60 * 60 * 1000,
	});
}

export function clearAuthCookie(res: Response): void {
	res.clearCookie("session");
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
	const token = req.cookies.session;

	if (!token) {
		res.status(401).json({ error: "Unauthorized" });
		return;
	}

	const payload = verifyToken(token);
	if (!payload?.authenticated) {
		res.status(401).json({ error: "Unauthorized" });
		return;
	}

	req.user = payload;
	next();
}

/**
 * Returns a middleware that only allows users with one of the specified roles.
 */
export function requireRole(
	...roles: UserRole[]
): (req: Request, res: Response, next: NextFunction) => void {
	return (req: Request, res: Response, next: NextFunction) => {
		const user = req.user;
		if (!user?.role) {
			res.status(401).json({ error: "Unauthorized" });
			return;
		}
		if (!roles.includes(user.role)) {
			res.status(403).json({ error: "Forbidden" });
			return;
		}
		next();
	};
}

export const requireAdmin = requireRole("admin");
export const requireOperator = requireRole("admin", "operator");

export function canAccessResource(
	user: JWTPayload | undefined,
	resource: PermissionResource,
	action: AppPermissionAction,
	scope: string | null,
	fallbackRoles: UserRole[]
): boolean {
	if (!user?.role || user.userId === undefined) return false;
	if (user.role === "admin") return true;
	const permission = findPermission(user.userId, resource, action, scope);
	return permission === "allow" || (permission === null && fallbackRoles.includes(user.role));
}

export function requireResourcePermission(
	resource: PermissionResource,
	action: AppPermissionAction,
	getScope: (req: Request) => string | null,
	fallbackRoles: UserRole[]
): (req: Request, res: Response, next: NextFunction) => void {
	return (req, res, next): void => {
		if (!req.user?.role || req.user.userId === undefined) {
			res.status(401).json({ error: "Unauthorized" });
			return;
		}
		if (!canAccessResource(req.user, resource, action, getScope(req), fallbackRoles)) {
			res.status(403).json({ error: "Forbidden" });
			return;
		}
		next();
	};
}

export function requireAppPermission(
	action: AppPermissionAction,
	getScope: (req: Request) => string | null,
	fallbackRoles: UserRole[] = ["admin", "operator"]
): (req: Request, res: Response, next: NextFunction) => void {
	return (req: Request, res: Response, next: NextFunction) => {
		const user = req.user;
		if (user?.userId === undefined || !user.role) {
			res.status(401).json({ error: "Unauthorized" });
			return;
		}
		if (user.role === "admin") {
			next();
			return;
		}

		if (canAccessApp(user.userId, user.role, action, getScope(req), fallbackRoles)) {
			next();
			return;
		}

		res.status(403).json({ error: "Forbidden" });
	};
}

export function canAccessApp(
	userId: number,
	role: UserRole,
	action: AppPermissionAction,
	scope: string | null,
	fallbackRoles: UserRole[] = ["admin", "operator"]
): boolean {
	if (role === "admin") return true;
	const permission = findAppPermission(userId, action, scope);
	return permission === "allow" || (permission === null && fallbackRoles.includes(role));
}

export const getAppScope = (req: Request): string | null => {
	const value = req.params.name;
	return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
};

export function requireScopedAppPermission(req: Request, res: Response, next: NextFunction): void {
	const scope = getAppScope(req);
	if (scope === "port-conflicts") {
		next();
		return;
	}

	const deletesApp = req.method === "DELETE" && (req.path === "/" || req.path === "");
	const action: AppPermissionAction =
		req.method === "GET" ? "read" : deletesApp ? "delete" : "update";
	const fallbackRoles: UserRole[] =
		action === "read" ? ["admin", "operator", "viewer"] : ["admin", "operator"];
	requireAppPermission(action, getAppScope, fallbackRoles)(req, res, next);
}
