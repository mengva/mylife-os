const CHECK_VIOLATION = "23514";

/** True when the database refused a value because of a CHECK rule. Prisma has no code of its own for it. */
export const isCheckViolation = (error: unknown): boolean => {
    const { meta } = (error ?? {}) as { meta?: { driverAdapterError?: { cause?: { originalCode?: string } } } };
    return meta?.driverAdapterError?.cause?.originalCode === CHECK_VIOLATION;
};
