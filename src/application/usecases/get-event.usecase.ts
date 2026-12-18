import { EventNotFoundError } from "../../domain/errors"
import { IEventRepository } from "../../domain/interfaces/event-repository.interface"

export class GetEventUseCase {
    constructor(private readonly eventRepository: IEventRepository) {}

    async execute(eventId: string) {
        const event = await this.eventRepository.findById(eventId)
        if (!event) {
            throw new EventNotFoundError()
        }
        return event
    }
}
