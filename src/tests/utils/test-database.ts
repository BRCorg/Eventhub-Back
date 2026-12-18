import { execSync } from "child_process"
import { GenericContainer, Wait } from "testcontainers"
import { createPrismaClient } from "../../infrastructure/database/prisma-client"

// Un PostgreSQL neuf dans Docker, avec nos migrations : la base de dev n'est jamais touchée
export const startTestDatabase = async () => {
    const container = await new GenericContainer("postgres:17")
        .withEnvironment({ POSTGRES_USER: "test", POSTGRES_PASSWORD: "test", POSTGRES_DB: "eventhub_test" })
        .withExposedPorts(5432)
        .withWaitStrategy(Wait.forLogMessage("database system is ready to accept connections", 2))
        .start()

    const url = `postgresql://test:test@${container.getHost()}:${container.getMappedPort(5432)}/eventhub_test`
    execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url } })

    const prisma = createPrismaClient(url)

    return {
        prisma,
        url,
        // vide les tables (les événements d'abord : ils pointent vers users et categories)
        clear: async () => {
            await prisma.event.deleteMany()
            await prisma.user.deleteMany()
            await prisma.category.deleteMany()
        },
        stop: async () => {
            await prisma.$disconnect()
            await container.stop()
        },
    }
}

export type TestDatabase = Awaited<ReturnType<typeof startTestDatabase>>
