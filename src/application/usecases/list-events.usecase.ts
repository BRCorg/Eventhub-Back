import { DomainError } from "../../domain/errors"
import { IEventRepository, Pagination } from "../../domain/interfaces/event-repository.interface"

const MAX_LIMIT = 50 // personne ne peut demander toute la base d'un coup

export class ListEventsUseCase {
    constructor(private readonly eventRepository: IEventRepository) {}

    async execute({ page, limit }: Pagination) {
        // isSafeInteger : refuse aussi les nombres géants (1e300), que Prisma ne sait pas utiliser
        if (!Number.isSafeInteger(page) || page < 1) {
            throw new DomainError("La page doit être un nombre entier supérieur ou égal à 1")
        }
        if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
            throw new DomainError(`La limite doit être un nombre entier entre 1 et ${MAX_LIMIT}`)
        }

        const { events, total } = await this.eventRepository.findAll({ page, limit })

        return { events, page, limit, total, totalPages: Math.ceil(total / limit) }
    }
}
