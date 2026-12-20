export type ResourceDomain =
  | "web_app"
  | "website"
  | "software_project"
  | "browser_game"
  | "pc_game"
  | "online_course"
  | "learning_resource"
  | "social_account"
  | "dev_tool"
  | "productivity_tool"
  | "bookmark"
  | "digital_resource";

export type AllDomain = ResourceDomain | "task_goal";

export interface DomainMetaInfo {
  id: AllDomain;
  label: string;
  shortLabel: string;
  description: string;
  hub: "overview" | "launchpad" | "projects" | "arcade" | "academy" | "social" | "tasks" | "resources";
  accent: string;
}

export const DOMAIN_CATALOG: DomainMetaInfo[] = [
  { id: "web_app", label: "Web Applications", shortLabel: "Web Apps", description: "Interactive SaaS & web tools", hub: "launchpad", accent: "#6C8CFF" },
  { id: "website", label: "Websites", shortLabel: "Websites", description: "Reference portals & live sites", hub: "launchpad", accent: "#63D9E8" },
  { id: "dev_tool", label: "Development Tools", shortLabel: "Dev Tools", description: "CLIs, consoles, APIs & infra", hub: "launchpad", accent: "#8B6CFF" },
  { id: "productivity_tool", label: "Productivity Tools", shortLabel: "Productivity", description: "Notes, calendars, workflows", hub: "launchpad", accent: "#6C8CFF" },
  { id: "bookmark", label: "Important Bookmarks", shortLabel: "Bookmarks", description: "High-value links & saved pages", hub: "launchpad", accent: "#63D9E8" },
  { id: "software_project", label: "Software Projects", shortLabel: "Projects", description: "Active repos, builds & local codebases", hub: "projects", accent: "#6C8CFF" },
  { id: "browser_game", label: "Browser Games", shortLabel: "Browser Games", description: "Instant web-based games", hub: "arcade", accent: "#63D9E8" },
  { id: "pc_game", label: "PC Games", shortLabel: "PC Games", description: "Installed desktop & Steam library", hub: "arcade", accent: "#8B6CFF" },
  { id: "online_course", label: "Online Courses", shortLabel: "Courses", description: "Structured courses & cohorts", hub: "academy", accent: "#6C8CFF" },
  { id: "learning_resource", label: "Learning Resources", shortLabel: "Learning", description: "Docs, papers, videos & guides", hub: "academy", accent: "#63D9E8" },
  { id: "social_account", label: "Social Accounts", shortLabel: "Social", description: "Creator, dev & community profiles", hub: "social", accent: "#8B6CFF" },
  { id: "task_goal", label: "Tasks & Goals", shortLabel: "Tasks & Goals", description: "Action items, sprints & milestones", hub: "tasks", accent: "#6C8CFF" },
  { id: "digital_resource", label: "Digital Resources", shortLabel: "Resources", description: "Assets, UI kits, prompts & files", hub: "resources", accent: "#63D9E8" },
];

export interface ResourceMetadata {
  // Software projects
  repoUrl?: string;
  stack?: string[];
  progress?: number;
  devPort?: number;
  // Games
  platform?: string;
  genre?: string;
  playtimeHours?: number;
  embeddable?: boolean;
  // Courses & Learning
  provider?: string;
  instructor?: string;
  lessonsCompleted?: number;
  lessonsTotal?: number;
  resourceFormat?: string;
  // Social
  handle?: string;
  twoFactorEnabled?: boolean;
  audience?: string;
  // Digital Resources
  assetType?: string;
  snippet?: string;
  fileSizeLabel?: string;
  // General
  environment?: string;
  imageUrl?: string;
  publishedBy?: string;
}

export interface ResourceItem {
  id: string;
  domain: ResourceDomain;
  title: string;
  subtitle: string;
  url: string;
  localPath: string;
  launchUri: string;
  status: "active" | "in_progress" | "paused" | "completed" | "archived";
  isPinned: boolean;
  isFavorite: boolean;
  tags: string[];
  notes: string;
  accentColor: string;
  launchCount: number;
  lastOpenedAt: string | null;
  metadata: ResourceMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: "inbox" | "in_progress" | "blocked" | "done";
  priority: "P1" | "P2" | "P3";
  dueDate: string | null;
  goalId: string | null;
  resourceId: string | null;
  tags: string[];
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GoalItem {
  id: string;
  title: string;
  category: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline: string | null;
  status: "active" | "completed" | "paused";
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  eventType: "launch" | "create" | "update" | "task_done" | "focus" | "vault_unlock" | "course_progress";
  domain: AllDomain | "system";
  title: string;
  durationMinutes: number;
  createdAt: string;
}

export interface FocusSession {
  id: string;
  label: string;
  durationMinutes: number;
  mode: "deep_work" | "pomodoro" | "sprint";
  taskId: string | null;
  completedAt: string;
}

export interface VaultItemSummary {
  id: string;
  label: string;
  category: "api_key" | "social_recovery" | "ssh_note" | "license" | "credential";
  username: string;
  resourceId: string | null;
  updatedAt: string;
}

export interface VaultItemDecrypted extends VaultItemSummary {
  secretValue: string;
  notes: string;
}

export interface WorkspaceSettings {
  displayName: string;
  workspaceTitle: string;
  tagline: string;
  accentPreset: "electric" | "violet" | "cyan";
  density: "comfortable" | "compact";
  backdrop3d: boolean;
  bootAnimation: boolean;
  localLauncherEnabled: boolean;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  lastUsedAt: string | null;
  createdAt: string;
  revokedAt: string | null;
}

export interface SecurityAuditRecord {
  id: string;
  actor: string;
  action: string;
  severity: "info" | "warn" | "security";
  target: string;
  details: string;
  createdAt: string;
}

export interface FeatureFlagRecord {
  key: string;
  enabled: boolean;
  description: string;
  updatedAt: string;
}

export interface BackupRecord {
  filename: string;
  sizeBytes: number;
  createdAt: string;
}

export type CalendarCategory = "focus" | "deadline" | "meeting" | "learning" | "personal";

export interface CalendarEventItem {
  id: string;
  title: string;
  description: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  category: CalendarCategory;
  linkedId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUserProfile {
  id: string;
  email: string;
  role: "owner" | "member" | "viewer";
  displayName: string;
  timezone: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface ProjectMilestoneItem {
  id: string;
  projectId: string;
  title: string;
  dueDate: string | null;
  completed: boolean;
  createdAt: string;
}

export interface BookmarkFolderItem {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: "info" | "security" | "reminder";
  readAt: string | null;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalResources: number;
  totalLaunches: number;
  totalFocusMinutes: number;
  completedTasks: number;
  activeTasks: number;
  activeGoals: number;
  avgCourseProgress: number;
  domainBreakdown: Array<{ domain: ResourceDomain; label: string; count: number; launches: number }>;
  weeklyActivity: Array<{ day: string; launches: number; focusMinutes: number; tasksDone: number }>;
  topLaunched: ResourceItem[];
}
