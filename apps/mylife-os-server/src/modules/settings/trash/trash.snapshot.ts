import SuperJSON, { type SuperJSONResult } from "superjson";
import { Prisma } from "@/server/generated/client";

// How the deleted rows are written to and read from a trash item.

/**
 * Bump when a snapshot shape changes, and teach readSnapshot to read the older shape.
 * 1: finance amounts were BigInt. 2: they are Decimal.
 */
export const SNAPSHOT_VERSION = 2;

const READABLE_VERSIONS = [1, SNAPSHOT_VERSION];

// Its own instance: the API transformer must not learn about Decimal.
const serializer = new SuperJSON();
serializer.registerCustom<Prisma.Decimal, string>(
    {
        isApplicable: (value): value is Prisma.Decimal => Prisma.Decimal.isDecimal(value),
        serialize: (value) => value.toFixed(),
        deserialize: (value) => new Prisma.Decimal(value),
    },
    "decimal"
);

/** The columns that changed from BigInt to Decimal. Other BigInt columns (file sizes) stay as they are. */
const AMOUNT_KEYS = new Set([
    "amount",
    "toAmount",
    "totalBillAmount",
    "openingBalance",
    "plannedAmount",
    "principalAmount",
    "targetAmount",
]);

const amountsToDecimal = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(amountsToDecimal);
    if (value === null || typeof value !== "object" || value instanceof Date) return value;
    return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
            key,
            typeof item === "bigint" && AMOUNT_KEYS.has(key) ? new Prisma.Decimal(item.toString()) : amountsToDecimal(item),
        ])
    );
};

export const writeSnapshot = (snapshot: unknown): Prisma.InputJsonValue =>
    serializer.serialize(snapshot) as unknown as Prisma.InputJsonValue;

export const canReadSnapshot = (version: number): boolean => READABLE_VERSIONS.includes(version);

/** The rows of a trash item in today's shape. */
export const readSnapshot = (stored: Prisma.JsonValue, version: number): unknown => {
    const snapshot = serializer.deserialize(stored as unknown as SuperJSONResult);
    return version === 1 ? amountsToDecimal(snapshot) : snapshot;
};
