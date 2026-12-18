import { Transform } from "class-transformer"
import { IsEmail, IsIn, IsNotEmpty, IsString, MinLength } from "class-validator"
import { Role } from "../../domain/enums/role.enum"

const trim = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value)

// "  Alice@Test.FR " devient "alice@test.fr" : un seul compte par adresse, quelles que soient les majuscules
const normalizeEmail = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim().toLowerCase() : value)

export class RegisterUserDTO {
    @Transform(normalizeEmail)
    @IsEmail({}, { message: "Email invalide" })
    email: string

    @IsString({ message: "Le mot de passe est requis" })
    @MinLength(8, { message: "Le mot de passe doit contenir au moins 8 caractères" })
    password: string

    @Transform(trim) // "   " devient "" : refusé par IsNotEmpty
    @IsString({ message: "Le prénom est requis" })
    @IsNotEmpty({ message: "Le prénom est requis" })
    firstname: string

    @Transform(trim)
    @IsString({ message: "Le nom est requis" })
    @IsNotEmpty({ message: "Le nom est requis" })
    lastname: string

    // on ne peut pas s'inscrire en admin (l'admin est créé par le seed)
    @IsIn([Role.ORGANIZER, Role.PARTICIPANT], { message: "Le rôle doit être organizer ou participant" })
    role: Role
}

export class LoginUserDTO {
    @Transform(normalizeEmail)
    @IsEmail({}, { message: "Email invalide" })
    email: string

    @IsString({ message: "Le mot de passe est requis" })
    @IsNotEmpty({ message: "Le mot de passe est requis" })
    password: string
}
