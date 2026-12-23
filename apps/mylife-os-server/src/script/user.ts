import { prisma } from "../config/config.db";
import { env } from "../config/config.env";
import type { UserRole } from "../generated/client";
import { BcryptHelper } from "../utils/util.bcrypt";

// Dev-only demo accounts, one per role.
// All of them use PASSWORD from .env. The ADMIN and USER emails are made from EMAIL with a
// "+tag" (e.g. you+admin@gmail.com), so their sign-in codes arrive in the same inbox.

interface DemoAccount {
    /** Added to EMAIL as "+tag"; null = EMAIL itself. */
    emailTag: string | null;
    phone: string;
    firstName: string;
    lastName: string;
    englishFirstName: string;
    englishLastName: string;
    role: UserRole;
    countryName: string;
    provinceName: string;
    districtName: string;
    villageName: string;
}

const DEMO_ADDRESS = {
    countryName: "Laos",
    provinceName: "Vientiane Capital",
    districtName: "Xaythany",
    villageName: "Dong Dok",
};

const DEMO_SUPER_ADMIN: DemoAccount = {
    emailTag: null,
    phone: "+8562057364321",
    firstName: "ເມັ່ງວ່າ",
    lastName: "ຈື່ປໍ",
    englishFirstName: "mengva",
    englishLastName: "chuepor",
    role: "SUPER_ADMIN",
    ...DEMO_ADDRESS,
};

const DEMO_ADMIN: DemoAccount = {
    emailTag: "admin",
    phone: "+8562057364322",
    firstName: "ທົດລອງ",
    lastName: "ຜູ້ດູແລລະບົບ",
    englishFirstName: "Demo",
    englishLastName: "Admin",
    role: "ADMIN",
    ...DEMO_ADDRESS,
};

const DEMO_USER: DemoAccount = {
    emailTag: "user",
    phone: "+8562057364323",
    firstName: "ທົດລອງ",
    lastName: "ສະມາຊິກ",
    englishFirstName: "Demo",
    englishLastName: "User",
    role: "USER",
    ...DEMO_ADDRESS,
};

/** "you@gmail.com" + "admin" -> "you+admin@gmail.com" */
const withEmailTag = (email: string, tag: string | null): string => {
    if (!tag) return email;
    const at = email.lastIndexOf("@");
    return at > 0 ? `${email.slice(0, at)}+${tag}${email.slice(at)}` : email;
};

/** Creates one demo account if its email is not used yet; returns the existing or new user. */
const createDemoAccount = async ({ emailTag, ...account }: DemoAccount) => {
    const baseEmail = env("EMAIL");
    const rawPassword = env("PASSWORD");

    if (!baseEmail || !rawPassword) {
        console.error("Missing required environment variables: EMAIL or PASSWORD.");
        return null;
    }

    const email = withEmailTag(baseEmail, emailTag);

    try {
        const existingUser = await prisma.user.findUnique({
            where: { email },
            include: {
                userCredentials: true,
            },
        });

        if (existingUser) {
            console.log(`Demo ${account.role} already exists (${email}).`);
            return existingUser;
        }

        const passwordHash = await BcryptHelper.bcryptHash(rawPassword);

        const createdUser = await prisma.$transaction(async (tx) => {
            return tx.user.create({
                data: {
                    ...account,
                    email,
                    userCredentials: {
                        create: {
                            password: passwordHash,
                        },
                    },
                },
                include: {
                    userCredentials: true,
                },
            });
        });

        console.log(`Demo ${account.role} created successfully (${email}).`);
        return createdUser;
    } catch (error) {
        console.error(`Error creating demo ${account.role}:`, error);
        return null;
    }
};

export const createDemoSuperAdmin = () => createDemoAccount(DEMO_SUPER_ADMIN);
export const createDemoAdmin = () => createDemoAccount(DEMO_ADMIN);
export const createDemoUser = () => createDemoAccount(DEMO_USER);

/** Creates the SUPER_ADMIN, ADMIN and USER demo accounts (skips the ones that exist). */
export const createDemoAccounts = async () => ({
    superAdmin: await createDemoSuperAdmin(),
    admin: await createDemoAdmin(),
    user: await createDemoUser(),
});

// Run from the terminal (in apps/mylife-os-server): `bun run seed:demo`
// or `bun run src/script/user.ts`. Not run when the file is imported by the server.
const runFromTerminal = async () => {
    try {
        const accounts = await createDemoAccounts();
        const failed = Object.values(accounts).some((account) => account === null);
        process.exitCode = failed ? 1 : 0;
    } finally {
        await prisma.$disconnect();
    }
};

if (import.meta.main) {
    void runFromTerminal();
}
