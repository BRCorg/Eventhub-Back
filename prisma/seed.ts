import "dotenv/config"
import { createPrismaClient } from "../src/infrastructure/database/prisma-client"
import { BcryptPasswordHasher } from "../src/infrastructure/security/bcrypt-password-hasher"
import { UuidGenerator } from "../src/infrastructure/uuid-generator"

// Données de départ : les catégories de l'énoncé + un compte admin (on ne peut pas s'inscrire en admin)
const categories = [
    { id: "music", name: "Musique" },
    { id: "tech", name: "Tech" },
    { id: "sport", name: "Sport" },
]

const getEnv = (key: string) => {
    const value = process.env[key]
    if (!value) throw new Error(`Variable d'environnement manquante : ${key}`)
    return value
}

const main = async () => {
    const prisma = createPrismaClient(getEnv("DATABASE_URL"))

    // upsert : relancer le seed ne crée pas de doublon
    for (const category of categories) {
        await prisma.category.upsert({ where: { id: category.id }, update: { name: category.name }, create: category })
    }

    const hasher = new BcryptPasswordHasher()

    // un compte par rôle : l'admin (on ne peut pas s'inscrire en admin) + un organisateur et un participant pour la démo
    const upsertUser = async (email: string, password: string, firstname: string, role: "admin" | "organizer" | "participant") =>
        prisma.user.upsert({
            where: { email },
            update: {}, // un compte existant n'est pas modifié
            create: { id: new UuidGenerator().generate(), email, password: await hasher.hash(password), firstname, lastname: "EventHub", role },
        })

    await upsertUser(getEnv("ADMIN_EMAIL"), getEnv("ADMIN_PASSWORD"), "Admin", "admin")
    const organizer = await upsertUser("organisateur@eventhub.fr", getEnv("DEMO_PASSWORD"), "Orga", "organizer")
    await upsertUser("participant@eventhub.fr", getEnv("DEMO_PASSWORD"), "Participant", "participant")

    // 14 événements de démo (6 par page dans le front : 3 pages)
    for (const [index, event] of demoEvents.entries()) {
        const id = `demo-event-${String(index + 1).padStart(2, "0")}`
        const data = {
            ...event,
            description: event.description ?? "",
            startDate: new Date(event.startDate),
            organizerId: organizer.id,
            imageUrl: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        }
        await prisma.event.upsert({ where: { id }, update: {}, create: { id, ...data } })
    }

    console.log(`Seed OK : ${categories.length} catégories, 3 comptes, ${demoEvents.length} événements de démo`)
    await prisma.$disconnect()
}

const demoEvents: { title: string; description?: string; startDate: string; venueId: string; capacity: number; price: number; categoryId: string }[] = [
    { title: "Concert Jazz au Parc", description: "Quartet de jazz en plein air", startDate: "2027-01-10T19:00:00.000Z", venueId: "Parc de la Villette", capacity: 300, price: 15, categoryId: "music" },
    { title: "Meetup TypeScript", description: "Talks autour de TypeScript 7", startDate: "2027-01-14T18:30:00.000Z", venueId: "Station F", capacity: 120, price: 0, categoryId: "tech" },
    { title: "Semi-marathon de Lyon", startDate: "2027-01-24T08:00:00.000Z", venueId: "Place Bellecour", capacity: 2000, price: 35, categoryId: "sport" },
    { title: "Atelier React pour débutants", description: "Composants, hooks et Redux", startDate: "2027-02-03T14:00:00.000Z", venueId: "Campus Numérique", capacity: 25, price: 20, categoryId: "tech" },
    { title: "Festival Électro d'Hiver", startDate: "2027-02-12T21:00:00.000Z", venueId: "Docks de Marseille", capacity: 1500, price: 45, categoryId: "music" },
    { title: "Tournoi de basket 3x3", startDate: "2027-02-20T10:00:00.000Z", venueId: "Gymnase Jean Jaurès", capacity: 64, price: 5, categoryId: "sport" },
    { title: "Conférence sécurité web", description: "OWASP Top 10 et cookies httpOnly", startDate: "2027-03-02T09:30:00.000Z", venueId: "Cité des Congrès", capacity: 400, price: 0, categoryId: "tech" },
    { title: "Récital de piano", startDate: "2027-03-11T20:00:00.000Z", venueId: "Salle Pleyel", capacity: 800, price: 30, categoryId: "music" },
    { title: "Course de nuit 10 km", startDate: "2027-03-20T20:30:00.000Z", venueId: "Bords de Loire", capacity: 1000, price: 18, categoryId: "sport" },
    { title: "Hackathon IA", description: "48 h pour construire un prototype", startDate: "2027-04-03T09:00:00.000Z", venueId: "Epitech Paris", capacity: 150, price: 0, categoryId: "tech" },
    { title: "Chorale de printemps", startDate: "2027-04-12T18:00:00.000Z", venueId: "Église Saint-Eustache", capacity: 250, price: 0, categoryId: "music" },
    { title: "Initiation escalade", startDate: "2027-04-25T15:00:00.000Z", venueId: "Arkose Montreuil", capacity: 20, price: 25, categoryId: "sport" },
    { title: "DevOps Day", description: "Docker, CI/CD et bases de données", startDate: "2027-05-06T09:00:00.000Z", venueId: "Palais des Congrès", capacity: 600, price: 60, categoryId: "tech" },
    { title: "Fête de la musique (avant-première)", startDate: "2027-06-20T18:00:00.000Z", venueId: "Place de la République", capacity: 5000, price: 0, categoryId: "music" },
]

main()
