import type { Route } from "next";
import type { ReactNode } from "react";
import type { Permission } from "@workspace/shared/schema/auth";
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  Target,
  Repeat,
  GraduationCap,
  Wallet,
  ArrowLeftRight,
  Tags,
  PiggyBank,
  CreditCard,
  ChartNoAxesCombined,
  UserRound,
  Settings,
  Database,
  History,
  Trash2,
  Music,
  Music2,
  AudioLines,
  ListMusic,
  Disc3,
  User2,
  MessagesSquare,
  MessageCircle,
  Users,
  BookUser,
  CalendarSync,
  Images,
} from "lucide-react";

export interface NavLink {
  title: string;
  subject?: string;
  label?: string;
  href: Route;
  icon: ReactNode;
  /** Shown only to roles with this permission (the backend checks it again). */
  permission?: Permission;
}

export interface IResources extends NavLink {
  sub?: NavLink[];
}

export const resources: IResources[] = [
  // 1. Overview
  {
    title: "nav.dashboard",
    subject: "dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard size={18} />,
  },

  // 2. Admin: user management
  {
    title: "nav.users",
    subject: "admin-users",
    href: "/admin/users",
    icon: <User2 size={18} />,
    permission: "user:read",
  },

  // 3. Daily Life
  {
    title: "nav.dailyLife",
    subject: "daily-life",
    href: "/daily-life",
    icon: <CalendarDays size={18} />,
    sub: [
      {
        title: "nav.dailyActivities",
        subject: "activities",
        href: "/daily-life/activities",
        icon: <CalendarDays size={18} />,
      },
      {
        title: "nav.dailyJournal",
        subject: "journal",
        href: "/daily-life/journal",
        icon: <BookOpen size={18} />,
      },
    ],
  },

  // 4. Personal Growth
  {
    title: "nav.personalGrowth",
    subject: "personal-growth",
    href: "/personal-growth",
    icon: <Target size={18} />,
    sub: [
      {
        title: "nav.goals",
        subject: "goals",
        href: "/personal-growth/goals",
        icon: <Target size={18} />,
      },
      {
        title: "nav.habits",
        subject: "habits",
        href: "/personal-growth/habits",
        icon: <Repeat size={18} />,
      },
      {
        title: "nav.learning",
        subject: "learning",
        href: "/personal-growth/learning",
        icon: <GraduationCap size={18} />,
      },
    ],
  },

  // 5. Music & Library
  {
    title: "nav.musicLibraryGroup",
    subject: "music",
    href: "/music",
    icon: <Music size={18} />,
    sub: [
      {
        title: "nav.musicLibrary",
        subject: "music-library",
        href: "/music/library",
        icon: <Disc3 size={18} />,
      },
      {
        title: "nav.mySongs",
        subject: "songs",
        href: "/music/songs",
        icon: <Music2 size={18} />,
      },
      {
        title: "nav.uploadAudio",
        subject: "upload-audio",
        href: "/music/upload",
        icon: <AudioLines size={18} />,
      },
      {
        title: "nav.playlists",
        subject: "playlists",
        href: "/music/playlists",
        icon: <ListMusic size={18} />,
      },
      {
        title: "nav.songVersions",
        subject: "song-versions",
        href: "/music/versions",
        icon: <History size={18} />,
      },
      {
        title: "nav.listeningHistory",
        subject: "listening-history",
        href: "/music/history",
        icon: <History size={18} />,
      },
    ],
  },

  // 6. Finance
  {
    title: "nav.finance",
    subject: "finance",
    href: "/finance",
    icon: <Wallet size={18} />,
    sub: [
      {
        title: "nav.financeOverview",
        subject: "finance-overview",
        href: "/finance/overview",
        icon: <ChartNoAxesCombined size={18} />,
      },
      {
        title: "nav.transactions",
        subject: "transactions",
        href: "/finance/transactions",
        icon: <ArrowLeftRight size={18} />,
      },
      {
        title: "nav.accounts",
        subject: "accounts",
        href: "/finance/accounts",
        icon: <Wallet size={18} />,
      },
      {
        title: "nav.categories",
        subject: "categories",
        href: "/finance/categories",
        icon: <Tags size={18} />,
      },
      {
        title: "nav.budgets",
        subject: "budgets",
        href: "/finance/budgets",
        icon: <ChartNoAxesCombined size={18} />,
      },
      {
        title: "nav.savings",
        subject: "savings",
        href: "/finance/savings",
        icon: <PiggyBank size={18} />,
      },
      {
        title: "nav.recurring",
        subject: "recurring",
        href: "/finance/recurring",
        icon: <CalendarSync size={18} />,
      },
      {
        title: "nav.debts",
        subject: "debts",
        href: "/finance/debts",
        icon: <CreditCard size={18} />,
      },
      {
        title: "nav.contacts",
        subject: "contacts",
        href: "/finance/contacts",
        icon: <BookUser size={18} />,
      },
    ],
  },

  // 7. Gallery
  {
    title: "nav.gallery",
    subject: "gallery",
    href: "/gallery",
    icon: <Images size={18} />,
  },

  // 8. Chat
  {
    title: "nav.chat",
    subject: "chat",
    href: "/chat",
    icon: <MessagesSquare size={18} />,
    sub: [
      {
        title: "nav.chatConversations",
        subject: "conversations",
        href: "/chat/conversations",
        icon: <MessageCircle size={18} />,
      },
      {
        title: "nav.chatFriends",
        subject: "friends",
        href: "/chat/friends",
        icon: <Users size={18} />,
      },
    ],
  },

  // 9. Reports
  {
    title: "nav.reports",
    subject: "reports",
    href: "/reports",
    icon: <ChartNoAxesCombined size={18} />,
  },

  // 10. Settings
  {
    title: "nav.settings",
    subject: "settings",
    href: "/settings",
    icon: <Settings size={18} />,
    sub: [
      {
        title: "nav.personalProfile",
        subject: "profile",
        href: "/settings/profile",
        icon: <UserRound size={18} />,
      },
      {
        title: "nav.preferences",
        subject: "preferences",
        href: "/settings/preferences",
        icon: <Settings size={18} />,
      },
      {
        title: "nav.activityHistory",
        subject: "activity-history",
        href: "/settings/activity-history",
        icon: <History size={18} />,
      },
      {
        title: "nav.trash",
        subject: "trash",
        href: "/settings/trash",
        icon: <Trash2 size={18} />,
      },
      {
        title: "nav.dataBackup",
        subject: "backup",
        href: "/settings/backup",
        icon: <Database size={18} />,
      },
    ],
  },
];

/** The name of a page in the menu, as a key of `layout/sidebar`; undefined for a page that is not in it. */
export const pageTitleKey = (path: string): string | undefined =>
  resources.flatMap((item): NavLink[] => [item, ...(item.sub ?? [])]).find(({ href }) => href === path)?.title;
