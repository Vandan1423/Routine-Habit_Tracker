import {
    ArchivePage,
    ExpensesPage,
    GoalsPage,
    HistoryPage,
    InsightsPage,
    ItemPage,
    PlanPage,
    SettingsPage,
    TodayPage,
    TodoPage,
    TrashPage,
    WeekPage,
} from "../../routes/pages";
import { ARCHIVE_PATH, GOALS_PATH, TODO_PATH, TRASH_PATH, WEEK_PATH } from "../../lib/places";

// Keep the individual paths for saved links, keyboard shortcuts and Jump to.
// Each section is a single destination in the main navigation.
export const DASHBOARD = [
    { id: "today", label: "Today", path: "/today", icon: "today", key: "t", preload: TodayPage.preload },
    {
        id: "plan", label: "Plan", path: "/plan", icon: "plan", key: "p",
        preload: () => { PlanPage.preload(); ItemPage.preload(); },
    },
    { id: "week", label: "Week", path: WEEK_PATH, icon: "calendar", key: "w", preload: WeekPage.preload },
    { id: "insights", label: "Insights", path: "/insights", icon: "insights", key: "i", preload: InsightsPage.preload },
    { id: "history", label: "History", path: "/history", icon: "history", key: "h", preload: HistoryPage.preload },
    { id: "archive", label: "Archive", path: ARCHIVE_PATH, icon: "archive", key: "a", preload: ArchivePage.preload },
];

export const TASKS = [
    { id: "goals", label: "Goals", path: GOALS_PATH, icon: "goal", key: "g", preload: GoalsPage.preload },
    { id: "todo", label: "To-do", path: TODO_PATH, icon: "todo", key: "d", preload: TodoPage.preload },
];

export const MORE = [
    { id: "profile", label: "Profile", path: "/profile", icon: "user", key: "u", preload: SettingsPage.preload },
    { id: "trash", label: "Trash", path: TRASH_PATH, icon: "trash", key: "r", preload: TrashPage.preload },
    { id: "settings", label: "Settings", path: "/settings", icon: "settings", key: "s", preload: SettingsPage.preload },
];

const expenses = { id: "expenses", label: "Expenses", path: "/expenses", icon: "expenses", key: "e", preload: ExpensesPage.preload };
export const DESTINATIONS = [...DASHBOARD, expenses, ...TASKS, ...MORE];
export const MAIN = [
    { ...DASHBOARD[0], label: "Dashboard", icon: "dashboard", tabs: DASHBOARD },
    expenses,
    { ...TASKS[0], label: "Goals & To-do", tabs: TASKS },
];
export const mainFor = (pathname) => {
    const current = destinationFor(pathname);
    return MAIN.find((item) => item === current || item.tabs?.includes(current));
};

export const HOME_PATH = "/today";

const isUnder = (pathname, path) => pathname === path || pathname.startsWith(`${path}/`);

// The destination an address belongs to, if any
export const destinationFor = (pathname) =>
    DESTINATIONS.find((destination) => isUnder(pathname, destination.path));

// Addresses that are shown on their own, with no navigation around them
// Only for a visitor who is not signed in; anyone signed in is sent on from them
const SIGNED_OUT_PATHS = ["/login", "/signup"];
// Pages that read nothing of the account: a link from an email, the privacy note
const OPEN_PATHS = ["/forgot-password", "/reset-password", "/verify-email", "/privacy"];
const STANDALONE_PATHS = [...SIGNED_OUT_PATHS, ...OPEN_PATHS, "/dev"];

const isAmong = (paths, pathname) => paths.some((path) => isUnder(pathname, path));

export const isStandalonePath = (pathname) => isAmong(STANDALONE_PATHS, pathname);

/**
 * Whether the page at an address has to wait for the session check (see AuthProvider).
 * An open page never does. The sign-in and sign-up forms wait only when this browser holds a session
 * from last time, which the check will most likely confirm and send onward; with none held there is
 * almost never one to find, so the form is shown at once and the visitor can start typing while the
 * server, which may have been asleep, answers.
 */
export const needsSession = (pathname, signedIn) => {
    if (isAmong(OPEN_PATHS, pathname)) return false;
    if (isAmong(SIGNED_OUT_PATHS, pathname)) return signedIn;
    return true;
};

// The addresses from before the redesign, and where each one leads now
export const OLD_PATHS = [
    ["/dashboard", "/today"],
    ["/routine", "/plan"],
    ["/habits", "/plan"],
    // The two halves Plan had while it was being rebuilt
    ["/plan/routines", "/plan"],
    ["/plan/habits", "/plan"],
    ["/progress", "/insights"],
];
