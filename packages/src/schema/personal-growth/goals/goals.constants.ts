// Plain values for goal validation. Enum values mirror `enum GoalStatus` in schema.prisma.

export const GOAL_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
export type GoalStatusValue = (typeof GOAL_STATUSES)[number];

export const GOAL_TITLE_MAX_LENGTH = 150;
export const GOAL_NOTE_MAX_LENGTH = 300;
export const GOAL_PROGRESS_MIN = 0;
export const GOAL_PROGRESS_MAX = 100;
/** Step used by the progress sliders. */
export const GOAL_PROGRESS_STEP = 5;
