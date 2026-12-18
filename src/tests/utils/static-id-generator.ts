import { IIdGenerator } from "../../domain/interfaces/id-generator.interface"

// En test, l'id est connu à l'avance
export class StaticIdGenerator implements IIdGenerator {
    constructor(private readonly id: string = "event-1") {}

    generate(): string {
        return this.id
    }
}
