# Contrat d'API : « Mes réservations » (029, US6)

Opération ajoutée à `specs/004-mobile-api/contracts/openapi.yaml` (version de l'API 1.11.0 → **1.12.0**), dans la même tâche que sa route `app/api/v1/me/reservations/route.ts` : `tests/domain/api-contract.test.ts` exige les deux ensemble. Research R17.

```yaml
  /me/reservations:
    get:
      tags: [auth]
      operationId: getMyReservations
      summary: Mes réservations, sur toutes les listes (depuis 1.12.0)
      description: |
        Les réservations faites avec le compte connecté, sur toutes les listes, dans l'ordre de la page
        compte du site (`listMyOffers`). Seules les réservations du compte : le mode « Ne pas voir les
        cadeaux réservés » (020) n'a rien à masquer. Les réservations faites sans connexion n'y sont pas.
      responses:
        "200":
          description: OK
          content:
            application/json:
              schema:
                type: object
                required: [reservations]
                properties:
                  reservations:
                    type: array
                    items: { $ref: "#/components/schemas/MyReservation" }
        "401": { $ref: "#/components/responses/Error" }
        "403": { $ref: "#/components/responses/Error" }

components:
  schemas:
    MyReservation:
      type: object
      required: [reservationId, itemId, itemName, listTitle, listReadToken, typeLabel, priceLabel, fromName, note, createdAt, groupGift]
      properties:
        reservationId: { type: string }
        itemId: { type: string }
        itemName: { type: string }
        listTitle: { type: string }
        listReadToken:
          type: string
          description: Vide si la liste n'existe plus ; l'app n'ouvre alors rien.
        typeLabel: { type: string }
        priceLabel:
          type: [string, "null"]
          description: Prix formaté dans la langue de la requête (`Accept-Language`), comme sur le site.
        fromName: { type: [string, "null"] }
        note: { type: [string, "null"] }
        createdAt: { type: string, format: date-time }
        groupGift:
          oneOf:
            - type: "null"
            - type: object
              required: [token, status, amountCents, remainingCents]
              properties:
                token: { type: string }
                status: { type: string, enum: [open, complete] }
                amountCents: { type: [integer, "null"], description: Part de la personne }
                remainingCents: { type: [integer, "null"], description: Ce qu'il reste à réunir }
```

Erreurs : `401` sans session ; `403` compte inactif (`activeUser`), comme les autres routes `/me`.

Après l'ajout : `npm --prefix mobile run api:types` régénère `mobile/src/api/schema.d.ts`.
