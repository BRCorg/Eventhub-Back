import { Event } from "../../domain/entities/event"
import { Role } from "../../domain/enums/role.enum"
import { DomainError, EventNotFoundError, ForbiddenError } from "../../domain/errors"
import { ICategoryRepository } from "../../domain/interfaces/category-repository.interface"
import { IDateGenerator } from "../../domain/interfaces/date-generator.interface"
import { IEventRepository } from "../../domain/interfaces/event-repository.interface"

export interface UpdateEventPayload {
    eventId: string
    requesterId: string // l'utilisateur connecté (le cookie)
    requesterRole: Role
    title: string
    description: string
    startDate: Date
    venueId: string
    capacity: number
    price?: number
    categoryId: string
    imageUrl?: string
}

export class UpdateEventUseCase {
    constructor(
        private readonly eventRepository: IEventRepository,
        private readonly categoryRepository: ICategoryRepository,
        private readonly dateGenerator: IDateGenerator
    ) {}

    async execute(payload: UpdateEventPayload) {
        const existing = await this.eventRepository.findById(payload.eventId)
        if (!existing) {
            throw new EventNotFoundError()
        }
        if (!existing.canBeManagedBy(payload.requesterId, payload.requesterRole)) {
            throw new ForbiddenError()
        }

        const now = this.dateGenerator.now()

        // PUT : on remplace tous les champs modifiables ; id, organisateur et date de création ne bougent pas
        const event = new Event({
            ...existing.props,
            title: payload.title,
            description: payload.description,
            startDate: payload.startDate,
            venueId: payload.venueId,
            capacity: payload.capacity,
            price: payload.price ?? 0,
            categoryId: payload.categoryId,
            imageUrl: payload.imageUrl ?? null,
            updatedAt: now,
        })

        event.validateOrThrow(now) // les mêmes règles qu'à la création

        const categoryExists = await this.categoryRepository.exists(payload.categoryId)
        if (!categoryExists) {
            throw new DomainError("La catégorie n'existe pas")
        }

        return this.eventRepository.update(event)
    }
}
