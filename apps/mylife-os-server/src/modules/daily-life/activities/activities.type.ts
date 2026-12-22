// Activity DTOs. Timestamps are ISO strings.

export interface ActivityDto {
    id: string;
    categoryId: string | null;
    title: string;
    description: string | null;
    location: string | null;
    startAt: string;
    endAt: string | null;
    isAllDay: boolean;
    isCompleted: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ActivityCategoryDto {
    id: string;
    name: string;
    icon: string | null;
    /** A theme token name (see ACTIVITY_CATEGORY_COLORS), or null. */
    color: string | null;
    sortOrder: number;
    isActive: boolean;
}
