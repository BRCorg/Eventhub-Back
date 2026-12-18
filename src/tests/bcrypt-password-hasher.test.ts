import { BcryptPasswordHasher } from "../infrastructure/security/bcrypt-password-hasher"

describe("BcryptPasswordHasher", () => {
    const hasher = new BcryptPasswordHasher()

    it("should never return the plain password", async () => {
        const hash = await hasher.hash("motdepasse")
        expect(hash).not.toContain("motdepasse")
    })

    it("should give two different hashes for the same password (salt)", async () => {
        expect(await hasher.hash("motdepasse")).not.toEqual(await hasher.hash("motdepasse"))
    })

    it("should accept the right password", async () => {
        const hash = await hasher.hash("motdepasse")
        expect(await hasher.compare("motdepasse", hash)).toBe(true)
    })

    it("should refuse a wrong password", async () => {
        const hash = await hasher.hash("motdepasse")
        expect(await hasher.compare("mauvais", hash)).toBe(false)
    })
})
