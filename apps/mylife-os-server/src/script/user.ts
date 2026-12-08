import { prisma } from "../config/config.db";
import { env } from "../config/config.env";
import { BcryptHelper } from "../utils/util.bcrypt";

const DEMO_SUPER_ADMIN = {
    phone: "+8562057364321",
    firstName: "ເມັ່ງວ່າ",
    lastName: "ຈືີ່ປໍ",
    englishFirstName: "mengva",
    englishLastName: "chuepor",
    role: "SUPER_ADMIN" as const,
    countryName: "Laos",
    provinceName: "Vientiane Capital",
    districtName: "Xaythany",
    villageName: "Dong Dok",
};

export const createDemoSuperAdmin = async () => {
    try {
        const email = env("EMAIL");
        const rawPassword = env("PASSWORD");

        if (!email || !rawPassword) {
            console.error("Email or password is missing.");
            return;
        }

        const passwordHash = await BcryptHelper.bcryptHash(rawPassword);

        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            console.log("Demo SUPER_ADMIN already exists.");
            return existingUser;
        }

        const user = await prisma.user.upsert({
            where: { email },
            update: {
                role: "SUPER_ADMIN",
                isActive: true,
            },
            create: {
                ...DEMO_SUPER_ADMIN,
                email,
                userCredentials: {
                    create: {
                        // Adjust field name if your `userCredentials` model uses `password` instead of `passwordHash`
                        password: passwordHash,
                    },
                },
            },
            include: {
                userCredentials: true,
            },
        });

        return user;
    } catch (error) {
        console.error("Error creating demo SUPER_ADMIN:", error);
    }
};