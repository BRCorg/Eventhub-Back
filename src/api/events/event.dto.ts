import { Transform } from "class-transformer"
import { IsDate, IsNumber, IsOptional, IsString, IsUrl, Max } from "class-validator"

// le plus grand nombre que la colonne Int de PostgreSQL peut stocker (au-delà : erreur 500 de la base)
const MAX_CAPACITY = 2_147_483_647

// Le DTO vérifie la FORME (types, format). Les règles métier (date future, capacité ≥ 1…) restent dans le domaine.
// Pas d'organizerId ici : il vient du cookie, jamais du body.
export class CreateEventDTO {
    @IsString({ message: "Le titre est requis" })
    title: string

    @IsOptional()
    @IsString({ message: "La description doit être un texte" })
    description?: string

    // le JSON contient une chaîne : on la transforme en Date (une chaîne invalide donne une Date invalide, refusée par IsDate)
    @Transform(({ value }) => (typeof value === "string" ? new Date(value) : value))
    @IsDate({ message: "La date de début est invalide" })
    startDate: Date

    @IsString({ message: "Le lieu est requis" })
    venueId: string

    @IsNumber({}, { message: "La capacité doit être un nombre" })
    @Max(MAX_CAPACITY, { message: `La capacité ne peut pas dépasser ${MAX_CAPACITY}` })
    capacity: number

    @IsOptional()
    @IsNumber({}, { message: "Le prix doit être un nombre" })
    price?: number

    @IsString({ message: "La catégorie est requise" })
    categoryId: string

    @IsOptional()
    @IsUrl({}, { message: "L'URL de l'image est invalide" })
    imageUrl?: string
}
