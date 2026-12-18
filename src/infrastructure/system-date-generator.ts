import { IDateGenerator } from "../domain/interfaces/date-generator.interface"

// En vrai, "maintenant" c'est l'heure du serveur (en test : FixedDateGenerator)
export class SystemDateGenerator implements IDateGenerator {
    now() {
        return new Date()
    }
}
