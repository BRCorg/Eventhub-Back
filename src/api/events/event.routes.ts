import { Router } from "express"
import { Role } from "../../domain/enums/role.enum"
import { createEvent, deleteEvent, getEvent, listEvents, updateEvent } from "./event.controller"
import { authMiddleware } from "../middlewares/auth.middleware"
import { authorizeRolesMiddleware } from "../middlewares/authorize-roles.middleware"

const router = Router()

// connecté (401 sinon) ET organisateur ou admin (403 sinon)
const organizerOrAdmin = [authMiddleware, authorizeRolesMiddleware(Role.ORGANIZER, Role.ADMIN)]

// lecture publique
router.get("/", listEvents)
router.get("/:id", getEvent)

// écriture protégée ; modifier / supprimer : en plus, seulement SON événement (sauf admin), vérifié dans le use case
router.post("/", ...organizerOrAdmin, createEvent)
router.put("/:id", ...organizerOrAdmin, updateEvent)
router.delete("/:id", ...organizerOrAdmin, deleteEvent)

export { router as eventRouter }
