import { Event } from "../../domain/entities/event"
import { IEventRepository, Pagination } from "../../domain/interfaces/event-repository.interface"
import { PrismaClient, Event as EventRow } from "../../generated/prisma/client"

// Seul ce fichier connaît Prisma : le domaine et le use case ne voient que IEventRepository
export class EventRepositoryDatabase implements IEventRepository {
    constructor(private readonly prisma: PrismaClient) {}

    async save(event: Event) {
        await this.prisma.event.create({ data: toPersistence(event) })
        return event
    }

    async findById(id: string) {
        const row = await this.prisma.event.findUnique({ where: { id } })
        return row ? toDomain(row) : null
    }

    async findAll({ page, limit }: Pagination) {
        // pagination "offset" : on saute les pages précédentes (skip) et on en prend une (take)
        // tri par date, puis par id : deux événements à la même date gardent toujours le même ordre
        const [rows, total] = await this.prisma.$transaction([
            this.prisma.event.findMany({
                orderBy: [{ startDate: "asc" }, { id: "asc" }],
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.event.count(),
        ])
        return { events: rows.map(toDomain), total }
    }

    async update(event: Event) {
        await this.prisma.event.update({ where: { id: event.props.id }, data: toPersistence(event) })
        return event
    }

    async delete(id: string) {
        await this.prisma.event.delete({ where: { id } })
    }
}

// Mapping entité -> ligne de la table
const toPersistence = (event: Event): EventRow => ({ ...event.props })

// Mapping ligne de la table -> entité
const toDomain = (row: EventRow): Event => new Event({
    id: row.id,
    title: row.title,
    description: row.description,
    startDate: row.startDate,
    venueId: row.venueId,
    capacity: row.capacity,
    price: row.price,
    organizerId: row.organizerId,
    categoryId: row.categoryId,
    imageUrl: row.imageUrl,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
})
