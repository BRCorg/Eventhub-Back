import { CreateEventUseCase } from "../application/usecases/create-event.usecase"
import { DomainError } from "../domain/errors"
import { MemoryCategoryRepository } from "../infrastructure/repositories/memory-category-repository"
import { MemoryEventRepository } from "../infrastructure/repositories/memory-event-repository"
import { FixedDateGenerator } from "./utils/fixed-date-generator"
import { StaticIdGenerator } from "./utils/static-id-generator"

describe("Create event", () => {
    const now = new Date("2026-12-14T09:00:00.000Z")

    let eventRepository: MemoryEventRepository
    let usecase: CreateEventUseCase

    const validPayload = {
        title: "Meetup TypeScript",
        description: "Soirée de talks autour de TypeScript",
        startDate: new Date("2027-01-15T18:30:00.000Z"),
        venueId: "venue-1",
        capacity: 50,
        price: 10,
        categoryId: "tech",
        imageUrl: "https://example.com/meetup.png",
        organizerId: "alice" as string | null, // l'id de l'utilisateur connecté (le cookie)
    }

    beforeEach(() => {
        eventRepository = new MemoryEventRepository()
        usecase = new CreateEventUseCase(
            eventRepository,
            new MemoryCategoryRepository(["tech", "music", "sport"]),
            new StaticIdGenerator(),
            new FixedDateGenerator(now)
        )
    })

    describe("Scenario: valid payload", () => {
        it("should return the ID of the created event", async () => {
            const id = await usecase.execute(validPayload)
            expect(id).toEqual("event-1")
        })

        it("should save the event", async () => {
            const id = await usecase.execute(validPayload)
            const event = await eventRepository.findById(id)

            expect(event).not.toBeNull()
            expect(event!.props.title).toEqual("Meetup TypeScript")
            expect(event!.props.organizerId).toEqual("alice")
            expect(event!.props.categoryId).toEqual("tech")
            expect(event!.props.createdAt).toEqual(now)
            expect(event!.props.updatedAt).toEqual(now)
        })

        it("should be free when no price is given", async () => {
            const { price, ...withoutPrice } = validPayload
            const id = await usecase.execute(withoutPrice)
            const event = await eventRepository.findById(id)
            expect(event!.props.price).toEqual(0)
        })

        it("should accept a price of 0", async () => {
            const id = await usecase.execute({ ...validPayload, price: 0 })
            const event = await eventRepository.findById(id)
            expect(event!.props.price).toEqual(0)
        })

        it("should have no image when no imageUrl is given", async () => {
            const { imageUrl, ...withoutImage } = validPayload
            const id = await usecase.execute(withoutImage)
            const event = await eventRepository.findById(id)
            expect(event!.props.imageUrl).toBeNull()
        })

        it("should accept an empty description", async () => {
            const id = await usecase.execute({ ...validPayload, description: "" })
            const event = await eventRepository.findById(id)
            expect(event!.props.description).toEqual("")
        })

        it("should accept a capacity of 1", async () => {
            const id = await usecase.execute({ ...validPayload, capacity: 1 })
            const event = await eventRepository.findById(id)
            expect(event!.props.capacity).toEqual(1)
        })

        it("should accept a start date one second in the future", async () => {
            const startDate = new Date(now.getTime() + 1000)
            const id = await usecase.execute({ ...validPayload, startDate })
            const event = await eventRepository.findById(id)
            expect(event!.props.startDate).toEqual(startDate)
        })
    })

    describe("Scenario: no title", () => {
        it.each(["", "   "])("should throw an error for title %p", async (title) => {
            await expect(usecase.execute({ ...validPayload, title })).rejects.toThrow("Le titre est requis")
        })
    })

    describe("Scenario: start date not in the future", () => {
        it("should throw an error for a date in the past", async () => {
            const payload = { ...validPayload, startDate: new Date("2026-12-01T10:00:00.000Z") }
            await expect(usecase.execute(payload)).rejects.toThrow("La date de début doit être dans le futur")
        })

        it("should throw an error for a date equal to now", async () => {
            const payload = { ...validPayload, startDate: new Date(now.getTime()) }
            await expect(usecase.execute(payload)).rejects.toThrow("La date de début doit être dans le futur")
        })
    })

    describe("Scenario: no venue", () => {
        it("should throw an error", async () => {
            await expect(usecase.execute({ ...validPayload, venueId: "" })).rejects.toThrow("Le lieu est requis")
        })
    })

    describe("Scenario: invalid capacity", () => {
        it.each([0, -5, 2.5])("should throw an error for capacity %p", async (capacity) => {
            await expect(usecase.execute({ ...validPayload, capacity })).rejects.toThrow("La capacité doit être d'au moins 1")
        })
    })

    describe("Scenario: negative price", () => {
        it("should throw an error", async () => {
            await expect(usecase.execute({ ...validPayload, price: -1 })).rejects.toThrow("Le prix doit être un nombre positif")
        })
    })

    describe("Scenario: unknown category", () => {
        it("should throw an error", async () => {
            await expect(usecase.execute({ ...validPayload, categoryId: "cooking" })).rejects.toThrow("La catégorie n'existe pas")
        })
    })

    describe("Scenario: organizer not authenticated", () => {
        it("should throw an error", async () => {
            await expect(usecase.execute({ ...validPayload, organizerId: null })).rejects.toThrow("L'organisateur doit être authentifié")
        })
    })

    describe("Scenario: invalid payload", () => {
        it("should not save anything when the title is invalid", async () => {
            await expect(usecase.execute({ ...validPayload, title: "" })).rejects.toThrow()
            expect(eventRepository.events).toHaveLength(0)
        })

        it("should not save anything when the category is unknown", async () => {
            await expect(usecase.execute({ ...validPayload, categoryId: "cooking" })).rejects.toThrow()
            expect(eventRepository.events).toHaveLength(0)
        })
    })

    // l'API transforme une DomainError en 400 : toutes les règles doivent en lever une
    describe("Scenario: business rule broken", () => {
        it.each([
            ["title", { title: "" }],
            ["start date", { startDate: new Date("2026-12-01T10:00:00.000Z") }],
            ["venue", { venueId: "" }],
            ["capacity", { capacity: 0 }],
            ["price", { price: -1 }],
            ["category", { categoryId: "cooking" }],
            ["organizer", { organizerId: null }],
        ])("should throw a DomainError for an invalid %s", async (_field, invalid) => {
            await expect(usecase.execute({ ...validPayload, ...invalid })).rejects.toBeInstanceOf(DomainError)
        })
    })
})
