import { asClass, asFunction, createContainer, InjectionMode } from "awilix"
import { CreateEventUseCase } from "../../application/usecases/create-event.usecase"
import { DeleteEventUseCase } from "../../application/usecases/delete-event.usecase"
import { GetEventUseCase } from "../../application/usecases/get-event.usecase"
import { ListEventsUseCase } from "../../application/usecases/list-events.usecase"
import { LoginUserUseCase } from "../../application/usecases/login-user.usecase"
import { RegisterUserUseCase } from "../../application/usecases/register-user.usecase"
import { UpdateEventUseCase } from "../../application/usecases/update-event.usecase"
import { createPrismaClient } from "../../infrastructure/database/prisma-client"
import { CategoryRepositoryDatabase } from "../../infrastructure/repositories/category-repository-database"
import { EventRepositoryDatabase } from "../../infrastructure/repositories/event-repository-database"
import { UserRepositoryDatabase } from "../../infrastructure/repositories/user-repository-database"
import { BcryptPasswordHasher } from "../../infrastructure/security/bcrypt-password-hasher"
import { JwtAuthenticator } from "../../infrastructure/security/jwt-authenticator"
import { JwtTokenGenerator } from "../../infrastructure/security/jwt-token-generator"
import { SystemDateGenerator } from "../../infrastructure/system-date-generator"
import { UuidGenerator } from "../../infrastructure/uuid-generator"
import { getEnv } from "./get-env"

// CLASSIC : awilix lit le NOM des paramètres de chaque constructeur
// constructor(eventRepository) reçoit ce qui est enregistré sous "eventRepository"
const container = createContainer({ injectionMode: InjectionMode.CLASSIC })

container.register({
    // asFunction : lus au premier besoin (les tests e2e les changent avant)
    jwtSecret: asFunction(() => getEnv("JWT_SECRET")).singleton(),
    prisma: asFunction(() => createPrismaClient(getEnv("DATABASE_URL"))).singleton(),

    eventRepository: asClass(EventRepositoryDatabase).singleton(),
    categoryRepository: asClass(CategoryRepositoryDatabase).singleton(),
    userRepository: asClass(UserRepositoryDatabase).singleton(),

    idGenerator: asClass(UuidGenerator).singleton(),
    dateGenerator: asClass(SystemDateGenerator).singleton(),
    passwordHasher: asClass(BcryptPasswordHasher).singleton(),
    tokenGenerator: asClass(JwtTokenGenerator).singleton(),
    authenticator: asClass(JwtAuthenticator).singleton(),

    registerUserUseCase: asClass(RegisterUserUseCase).singleton(),
    loginUserUseCase: asClass(LoginUserUseCase).singleton(),
    createEventUseCase: asClass(CreateEventUseCase).singleton(),
    listEventsUseCase: asClass(ListEventsUseCase).singleton(),
    getEventUseCase: asClass(GetEventUseCase).singleton(),
    updateEventUseCase: asClass(UpdateEventUseCase).singleton(),
    deleteEventUseCase: asClass(DeleteEventUseCase).singleton(),
})

export default container
