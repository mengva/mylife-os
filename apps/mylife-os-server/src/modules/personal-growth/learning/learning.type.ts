// Learning-record DTOs. `learnedAt` is "YYYY-MM-DD".

export interface LearningRecordDto {
    id: string;
    title: string;
    topic: string | null;
    description: string | null;
    resourceUrl: string | null;
    learnedAt: string;
    durationMinutes: number;
}

export interface LearningListDto {
    items: LearningRecordDto[];
    total: number;
}

export interface LearningOverviewDto {
    stats: {
        totalMinutes: number;
        sessions: number;
        topics: number;
        averageMinutes: number;
    };
    /** Rolling 7-day windows ending today, oldest first. */
    weekly: { start: string; end: string; minutes: number }[];
    /** All-time minutes per topic, largest first. `topic` null = no topic. */
    byTopic: { topic: string | null; minutes: number; sessions: number }[];
}
