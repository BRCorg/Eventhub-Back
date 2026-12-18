import { ITokenGenerator, TokenPayload } from "../../domain/interfaces/token-generator.interface"

// Le "token" contient le payload en clair : le test peut vérifier ce qui a été signé
export class FakeTokenGenerator implements ITokenGenerator {
    generate(payload: TokenPayload) {
        return `token-${JSON.stringify(payload)}`
    }
}
