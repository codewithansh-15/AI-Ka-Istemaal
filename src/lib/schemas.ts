import { z } from "zod";
import { validateLaunchUri, validateLocalPath, validateSafeUrl } from "./validation";

export const ResourceDomainSchema = z.enum([
  "web_app",
  "website",
  "software_project",
  "browser_game",
  "pc_game",
  "online_course",
  "learning_resource",
  "social_account",
  "dev_tool",
  "productivity_tool",
  "bookmark",
  "digital_resource",
]);

export const ResourceStatusSchema = z.enum(["active", "in_progress", "paused", "completed", "archived"]);

export const CreateResourceSchema = z.object({
  domain: ResourceDomainSchema,
  title: z.string().trim().min(1, "Title is required.").max(160),
  subtitle: z.string().trim().max(280).optional().default(""),
  url: z
    .string()
    .optional()
    .default("")
    .transform((v) => validateSafeUrl(v, true)),
  localPath: z
    .string()
    .optional()
    .default("")
    .transform((v) => validateLocalPath(v)),
  launchUri: z
    .string()
    .optional()
    .default("")
    .transform((v) => validateLaunchUri(v)),
  status: ResourceStatusSchema.optional().default("active"),
  isPinned: z.boolean().optional().default(false),
  isFavorite: z.boolean().optional().default(false),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).optional().default([]),
  notes: z.string().trim().max(4000).optional().default(""),
  accentColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional()
    .default("#6C8CFF"),
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
});

export const CreateCalendarEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(160),
  description: z.string().trim().max(500).optional().default(""),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD."),
  startTime: z.string().trim().max(10).optional().default("09:00"),
  endTime: z.string().trim().max(10).optional().default("10:00"),
  category: z.enum(["focus", "deadline", "meeting", "learning", "personal"]).optional().default("focus"),
  linkedId: z.string().nullable().optional().default(null),
});

export const AuthRegisterSchema = z.object({
  action: z.literal("register"),
  email: z.string().trim().email("Valid email address required."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
  displayName: z.string().trim().min(1).max(80).optional(),
  timezone: z.string().trim().max(64).optional(),
});

export const AuthLoginSchema = z.object({
  action: z.literal("login"),
  email: z.string().trim().email("Valid email address required."),
  password: z.string().min(1, "Password is required.").max(128),
});

export const AuthTokenRequestSchema = z.object({
  action: z.enum(["request_magic_link", "request_password_reset"]),
  email: z.string().trim().email("Valid email address required."),
});

export const AuthMagicVerifySchema = z.object({
  action: z.literal("verify_magic_link"),
  token: z.string().trim().min(16),
});

export const AuthPasswordResetSchema = z.object({
  action: z.literal("reset_password"),
  token: z.string().trim().min(16),
  newPassword: z.string().min(8, "New password must be at least 8 characters.").max(128),
});
