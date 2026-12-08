import z from "zod";

export const zodValidationUserEnum = z.enum([
    'SUPER_ADMIN',
    'ADMIN',
    'EDITOR',
    'VIEWER',
]);