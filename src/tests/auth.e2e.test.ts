import jwt from "jsonwebtoken"
import request from "supertest"
import app from "../api/app"
import { startTestDatabase, TestDatabase } from "./utils/test-database"

const JWT_SECRET = "secret-de-test"

describe("Auth API", () => {
    let db: TestDatabase

    const alice = {
        email: "alice@test.fr",
        password: "motdepasse",
        firstname: "Alice",
        lastname: "Martin",
        role: "organizer",
    }

    beforeAll(async () => {
        db = await startTestDatabase()
        process.env.DATABASE_URL = db.url // l'app se connecte à la base de test
        process.env.JWT_SECRET = JWT_SECRET
    }, 60_000)

    afterAll(async () => {
        await db?.stop()
    })

    beforeEach(async () => {
        await db.clear()
    })

    const register = (body: object = alice) => request(app).post("/auth/register").send(body)

    describe("POST /auth/register", () => {
        it("should create the account (201) and store a bcrypt hash, never the password", async () => {
            const res = await register()

            expect(res.status).toBe(201)
            expect(res.body).toEqual({ success: true, data: { id: expect.any(String) } })

            const row = await db.prisma.user.findUnique({ where: { email: alice.email } })
            expect(row!.id).toEqual(res.body.data.id)
            expect(row!.password).toMatch(/^\$2b\$10\$/)
            expect(row!.password).not.toContain(alice.password)
        })

        it("should refuse an email already used (409)", async () => {
            await register()

            const res = await register({ ...alice, firstname: "Autre" })

            expect(res.status).toBe(409)
            expect(res.body.error.message).toEqual("Cet email est déjà utilisé")
            expect(await db.prisma.user.count()).toBe(1)
        })

        it("should refuse to register as admin (400)", async () => {
            const res = await register({ ...alice, role: "admin" })

            expect(res.status).toBe(400)
            expect(await db.prisma.user.count()).toBe(0)
        })

        it.each([
            ["an invalid email", { email: "alice" }],
            ["a password under 8 characters", { password: "court" }],
            ["a blank firstname", { firstname: "   " }],
            ["a missing lastname", { lastname: undefined }],
        ])("should refuse %s (400)", async (_case, invalid) => {
            const res = await register({ ...alice, ...invalid })

            expect(res.status).toBe(400)
            expect(res.body.success).toBe(false)
            expect(await db.prisma.user.count()).toBe(0)
        })
    })

    describe("Scenario: email case", () => {
        it("should store the email in lowercase", async () => {
            await register({ ...alice, email: "  Alice@Test.FR " })

            const row = await db.prisma.user.findFirst()
            expect(row!.email).toEqual("alice@test.fr")
        })

        it("should refuse the same email with other capital letters (409)", async () => {
            await register()

            const res = await register({ ...alice, email: "ALICE@test.fr" })

            expect(res.status).toBe(409)
            expect(await db.prisma.user.count()).toBe(1)
        })

        it("should log in whatever the capital letters (200)", async () => {
            await register()

            const res = await request(app).post("/auth/login").send({ email: "Alice@TEST.fr", password: alice.password })

            expect(res.status).toBe(200)
            expect(res.body.data.email).toEqual("alice@test.fr")
        })
    })

    describe("POST /auth/login", () => {
        beforeEach(async () => {
            await register()
        })

        it("should put the JWT in an httpOnly cookie and return the user without the token (200)", async () => {
            const res = await request(app).post("/auth/login").send({ email: alice.email, password: alice.password })

            expect(res.status).toBe(200)
            expect(res.body.data).toEqual({ userId: expect.any(String), role: "organizer", email: alice.email })

            const cookie = res.headers["set-cookie"][0]
            expect(cookie).toMatch(/^accessToken=/)
            expect(cookie).toContain("HttpOnly")
            expect(cookie).toContain("SameSite=Lax")

            const token = cookie.split(";")[0].replace("accessToken=", "")
            expect(jwt.verify(token, JWT_SECRET)).toMatchObject({ userId: res.body.data.userId, role: "organizer" })
            expect(JSON.stringify(res.body)).not.toContain(token)
        })

        it.each([
            ["a wrong password", { email: alice.email, password: "mauvaismdp" }],
            ["an unknown email", { email: "inconnu@test.fr", password: alice.password }],
        ])("should refuse %s with the same message (401)", async (_case, body) => {
            const res = await request(app).post("/auth/login").send(body)

            expect(res.status).toBe(401)
            expect(res.body.error.message).toEqual("Email ou mot de passe incorrect")
            expect(res.headers["set-cookie"]).toBeUndefined()
        })
    })

    describe("GET /auth/me", () => {
        it("should return the user of the cookie (200)", async () => {
            await register()
            const agent = request.agent(app) // garde les cookies, comme un navigateur
            await agent.post("/auth/login").send({ email: alice.email, password: alice.password })

            const res = await agent.get("/auth/me")

            expect(res.status).toBe(200)
            expect(res.body.data).toEqual({ userId: expect.any(String), role: "organizer", email: alice.email })
        })

        it("should refuse a request without cookie (401)", async () => {
            const res = await request(app).get("/auth/me")
            expect(res.status).toBe(401)
        })

        it("should refuse a token signed with another secret (401)", async () => {
            const forged = jwt.sign({ userId: "x", role: "admin", email: "pirate@test.fr" }, "un-autre-secret")

            const res = await request(app).get("/auth/me").set("Cookie", `accessToken=${forged}`)

            expect(res.status).toBe(401)
            expect(res.body.error.message).toEqual("Token invalide")
        })

        it("should refuse an expired token (401)", async () => {
            await register()
            const expired = jwt.sign({ userId: "x", role: "organizer", email: alice.email, exp: Math.floor(Date.now() / 1000) - 60 }, JWT_SECRET)

            const res = await request(app).get("/auth/me").set("Cookie", `accessToken=${expired}`)

            expect(res.status).toBe(401)
            expect(res.body.error.message).toEqual("Session expirée")
        })

        it("should refuse a valid token whose user no longer exists (401)", async () => {
            const token = jwt.sign({ userId: "x", role: "organizer", email: "supprime@test.fr" }, JWT_SECRET)

            const res = await request(app).get("/auth/me").set("Cookie", `accessToken=${token}`)

            expect(res.status).toBe(401)
        })
    })

    describe("POST /auth/logout", () => {
        it("should clear the cookie: /auth/me then answers 401", async () => {
            await register()
            const agent = request.agent(app)
            await agent.post("/auth/login").send({ email: alice.email, password: alice.password })

            const res = await agent.post("/auth/logout")

            expect(res.status).toBe(200)
            expect((await agent.get("/auth/me")).status).toBe(401)
        })
    })
})
