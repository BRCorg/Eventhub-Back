import { Event } from "../entities/event"

export interface Pagination {
    page: number // commence à 1
    limit: number
}

export interface IEventRepository {
    save(event: Event): Promise<Event>
    findById(id: string): Promise<Event | null>
    // une page triée par date de début, et le nombre total d'événements
    findAll(pagination: Pagination): Promise<{ events: Event[]; total: number }>
    update(event: Event): Promise<Event>
    delete(id: string): Promise<void>
}
