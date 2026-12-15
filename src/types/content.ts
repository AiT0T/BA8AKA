export type RadioAccent = "amber" | "phosphor" | "cobalt";

export interface SocialLink {
  id: string;
  name: string;
  url: string;
  handle?: string;
}

export interface SiteConfig {
  title: string;
  callsign: string;
  zoneLabel: string;
  headline: string;
  subtitle: string;
  description: string;
  githubUsername: string;
  createdAt: string; // ISO date string
  visitCount: number;
  likeCount: number;
  icp?: string;
  author: {
    name: string;
    avatar?: string;
    bio: string;
    description?: string;
    location: string;
    email?: string;
  };
  qrcodes: {
    wechat?: string;
    appreciation?: string;
    officialAccount?: string;
  };
  socialLinks: SocialLink[];
  seo: {
    keywords: string[];
    description: string;
  };
}

export interface ArticleCategory {
  id: string;
  name: string;
  order: number;
  description?: string;
  createdAt: string;
}

export interface Article {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  tags: string[];
  cover?: string;
  externalUrl?: string;
  sourceType?: string;
  isAdminOnly?: boolean;
  status: "published" | "draft";
  views: number;
  likes: number;
  readTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface Inspiration {
  id: string;
  title: string;
  content: string;
  tags: string[];
  images: string[];
  links: { title: string; url: string }[];
  bilibili?: {
    bvid: string;
    title?: string;
    cover?: string;
    page?: number;
  };
  likes: number;
  views: number;
  status: "published" | "draft";
  createdAt: string;
  updatedAt: string;
}

export interface PhotoExif {
  camera?: string;
  lens?: string;
  focalLength?: string;
  aperture?: string;
  shutterSpeed?: string;
  iso?: string;
  takenAt?: string;
}

export interface PhotoToneAnalysis {
  type: string;
  notation: string;
  low: number; // percentage 0-100
  mid: number;
  high: number;
  histogram: number[]; // 16 bins normalized 0-100
}

export interface Photo {
  id: string;
  title: string;
  src: string;
  mediaType?: "image" | "video";
  location: string;
  date: string;
  palette?: [string, string, string];
  exif?: PhotoExif;
  tone?: PhotoToneAnalysis;
  createdAt: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  type: "project" | "demo";
  status: "completed" | "in-progress" | "planned";
  description: string;
  url?: string;
  github?: string;
  cover?: string;
  images?: string[];
  highlights?: string[];
  tags: string[];
  featured?: boolean;
  createdAt: string;
}

export interface StackItem {
  id: string;
  name: string;
  role: string;
  category: string;
  url?: string;
}

export interface TravelRecord {
  id: string;
  title: string;
  destination: string;
  date: string;
  weather?: string;
  transportation?: string;
  companions?: string;
  cost?: number;
  rating: number;
  description: string;
  images: string[];
  videos?: { url: string; title?: string; thumbnail?: string }[];
  tags: string[];
  isAdminOnly?: boolean;
  createdAt: string;
}

export interface FitnessRecord {
  id: string;
  title: string;
  date: string;
  distanceKm?: number;
  durationMin?: number;
  type: string;
  description: string;
  images: string[];
  videos?: { url: string; title?: string; thumbnail?: string }[];
  isAdminOnly?: boolean;
  createdAt: string;
}

export interface WorkspaceItem {
  id: string;
  category: string;
  name: string;
  specs: string;
  link?: string;
  note?: string;
}

export interface TimelineEvent {
  id: string;
  year: number;
  month: number;
  day?: number;
  title: string;
  location?: string;
  description: string;
  imageUrl?: string;
  link?: string;
  isAdminOnly?: boolean;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  category: string;
  description: string;
  createdAt: string;
}

export interface FriendItem {
  id: string;
  name: string;
  role: string;
  description: string;
  url: string;
  avatar?: string;
  tag?: string;
  isApproved: boolean;
  createdAt: string;
}

export interface TodoItem {
  id: string;
  title: string;
  description?: string;
  status: "todo" | "in-progress" | "done";
  priority: "low" | "medium" | "high";
  dueDate?: string;
  createdAt: string;
}

export interface RequirementItem {
  id: string;
  projectName: string;
  title: string;
  status: "idea" | "planned" | "building" | "shipped";
  notes: string;
  createdAt: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
  url: string;
  downloadName: string;
  fileExt: string;
  sizeLabel?: string;
  version?: string;
  source?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionMap {
  site: SiteConfig;
  articleCategories: ArticleCategory[];
  articles: Article[];
  inspirations: Inspiration[];
  photos: Photo[];
  projects: ProjectItem[];
  stacks: StackItem[];
  travels: TravelRecord[];
  fitness: FitnessRecord[];
  workspace: WorkspaceItem[];
  timeline: TimelineEvent[];
  bookmarks: BookmarkItem[];
  friends: FriendItem[];
  resources: ResourceItem[];
  todos: TodoItem[];
  requirements: RequirementItem[];
}

export type CollectionName = keyof CollectionMap;
