import { GetEventUseCase } from "../application/usecases/get-event.usecase"
import { EventNotFoundError } from "../domain/errors"
import { MemoryEventRepository } from "../infrastructure/repositories/memory-event-repository"
import { makeEvent } from "./utils/make-event"

describe("Get event", () => {
    let usecase: GetEventUseCase

    beforeEach(async () => {
        const eventRepository = new MemoryEventRepository()
        await eventRepository.save(makeEvent({ id: "event-1", title: "Premier" }))
        await eventRepository.save(makeEvent({ id: "event-2", title: "Second" }))
        usecase = new GetEventUseCase(eventRepository)
    })

    it("should return the event with this id", async () => {
        const event = await usecase.execute("event-2")
        expect(event.props.title).toEqual("Second")
    })

    it("should throw an error for an unknown id", async () => {
        await expect(usecase.execute("inconnu")).rejects.toThrow(new EventNotFoundError())
    })
})
