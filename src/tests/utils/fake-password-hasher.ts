import { IPasswordHasher } from "../../domain/interfaces/password-hasher.interface"

// Pas de vrai bcrypt en test unitaire (lent) : un "hash" lisible suffit
export class FakePasswordHasher implements IPasswordHasher {
    async hash(password: string) {
        return `hashed-${password}`
    }

    async compare(password: string, hashedPassword: string) {
        return hashedPassword === `hashed-${password}`
    }
}
