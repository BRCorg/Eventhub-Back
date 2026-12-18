// Une règle métier n'est pas respectée : l'API répond 400 avec ce message
export class DomainError extends Error {}

// Cas particuliers, que l'API traduit avec un code plus précis (409, 401)
export class EmailAlreadyUsedError extends DomainError {
    constructor() {
        super("Cet email est déjà utilisé")
    }
}

export class InvalidCredentialsError extends DomainError {
    constructor() {
        super("Email ou mot de passe incorrect")
    }
}

export class EventNotFoundError extends DomainError {
    constructor() {
        super("Événement introuvable")
    }
}

export class ForbiddenError extends DomainError {
    constructor() {
        super("Seul l'organisateur de l'événement ou un admin peut faire cette action")
    }
}
