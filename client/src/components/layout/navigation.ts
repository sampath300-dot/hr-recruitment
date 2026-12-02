import {
  Briefcase,
  LayoutDashboard,
  ScanSearch,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

export const navigation: NavItem[] = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard },
  { label: "Jobs", to: "/jobs", icon: Briefcase },
  { label: "Candidates", to: "/candidates", icon: Users },
  { label: "Resume Screening", to: "/screening", icon: ScanSearch },
  { label: "Settings", to: "/settings", icon: Settings },
];
