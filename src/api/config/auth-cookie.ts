import { CookieOptions } from "express"

export const ACCESS_TOKEN_COOKIE = "accessToken"

export const accessTokenCookieOptions: CookieOptions = {
    httpOnly: true, // le JS du front ne peut pas le lire : une faille XSS ne pourra pas voler le token
    secure: process.env.NODE_ENV === "production", // HTTPS seulement, sauf en local (HTTP)
    sameSite: "lax", // pas envoyé quand un AUTRE site déclenche un POST chez nous (CSRF)
    maxAge: 24 * 60 * 60 * 1000, // 1 jour : la même durée que le token
}
