import moment from "moment";

// ==========================================
// Constants & types
// ==========================================

const DEFAULT_DATE_FORMAT = "YYYY/MM/DD";

export const PAGINATION_ELLIPSIS = "...";
export type PaginationItem = number | typeof PAGINATION_ELLIPSIS;

type PlainObject = Record<string, unknown>;

// ==========================================
// Internal utilities
// ==========================================

/** True for `{}` / `Object.create(null)`; false for arrays, Dates, Files, class instances, null. */
const isPlainObject = (value: unknown): value is PlainObject => {
    if (typeof value !== "object" || value === null) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
};

const isPrimitiveLeaf = (value: unknown): value is string | number | boolean =>
    typeof value === "string" || typeof value === "number" || typeof value === "boolean";

/**
 * Walks arrays and plain objects recursively and returns a NEW structure
 * where every leaf value has been passed through `transform`.
 */
const mapLeaves = (value: unknown, transform: (leaf: unknown) => unknown): unknown => {
    if (Array.isArray(value)) {
        return value.map((item) => mapLeaves(item, transform));
    }
    if (isPlainObject(value)) {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [key, mapLeaves(item, transform)]),
        );
    }
    return transform(value);
};

const trimLeaf = (leaf: unknown): unknown =>
    typeof leaf === "string" ? leaf.trim() : leaf;

const clearLeaf = (leaf: unknown): unknown => {
    switch (typeof leaf) {
        case "string":
            return "";
        case "number":
            return 0;
        case "boolean":
            return false;
        default:
            return leaf;
    }
};

/**
 * Keeps the shape of `target` and takes values from `source` wherever
 * both sides have the same kind of value. Everything else stays as in `target`.
 */
const assignMatching = (target: unknown, source: unknown): unknown => {
    if (Array.isArray(target)) {
        if (!Array.isArray(source)) return target;
        return target.map((item, index) => assignMatching(item, source[index]));
    }

    if (isPlainObject(target)) {
        if (!isPlainObject(source)) return target;
        return Object.fromEntries(
            Object.entries(target).map(([key, item]) => [key, assignMatching(item, source[key])]),
        );
    }

    if (isPrimitiveLeaf(target) && typeof source === typeof target) {
        return source;
    }

    return target;
};

// ==========================================
// Helper
// ==========================================

class Helper {
    private constructor() {
        // static-only class: not meant to be instantiated
    }

    /** Deep copy. Keeps Date, Map and Set intact; throws on functions. */
    public static cloneObject<T>(data: T): T {
        return structuredClone(data);
    }

    /** Removes duplicate values, keeping first-seen order. */
    public static uniqueArray<T>(data: readonly T[]): T[] {
        return [...new Set(data)];
    }

    /**
     * Builds a pagination range such as [1, "...", 4, 5, 6, "...", 10].
     * Always shows the first page, the last page, and `delta` pages around `current`.
     */
    public static getPaginationRange(current: number, total: number, delta = 1): PaginationItem[] {
        const range: PaginationItem[] = [];

        for (let page = 1; page <= total; page++) {
            const isEdge = page === 1 || page === total;
            const isNearCurrent = page >= current - delta && page <= current + delta;

            if (isEdge || isNearCurrent) {
                range.push(page);
            } else if (range[range.length - 1] !== PAGINATION_ELLIPSIS) {
                range.push(PAGINATION_ELLIPSIS);
            }
        }

        return range;
    }

    public static formatDate(date: moment.MomentInput, format = DEFAULT_DATE_FORMAT): string {
        return moment(date).format(format);
    }

    /** Returns a copy with every string trimmed (deep). The input is not modified. */
    public static trimObjectValue<T>(value: T): T {
        return mapLeaves(value, trimLeaf) as T;
    }

    /**
     * Returns a copy with strings set to "", numbers to 0 and booleans to false (deep).
     * The input is not modified.
     */
    public static clearObjectValue<T>(value: T): T {
        return mapLeaves(value, clearLeaf) as T;
    }

    /**
     * Returns a copy of `target` filled with values from `source`.
     * The shape of `target` is kept; a value is only taken from `source` when
     * the type matches (string, number or boolean), otherwise `target`'s value stays.
     * Neither argument is modified.
     */
    public static setObjectValue<T>(target: T, source: unknown): T {
        return assignMatching(target, source) as T;
    }
}

export default Helper;