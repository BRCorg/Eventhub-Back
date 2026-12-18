import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../../generated/prisma/client"

// Prisma 7 : la connexion à PostgreSQL passe par un "adapter"
export const createPrismaClient = (connectionString: string) => {
    return new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
}
