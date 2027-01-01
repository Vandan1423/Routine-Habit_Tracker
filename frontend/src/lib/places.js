// Where the newer screens live, and what one screen hands another, as the state of its address, to have
// it open a form on arriving. Kept apart from the screens' own libraries so that the shell, which only
// needs these, does not download the rest with them (see lib/expenseLinks.js for the same idea).

export const TODO_PATH = "/todo";
export const GOALS_PATH = "/goals";
export const TRASH_PATH = "/trash";
export const ARCHIVE_PATH = "/trash?view=archive";
export const WEEK_PATH = "/today/week";

// One week on Week, by its first day ("YYYY-MM-DD")
export const weekPath = (start) => `${WEEK_PATH}/${start}`;

export const NEW_GOAL = { add: "goal" };
