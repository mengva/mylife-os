import { prisma } from "../config/config.db";
import { env } from "../config/config.env";
import { BcryptHelper } from "../utils/util.bcrypt";

const DEMO_SUPER_ADMIN = {
    phone: "+8562057364321",
    firstName: "ເມັ່ງວ່າ",
    lastName: "ຈື່ປໍ",
    englishFirstName: "mengva",
    englishLastName: "chuepor",
    role: "SUPER_ADMIN" as const,
    countryName: "Laos",
    provinceName: "Vientiane Capital",
    districtName: "Xaythany",
    villageName: "Dong Dok",
};

export const createDemoSuperAdmin = async () => {
    const email = env("EMAIL");
    const rawPassword = env("PASSWORD");

    if (!email || !rawPassword) {
        console.error("Missing required environment variables: EMAIL or PASSWORD.");
        return null;
    }

    try {
        const existingUser = await prisma.user.findUnique({
            where: { email },
            include: {
                userCredentials: true,
            },
        });

        if (existingUser) {
            console.log("Demo SUPER_ADMIN already exists.");
            return existingUser;
        }

        const passwordHash = await BcryptHelper.bcryptHash(rawPassword);

        const createdUser = await prisma.$transaction(async (tx) => {
            return tx.user.create({
                data: {
                    ...DEMO_SUPER_ADMIN,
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

        console.log("Demo SUPER_ADMIN created successfully.");
        return createdUser;
    } catch (error) {
        console.error("Error creating demo SUPER_ADMIN:", error);
        return null;
    }
};