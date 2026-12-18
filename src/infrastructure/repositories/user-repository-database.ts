import { User } from "../../domain/entities/user"
import { Role } from "../../domain/enums/role.enum"
import { IUserRepository } from "../../domain/interfaces/user-repository.interface"
import { PrismaClient, User as UserRow } from "../../generated/prisma/client"

export class UserRepositoryDatabase implements IUserRepository {
    constructor(private readonly prisma: PrismaClient) {}

    async findByEmail(email: string) {
        const row = await this.prisma.user.findUnique({ where: { email } })
        return row ? toDomain(row) : null
    }

    async save(user: User) {
        await this.prisma.user.create({ data: toPersistence(user) })
        return user
    }
}

// Mapping entité -> ligne de la table
const toPersistence = (user: User): UserRow => ({ ...user.props })

// Mapping ligne de la table -> entité (l'enum Prisma a les mêmes valeurs que Role)
const toDomain = (row: UserRow): User => new User({
    id: row.id,
    email: row.email,
    password: row.password,
    firstname: row.firstname,
    lastname: row.lastname,
    role: row.role as Role,
})
