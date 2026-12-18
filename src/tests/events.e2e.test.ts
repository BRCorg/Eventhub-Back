import request from "supertest"
import app from "../api/app"
import { BcryptPasswordHasher } from "../infrastructure/security/bcrypt-password-hasher"
import { startTestDatabase, TestDatabase } from "./utils/test-database"

describe("Events API", () => {
    let db: TestDatabase

    const validEvent = {
        title: "Meetup TypeScript",
        description: "Soirée de talks autour de TypeScript",
        startDate: "2030-01-15T18:30:00.000Z",
        venueId: "venue-1",
        capacity: 50,
        price: 10,
        categoryId: "tech",
    }

    beforeAll(async () => {
        db = await startTestDatabase()
        process.env.DATABASE_URL = db.url
        process.env.JWT_SECRET = "secret-de-test"
    }, 60_000)

    afterAll(async () => {
        await db?.stop()
    })

    beforeEach(async () => {
        await db.clear()
        await db.prisma.category.create({ data: { id: "tech", name: "Tech" } })
        // un compte par rôle (l'admin ne peut pas s'inscrire : on l'insère directement)
        const password = await new BcryptPasswordHasher().hash("motdepasse")
        await db.prisma.user.createMany({
            data: [
                { id: "orga-1", email: "orga@test.fr", password, firstname: "O", lastname: "Rga", role: "organizer" },
                { id: "orga-2", email: "orga2@test.fr", password, firstname: "O", lastname: "Deux", role: "organizer" },
                { id: "admin-1", email: "admin@test.fr", password, firstname: "A", lastname: "Dmin", role: "admin" },
                { id: "part-1", email: "part@test.fr", password, firstname: "P", lastname: "Art", role: "participant" },
            ],
        })
    })

    // un "navigateur" connecté avec ce compte
    const loggedAs = async (email: string) => {
        const agent = request.agent(app)
        await agent.post("/auth/login").send({ email, password: "motdepasse" })
        return agent
    }

    describe("Scenario: allowed roles", () => {
        it("should create the event for an organizer (201) and save it with his id", async () => {
            const agent = await loggedAs("orga@test.fr")

            const res = await agent.post("/events").send(validEvent)

            expect(res.status).toBe(201)
            expect(res.body).toEqual({ success: true, data: { id: expect.any(String) } })

            const row = await db.prisma.event.findUnique({ where: { id: res.body.data.id } })
            expect(row).toMatchObject({
                title: "Meetup TypeScript",
                organizerId: "orga-1",
                categoryId: "tech",
                capacity: 50,
                price: 10,
                startDate: new Date(validEvent.startDate),
            })
        })

        it("should allow an admin (201)", async () => {
            const agent = await loggedAs("admin@test.fr")

            const res = await agent.post("/events").send(validEvent)

            expect(res.status).toBe(201)
        })

        it("should ignore an organizerId sent in the body", async () => {
            const agent = await loggedAs("orga@test.fr")

            const res = await agent.post("/events").send({ ...validEvent, organizerId: "admin-1" })

            const row = await db.prisma.event.findUnique({ where: { id: res.body.data.id } })
            expect(row!.organizerId).toEqual("orga-1")
        })
    })

    describe("Scenario: refused access", () => {
        it("should refuse a request without cookie (401)", async () => {
            const res = await request(app).post("/events").send(validEvent)

            expect(res.status).toBe(401)
            expect(await db.prisma.event.count()).toBe(0)
        })

        it("should refuse a participant (403)", async () => {
            const agent = await loggedAs("part@test.fr")

            const res = await agent.post("/events").send(validEvent)

            expect(res.status).toBe(403)
            expect(await db.prisma.event.count()).toBe(0)
        })
    })

    describe("Scenario: invalid request (DTO)", () => {
        it.each([
            ["a missing title", { title: undefined }],
            ["a capacity that is not a number", { capacity: "beaucoup" }],
            ["an invalid date", { startDate: "pas-une-date" }],
            ["an invalid image url", { imageUrl: "javascript:alert(1)" }],
            ["a capacity too big for the database", { capacity: 2_147_483_648 }],
        ])("should refuse %s (400)", async (_case, invalid) => {
            const agent = await loggedAs("orga@test.fr")

            const res = await agent.post("/events").send({ ...validEvent, ...invalid })

            expect(res.status).toBe(400)
            expect(await db.prisma.event.count()).toBe(0)
        })
    })

    describe("Scenario: capacity limit", () => {
        it("should accept the biggest capacity the database can store (201)", async () => {
            const agent = await loggedAs("orga@test.fr")

            const res = await agent.post("/events").send({ ...validEvent, capacity: 2_147_483_647 })

            expect(res.status).toBe(201)
        })

        it("should refuse a bigger one with a clear message (400, not 500)", async () => {
            const agent = await loggedAs("orga@test.fr")

            const res = await agent.post("/events").send({ ...validEvent, capacity: 3_000_000_000 })

            expect(res.status).toBe(400)
            expect(res.body.error.message).toEqual("La capacité ne peut pas dépasser 2147483647")
        })
    })

    describe("Scenario: business rule broken", () => {
        it.each([
            ["a start date in the past", { startDate: "2020-01-01T10:00:00.000Z" }, "La date de début doit être dans le futur"],
            ["a capacity of 0", { capacity: 0 }, "La capacité doit être d'au moins 1"],
            ["an unknown category", { categoryId: "cooking" }, "La catégorie n'existe pas"],
        ])("should refuse %s with the business message (400)", async (_case, invalid, message) => {
            const agent = await loggedAs("orga@test.fr")

            const res = await agent.post("/events").send({ ...validEvent, ...invalid })

            expect(res.status).toBe(400)
            expect(res.body.error.message).toEqual(message)
            expect(await db.prisma.event.count()).toBe(0)
        })
    })

    // un événement de orga-1, créé directement en base
    const insertEvent = (id: string, startDate: string, organizerId = "orga-1") =>
        db.prisma.event.create({
            data: {
                id, title: `Événement ${id}`, description: "", startDate: new Date(startDate), venueId: "venue-1",
                capacity: 10, price: 0, organizerId, categoryId: "tech", imageUrl: null,
                createdAt: new Date("2026-12-01T09:00:00.000Z"), updatedAt: new Date("2026-12-01T09:00:00.000Z"),
            },
        })

    describe("GET /events", () => {
        beforeEach(async () => {
            for (let day = 1; day <= 5; day++) {
                await insertEvent(`event-${day}`, `2030-01-0${day}T10:00:00.000Z`)
            }
        })

        it("should be public and use page 1 / limit 10 by default (200)", async () => {
            const res = await request(app).get("/events")

            expect(res.status).toBe(200)
            expect(res.body.data).toMatchObject({ page: 1, limit: 10, total: 5, totalPages: 1 })
            expect(res.body.data.items).toHaveLength(5)
        })

        it("should return the asked page, sorted by start date", async () => {
            const res = await request(app).get("/events?page=2&limit=2")

            expect(res.body.data.items.map((e: { id: string }) => e.id)).toEqual(["event-3", "event-4"])
            expect(res.body.data).toMatchObject({ page: 2, limit: 2, total: 5, totalPages: 3 })
        })

        it("should return the event fields, dates in ISO format", async () => {
            const res = await request(app).get("/events?limit=1")

            expect(res.body.data.items[0]).toEqual({
                id: "event-1", title: "Événement event-1", description: "", startDate: "2030-01-01T10:00:00.000Z",
                venueId: "venue-1", capacity: 10, price: 0, organizerId: "orga-1", categoryId: "tech", imageUrl: null,
                createdAt: "2026-12-01T09:00:00.000Z", updatedAt: "2026-12-01T09:00:00.000Z",
            })
        })

        it.each([
            ["a limit over 50", "limit=1000"],
            ["a page that is not a number", "page=abc"],
            ["a page 0", "page=0"],
            ["a page too big (not 500)", "page=1e300"],
        ])("should refuse %s (400)", async (_case, query) => {
            const res = await request(app).get(`/events?${query}`)

            expect(res.status).toBe(400)
        })
    })

    describe("GET /events/:id", () => {
        it("should be public and return the event (200)", async () => {
            await insertEvent("event-1", "2030-01-01T10:00:00.000Z")

            const res = await request(app).get("/events/event-1")

            expect(res.status).toBe(200)
            expect(res.body.data).toMatchObject({ id: "event-1", title: "Événement event-1" })
        })

        it("should answer 404 for an unknown id", async () => {
            const res = await request(app).get("/events/inconnu")

            expect(res.status).toBe(404)
            expect(res.body.error.message).toEqual("Événement introuvable")
        })
    })

    describe("PUT /events/:id", () => {
        const changes = { ...validEvent, title: "Titre modifié", capacity: 99 }

        beforeEach(async () => {
            await insertEvent("event-1", "2030-01-01T10:00:00.000Z") // appartient à orga-1
        })

        const titleInDb = async () => (await db.prisma.event.findUnique({ where: { id: "event-1" } }))!.title

        it("should let the organizer update his event (200)", async () => {
            const agent = await loggedAs("orga@test.fr")

            const res = await agent.put("/events/event-1").send(changes)

            expect(res.status).toBe(200)
            expect(res.body.data).toMatchObject({ id: "event-1", title: "Titre modifié", capacity: 99, organizerId: "orga-1" })
            expect(await titleInDb()).toEqual("Titre modifié")
        })

        it("should let an admin update it (200)", async () => {
            const agent = await loggedAs("admin@test.fr")

            expect((await agent.put("/events/event-1").send(changes)).status).toBe(200)
        })

        it("should not let the organizer give his event to someone else", async () => {
            const agent = await loggedAs("orga@test.fr")

            await agent.put("/events/event-1").send({ ...changes, organizerId: "orga-2" })

            expect((await db.prisma.event.findUnique({ where: { id: "event-1" } }))!.organizerId).toEqual("orga-1")
        })

        it.each([
            ["another organizer", "orga2@test.fr", 403],
            ["a participant", "part@test.fr", 403],
        ])("should refuse %s (%p) and change nothing", async (_case, email, status) => {
            const agent = await loggedAs(email)

            const res = await agent.put("/events/event-1").send(changes)

            expect(res.status).toBe(status)
            expect(await titleInDb()).toEqual("Événement event-1")
        })

        it("should refuse a request without cookie (401)", async () => {
            const res = await request(app).put("/events/event-1").send(changes)

            expect(res.status).toBe(401)
            expect(await titleInDb()).toEqual("Événement event-1")
        })

        it("should answer 404 for an unknown id", async () => {
            const agent = await loggedAs("orga@test.fr")

            expect((await agent.put("/events/inconnu").send(changes)).status).toBe(404)
        })

        it.each([
            ["an invalid body (DTO)", { capacity: "beaucoup" }, undefined],
            ["a business rule broken", { startDate: "2020-01-01T10:00:00.000Z" }, "La date de début doit être dans le futur"],
        ])("should refuse %s (400) and change nothing", async (_case, invalid, message) => {
            const agent = await loggedAs("orga@test.fr")

            const res = await agent.put("/events/event-1").send({ ...changes, ...invalid })

            expect(res.status).toBe(400)
            if (message) expect(res.body.error.message).toEqual(message)
            expect(await titleInDb()).toEqual("Événement event-1")
        })
    })

    describe("DELETE /events/:id", () => {
        beforeEach(async () => {
            await insertEvent("event-1", "2030-01-01T10:00:00.000Z") // appartient à orga-1
            await insertEvent("event-2", "2030-01-02T10:00:00.000Z")
        })

        const exists = async (id: string) => (await db.prisma.event.count({ where: { id } })) === 1

        it("should let the organizer delete his event (204, no body) and only this one", async () => {
            const agent = await loggedAs("orga@test.fr")

            const res = await agent.delete("/events/event-1")

            expect(res.status).toBe(204)
            expect(res.text).toEqual("")
            expect(await exists("event-1")).toBe(false)
            expect(await exists("event-2")).toBe(true)
        })

        it("should let an admin delete it (204)", async () => {
            const agent = await loggedAs("admin@test.fr")

            expect((await agent.delete("/events/event-1")).status).toBe(204)
        })

        it.each([
            ["another organizer", "orga2@test.fr"],
            ["a participant", "part@test.fr"],
        ])("should refuse %s (403) and delete nothing", async (_case, email) => {
            const agent = await loggedAs(email)

            expect((await agent.delete("/events/event-1")).status).toBe(403)
            expect(await exists("event-1")).toBe(true)
        })

        it("should refuse a request without cookie (401)", async () => {
            expect((await request(app).delete("/events/event-1")).status).toBe(401)
            expect(await exists("event-1")).toBe(true)
        })

        it("should answer 404 for an unknown id", async () => {
            const agent = await loggedAs("orga@test.fr")

            expect((await agent.delete("/events/inconnu")).status).toBe(404)
        })
    })
})
