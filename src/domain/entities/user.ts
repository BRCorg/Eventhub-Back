import { Role } from "../enums/role.enum"

export interface UserProps {
    id: string
    email: string
    password: string // toujours le hash, jamais le mot de passe en clair
    firstname: string
    lastname: string
    role: Role
}

export class User {
    constructor(public props: UserProps) {}
}
