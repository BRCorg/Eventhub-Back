import { Role } from "../../domain/enums/role.enum"
import { EventNotFoundError, ForbiddenError } from "../../domain/errors"
import { IEventRepository } from "../../domain/interfaces/event-repository.interface"

export interface DeleteEventPayload {
    eventId: string
    requesterId: string
    requesterRole: Role
}

export class DeleteEventUseCase {
    constructor(private readonly eventRepository: IEventRepository) {}

    async execute(payload: DeleteEventPayload) {
        const event = await this.eventRepository.findById(payload.eventId)
        if (!event) {
            throw new EventNotFoundError()
        }
        if (!event.canBeManagedBy(payload.requesterId, payload.requesterRole)) {
            throw new ForbiddenError()
        }

        await this.eventRepository.delete(payload.eventId)
    }
}
