import cookieParser from "cookie-parser"
import cors from "cors"
import express from "express"
import { errorHandlerMiddleware } from "./middlewares/error-handler.middleware"
import { jsonApiResponseMiddleware } from "./middlewares/json-response.middleware"
import { authRouter } from "./auth/auth.routes"
import { eventRouter } from "./events/event.routes"

const app = express()

// l'adresse du front ; credentials : on accepte les cookies qu'il renvoie
app.use(cors({ origin: "http://localhost:5173", credentials: true }))
app.use(cookieParser()) // remplit req.cookies
app.use(jsonApiResponseMiddleware)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use("/auth", authRouter)
app.use("/events", eventRouter)

app.use((req, res) => res.jsonError("Route introuvable", 404))
app.use(errorHandlerMiddleware)

export default app
