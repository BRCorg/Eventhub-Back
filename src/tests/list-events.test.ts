import { ListEventsUseCase } from "../application/usecases/list-events.usecase"
import { MemoryEventRepository } from "../infrastructure/repositories/memory-event-repository"
import { makeEvent } from "./utils/make-event"

describe("List events", () => {
    let eventRepository: MemoryEventRepository
    let usecase: ListEventsUseCase

    // 25 événements, un par jour à partir du 1er janvier 2027, enregistrés dans le DÉSORDRE
    const saveEvents = async (count: number) => {
        const days = Array.from({ length: count }, (_, i) => i).sort(() => Math.random() - 0.5)
        for (const day of days) {
            const n = String(day + 1).padStart(2, "0")
            await eventRepository.save(makeEvent({ id: `event-${n}`, startDate: new Date(Date.UTC(2027, 0, day + 1)) }))
        }
    }

    beforeEach(() => {
        eventRepository = new MemoryEventRepository()
        usecase = new ListEventsUseCase(eventRepository)
    })

    describe("Scenario: pages", () => {
        it("should return the first page and the totals", async () => {
            await saveEvents(25)

            const result = await usecase.execute({ page: 1, limit: 10 })

            expect(result.events).toHaveLength(10)
            expect(result).toMatchObject({ page: 1, limit: 10, total: 25, totalPages: 3 })
        })

        it("should return a partial last page", async () => {
            await saveEvents(25)

            const result = await usecase.execute({ page: 3, limit: 10 })

            expect(result.events.map(e => e.props.id)).toEqual(["event-21", "event-22", "event-23", "event-24", "event-25"])
        })

        it("should return an empty page after the last one, not an error", async () => {
            await saveEvents(25)

            const result = await usecase.execute({ page: 4, limit: 10 })

            expect(result.events).toEqual([])
            expect(result.total).toBe(25)
        })

        it("should sort by start date, whatever the saving order", async () => {
            await saveEvents(25)

            const result = await usecase.execute({ page: 1, limit: 3 })

            expect(result.events.map(e => e.props.id)).toEqual(["event-01", "event-02", "event-03"])
        })

        it("should give every event exactly once across the pages", async () => {
            await saveEvents(25)

            const ids: string[] = []
            for (const page of [1, 2, 3]) {
                const result = await usecase.execute({ page, limit: 10 })
                ids.push(...result.events.map(e => e.props.id))
            }

            expect(ids).toHaveLength(25)
            expect(new Set(ids).size).toBe(25)
        })

        it("should handle an empty list", async () => {
            const result = await usecase.execute({ page: 1, limit: 10 })

            expect(result).toEqual({ events: [], page: 1, limit: 10, total: 0, totalPages: 0 })
        })
    })

    describe("Scenario: limits accepted", () => {
        it.each([1, 50])("should accept a limit of %p", async (limit) => {
            await saveEvents(60)

            const result = await usecase.execute({ page: 1, limit })

            expect(result.events).toHaveLength(limit)
        })
    })

    describe("Scenario: invalid page", () => {
        it.each([0, -1, 1.5, NaN, Number.MAX_SAFE_INTEGER + 1, 1e300])("should throw an error for page %p", async (page) => {
            await expect(usecase.execute({ page, limit: 10 })).rejects.toThrow("La page doit être un nombre entier supérieur ou égal à 1")
        })
    })

    describe("Scenario: invalid limit", () => {
        it.each([0, 51, 2.5, NaN])("should throw an error for limit %p", async (limit) => {
            await expect(usecase.execute({ page: 1, limit })).rejects.toThrow("La limite doit être un nombre entier entre 1 et 50")
        })
    })
})
