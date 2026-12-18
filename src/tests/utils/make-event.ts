import { Event, EventProps } from "../../domain/entities/event"

// Un événement valide, dont chaque test ne change que ce qui l'intéresse
export const makeEvent = (props: Partial<EventProps> = {}) => new Event({
    id: "event-1",
    title: "Meetup TypeScript",
    description: "Soirée de talks autour de TypeScript",
    startDate: new Date("2027-01-15T18:30:00.000Z"),
    venueId: "venue-1",
    capacity: 50,
    price: 10,
    organizerId: "alice",
    categoryId: "tech",
    imageUrl: null,
    createdAt: new Date("2026-12-01T09:00:00.000Z"),
    updatedAt: new Date("2026-12-01T09:00:00.000Z"),
    ...props,
})
