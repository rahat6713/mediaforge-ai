import {
  Bot,
  Box,
  Clock3,
  Folder,
  Gauge,
  Image,
  LayoutDashboard,
  Library,
  Plug,
  Settings,
  Sparkles,
  Subtitles,
  Video,
  Waves,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export interface NavigationItem {
  label: string;
  to: string;
  icon: LucideIcon;
  shortcut?: string;
}

export interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

export const navigationGroups: NavigationGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
      { label: "Projects", to: "/projects", icon: Folder },
      { label: "Media Library", to: "/media", icon: Library },
    ],
  },
  {
    label: "Create",
    items: [
      { label: "AI Studio", to: "/studio", icon: Sparkles },
      { label: "Video", to: "/video", icon: Video },
      { label: "Image", to: "/image", icon: Image },
      { label: "Audio", to: "/audio", icon: Waves },
      { label: "Animation", to: "/animation", icon: Box },
      { label: "Subtitles", to: "/subtitles", icon: Subtitles },
    ],
  },
  {
    label: "Automation",
    items: [
      { label: "Workflows", to: "/workflows", icon: Workflow },
      { label: "AI Agents", to: "/agents", icon: Bot },
      { label: "Plugins", to: "/plugins", icon: Plug },
    ],
  },
  {
    label: "Management",
    items: [
      { label: "Job History", to: "/jobs", icon: Clock3 },
      { label: "Usage & Cost", to: "/usage", icon: Gauge },
      { label: "Settings", to: "/settings", icon: Settings },
    ],
  },
];

export const profileFixture = {
  name: "Rahat Ali",
  firstName: "Rahat",
  initials: "RA",
};
