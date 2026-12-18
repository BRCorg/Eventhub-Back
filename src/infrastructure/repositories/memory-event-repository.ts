import { Event } from "../../domain/entities/event"
import { IEventRepository, Pagination } from "../../domain/interfaces/event-repository.interface"

export class MemoryEventRepository implements IEventRepository {
    public events: Event[] = []

    async save(event: Event) {
        this.events.push(event)
        return event
    }

    async findById(id: string) {
        return this.events.find(e => e.props.id === id) ?? null
    }

    async findAll({ page, limit }: Pagination) {
        // même tri que la base : date de début, puis id pour départager deux dates égales
        const sorted = [...this.events].sort((a, b) =>
            a.props.startDate.getTime() - b.props.startDate.getTime() || a.props.id.localeCompare(b.props.id)
        )
        const start = (page - 1) * limit
        return { events: sorted.slice(start, start + limit), total: this.events.length }
    }

    async update(event: Event) {
        this.events = this.events.map(e => (e.props.id === event.props.id ? event : e))
        return event
    }

    async delete(id: string) {
        this.events = this.events.filter(e => e.props.id !== id)
    }
}
