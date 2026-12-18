import { NextFunction, Request, Response } from "express"
import container from "../config/dependency-injection"
import { CreateEventDTO } from "./event.dto"
import { RequestValidator } from "../utils/validate-request"

export const createEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { errors, input } = await RequestValidator(CreateEventDTO, req.body)
        if (errors) {
            return res.jsonError(errors, 400)
        }

        const id = await container.resolve("createEventUseCase").execute({
            title: input.title,
            description: input.description ?? "",
            startDate: input.startDate,
            venueId: input.venueId,
            capacity: input.capacity,
            price: input.price,
            categoryId: input.categoryId,
            imageUrl: input.imageUrl,
            organizerId: req.user?.userId ?? null, // l'utilisateur du cookie, jamais le body
        })

        return res.jsonSuccess({ id }, 201)
    } catch (error) {
        next(error) // DomainError -> 400
    }
}

// GET /events?page=2&limit=10 (public)
export const listEvents = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await container.resolve("listEventsUseCase").execute({
            page: Number(req.query.page ?? 1), // "abc" donne NaN : refusé par le use case (400)
            limit: Number(req.query.limit ?? 10),
        })

        return res.jsonSuccess({
            items: result.events.map(event => event.props),
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: result.totalPages,
        })
    } catch (error) {
        next(error)
    }
}

// GET /events/:id (public)
export const getEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const event = await container.resolve("getEventUseCase").execute(req.params.id)
        return res.jsonSuccess(event.props)
    } catch (error) {
        next(error) // EventNotFoundError -> 404
    }
}

// PUT /events/:id : tous les champs, même DTO que la création
export const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { errors, input } = await RequestValidator(CreateEventDTO, req.body)
        if (errors) {
            return res.jsonError(errors, 400)
        }

        const event = await container.resolve("updateEventUseCase").execute({
            eventId: req.params.id,
            requesterId: req.user!.userId, // authMiddleware est passé avant
            requesterRole: req.user!.role,
            title: input.title,
            description: input.description ?? "",
            startDate: input.startDate,
            venueId: input.venueId,
            capacity: input.capacity,
            price: input.price,
            categoryId: input.categoryId,
            imageUrl: input.imageUrl,
        })

        return res.jsonSuccess(event.props)
    } catch (error) {
        next(error) // 404, 403 ou 400
    }
}

// DELETE /events/:id
export const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        await container.resolve("deleteEventUseCase").execute({
            eventId: req.params.id,
            requesterId: req.user!.userId,
            requesterRole: req.user!.role,
        })

        return res.status(204).end() // 204 : fait, rien à renvoyer
    } catch (error) {
        next(error)
    }
}
