import { User } from "../../domain/entities/user"
import { IUserRepository } from "../../domain/interfaces/user-repository.interface"

export class MemoryUserRepository implements IUserRepository {
    public users: User[] = []

    async findByEmail(email: string) {
        return this.users.find(u => u.props.email === email) ?? null
    }

    async save(user: User) {
        this.users.push(user)
        return user
    }
}
