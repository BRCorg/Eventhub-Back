import { DomainError } from "../../domain/errors"
import { Event } from "../../domain/entities/event"
import { ICategoryRepository } from "../../domain/interfaces/category-repository.interface"
import { IDateGenerator } from "../../domain/interfaces/date-generator.interface"
import { IEventRepository } from "../../domain/interfaces/event-repository.interface"
import { IIdGenerator } from "../../domain/interfaces/id-generator.interface"

export interface CreateEventPayload {
    title: string
    description: string
    startDate: Date
    venueId: string
    capacity: number
    price?: number
    categoryId: string
    imageUrl?: string
    organizerId: string | null // l'id de l'utilisateur connecté, null si personne
}

export class CreateEventUseCase {
    constructor(
        private readonly eventRepository: IEventRepository,
        private readonly categoryRepository: ICategoryRepository,
        private readonly idGenerator: IIdGenerator,
        private readonly dateGenerator: IDateGenerator
    ) {}

    async execute(payload: CreateEventPayload) {
        if (!payload.organizerId) {
            throw new DomainError("L'organisateur doit être authentifié")
        }

        const now = this.dateGenerator.now()

        const event = new Event({
            id: this.idGenerator.generate(),
            title: payload.title,
            description: payload.description,
            startDate: payload.startDate,
            venueId: payload.venueId,
            capacity: payload.capacity,
            price: payload.price ?? 0,
            organizerId: payload.organizerId,
            categoryId: payload.categoryId,
            imageUrl: payload.imageUrl ?? null,
            createdAt: now,
            updatedAt: now,
        })

        event.validateOrThrow(now)

        const categoryExists = await this.categoryRepository.exists(payload.categoryId)
        if (!categoryExists) {
            throw new DomainError("La catégorie n'existe pas")
        }

        await this.eventRepository.save(event)

        return event.props.id
    }
}
