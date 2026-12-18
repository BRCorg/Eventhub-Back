import { Role } from "../enums/role.enum"
import { DomainError } from "../errors"
export interface EventProps {
    id: string
    title: string
    description: string
    startDate: Date
    venueId: string
    capacity: number
    price: number
    organizerId: string
    categoryId: string
    imageUrl: string | null
    createdAt: Date
    updatedAt: Date
}

export class Event {
    constructor(public props: EventProps) {}

    hasEmptyTitle() {
        return !this.props.title || this.props.title.trim() === ""
    }

    isInThePast(now: Date) {
        return this.props.startDate.getTime() <= now.getTime()
    }

    hasNoVenue() {
        return !this.props.venueId
    }

    hasInvalidCapacity() {
        return !Number.isInteger(this.props.capacity) || this.props.capacity < 1
    }

    hasInvalidPrice() {
        return !Number.isFinite(this.props.price) || this.props.price < 0
    }

    // modifier / supprimer : réservé à son organisateur, ou à un admin
    canBeManagedBy(userId: string, role: Role) {
        return role === Role.ADMIN || this.props.organizerId === userId
    }

    validateOrThrow(now: Date) {
        if (this.hasEmptyTitle()) {
            throw new DomainError("Le titre est requis")
        }
        if (this.isInThePast(now)) {
            throw new DomainError("La date de début doit être dans le futur")
        }
        if (this.hasNoVenue()) {
            throw new DomainError("Le lieu est requis")
        }
        if (this.hasInvalidCapacity()) {
            throw new DomainError("La capacité doit être d'au moins 1")
        }
        if (this.hasInvalidPrice()) {
            throw new DomainError("Le prix doit être un nombre positif")
        }
    }
}
