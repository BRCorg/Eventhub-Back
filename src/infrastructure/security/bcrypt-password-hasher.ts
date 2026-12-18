import bcrypt from "bcrypt"
import { IPasswordHasher } from "../../domain/interfaces/password-hasher.interface"

export class BcryptPasswordHasher implements IPasswordHasher {
    async hash(password: string) {
        return bcrypt.hash(password, 10) // 10 tours : assez lent pour décourager une attaque
    }

    async compare(password: string, hashedPassword: string) {
        return bcrypt.compare(password, hashedPassword)
    }
}
