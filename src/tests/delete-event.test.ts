import { DeleteEventUseCase } from "../application/usecases/delete-event.usecase"
import { Role } from "../domain/enums/role.enum"
import { EventNotFoundError, ForbiddenError } from "../domain/errors"
import { MemoryEventRepository } from "../infrastructure/repositories/memory-event-repository"
import { makeEvent } from "./utils/make-event"

describe("Delete event", () => {
    let eventRepository: MemoryEventRepository
    let usecase: DeleteEventUseCase

    beforeEach(async () => {
        eventRepository = new MemoryEventRepository()
        await eventRepository.save(makeEvent({ id: "event-1", organizerId: "alice" }))
        await eventRepository.save(makeEvent({ id: "event-2", organizerId: "alice" }))
        usecase = new DeleteEventUseCase(eventRepository)
    })

    describe("Scenario: the organizer deletes his event", () => {
        it("should delete only this event", async () => {
            await usecase.execute({ eventId: "event-1", requesterId: "alice", requesterRole: Role.ORGANIZER })

            expect(await eventRepository.findById("event-1")).toBeNull()
            expect(await eventRepository.findById("event-2")).not.toBeNull()
        })
    })

    describe("Scenario: an admin deletes someone else's event", () => {
        it("should be allowed", async () => {
            await usecase.execute({ eventId: "event-1", requesterId: "admin-1", requesterRole: Role.ADMIN })

            expect(await eventRepository.findById("event-1")).toBeNull()
        })
    })

    describe("Scenario: another organizer", () => {
        it("should throw an error and delete nothing", async () => {
            await expect(usecase.execute({ eventId: "event-1", requesterId: "bob", requesterRole: Role.ORGANIZER }))
                .rejects.toThrow(new ForbiddenError())
            expect(await eventRepository.findById("event-1")).not.toBeNull()
        })
    })

    describe("Scenario: unknown event", () => {
        it("should throw an error", async () => {
            await expect(usecase.execute({ eventId: "inconnu", requesterId: "alice", requesterRole: Role.ORGANIZER }))
                .rejects.toThrow(new EventNotFoundError())
        })
    })
})
