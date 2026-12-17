# fintech-checkout-ui

Interfaz de checkout fintech (**VaultPay**) construida con React, Vite y TypeScript estricto. Incluye cálculo monetario exacto con `decimal.js`, validación de tarjetas (Luhn, marca, vencimiento y CVV dinámico), gestión de stock en tiempo real, simulación asíncrona de pasarela de pago y pruebas automatizadas con Vitest + React Testing Library.

## Requisitos previos

- **Node.js**: `>= 20.0.0`
- **npm**: incluido con Node.js 20+

## Instalación y ejecución

```bash
git clone <url-del-repositorio>/fintech-checkout-ui.git
cd fintech-checkout-ui
npm install
```

### Comandos disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo de Vite |
| `npm run build` | Verifica tipos (`tsc --noEmit`) y genera el bundle de producción |
| `npm run typecheck` | Ejecuta verificación estricta de TypeScript sin emitir archivos |
| `npm test` | Ejecuta la suite completa de pruebas unitarias e integración (`vitest run`) |

## Tarjetas de prueba (válidas por Luhn)

Usa cualquier fecha de vencimiento vigente (`MM/AA`, por ejemplo `12/29`) junto con las siguientes tarjetas de prueba:

| Escenario | Marca | Número de tarjeta | CVV | Resultado esperado |
| --- | --- | --- | --- | --- |
| Pago aprobado | Visa | `4242 4242 4242 4242` | `123` | Aprobado (`TXN-...`, `•••• 4242`) |
| Pago aprobado | Mastercard (51–55) | `5555 5555 5555 4444` | `123` | Aprobado (`TXN-...`, `•••• 4444`) |
| Pago aprobado | Mastercard (2221–2720) | `2221 0000 0000 0009` | `123` | Aprobado (`TXN-...`, `•••• 0009`) |
| Pago aprobado | American Express | `3782 8224 6310 005` | `1234` | Aprobado (`TXN-...`, `•••• 0005`) |
| Tarjeta rechazada | Visa | `4000 0000 0000 0002` | `123` | Error `CARD_DECLINED` (permite reintentar) |
| Tarjeta rechazada (`0000`) | Visa | `4000 0000 0002 0000` | `123` | Error `CARD_DECLINED` (permite reintentar) |
| Error de red (`9999`) | Visa | `4000 0000 0006 9999` | `123` | Error `NETWORK_ERROR` (permite reintentar) |


## Arquitectura

El principio rector es la **separación estricta entre la capa de presentación (React)**, las **reglas puras de dominio** (`money.ts`, `cardValidation.ts`) y la **frontera de seguridad**: los datos sensibles (`PAN` y `CVV`) viven únicamente en memoria efímera del formulario y se eliminan en el instante en que se aprueba el pago.

```mermaid
flowchart TB
    User["Usuario"]

    subgraph UI["fintech-checkout-ui (React + TypeScript)"]
        direction TB
        App["App.tsx (Orquestador)<br/>Estado de producto, stock y flujo<br/>(Catálogo -> Pago -> Recibo)"]

        subgraph Components["Componentes de Presentación"]
            Prod["ProductSummary.tsx<br/>Imagen, stock y selector 1..stock<br/>Botón 'Comprar'"]
            Form["PaymentForm.tsx<br/>Validación onBlur/onSubmit · ARIA<br/>Bloqueo doble envío · Limpieza PAN/CVV"]
            Receipt["OrderReceipt.tsx<br/>TXN ID · Total · Solo last4 + marca<br/>Botón 'Realizar otra compra'"]
        end

        subgraph Pure["Lógica Pura (Sin dependencia de React)"]
            Money["money.ts<br/>Cálculos exactos con Decimal.js"]
            CardVal["cardValidation.ts<br/>Luhn · Marca · Vencimiento · CVV · Email"]
        end

        PaySvc["paymentService.ts (Simulador ~1.5s)<br/>Aprobado · CARD_DECLINED · NETWORK_ERROR"]
    end

    Storage["localStorage / sessionStorage / console.log<br/>(PROHIBIDO: siempre vacío)"]

    User --> Prod
    Prod --> Money
    Prod -- "Clic en Comprar" --> App
    App --> Form
    Form --> CardVal
    Form -- "Submit válido" --> PaySvc
    PaySvc -- "Rechazo / Error red" --> Form
    PaySvc -- "Aprobado (solo last4 + TXN)" --> App
    App -- "Descuenta stock y limpia PAN/CVV" --> Receipt
    Form -. "Nunca persiste ni loguea" .-x Storage
    PaySvc -. "Nunca persiste ni loguea" .-x Storage
```

## Decisiones Técnicas, Seguridad Fintech y Accesibilidad

- **Aritmética monetaria exacta con `decimal.js`**: todos los cálculos de subtotal y total pasan por `src/utils/money.ts` usando `Decimal`, evitando imprecisiones de punto flotante IEEE 754 (como `0.1 + 0.2 !== 0.3` o redondeos erróneos en multiplicaciones como `49.99 * 3`).
- **Cero persistencia y cero logs de datos sensibles**: el PAN completo y el CVV nunca se escriben en `localStorage`, `sessionStorage` ni `console.log`. Al aprobarse el pago, el estado del formulario se limpia de inmediato en memoria y el comprobante conserva únicamente `last4` y la marca.
- **Separación de lógica pura vs. capa React**: las validaciones (`src/utils/cardValidation.ts`), utilidades monetarias (`src/utils/money.ts`) y la pasarela simulada (`src/services/paymentService.ts`) son módulos puros de TypeScript desacoplados de React, con `"strict": true`, `noUncheckedIndexedAccess` y cero usos de `any`. La función `validateExpiry` acepta `now?: Date` y `processPayment` acepta `delayMs?: number` para pruebas determinísticas y rápidas.
- **Prevención de doble envío y control de stock**: durante el procesamiento del pago se deshabilitan el botón de envío, los campos del formulario y los controles de cantidad, con una guardia adicional en `handleSubmit`. Al confirmarse una compra, el stock del producto se descuenta automáticamente y se refleja al iniciar una nueva compra (mostrando estado `Agotado` si llega a `0`).
- **Accesibilidad (ARIA y teclado)**: cada campo cuenta con `<label htmlFor>`, `aria-invalid`, `aria-describedby` enlazado a mensajes de error con `role="alert"`, atributos `autoComplete` estándar (`cc-name`, `email`, `cc-number`, `cc-exp`, `cc-csc`), regiones `aria-live="polite"` para cantidad, stock y total, alto contraste y foco visible (`:focus-visible`).
