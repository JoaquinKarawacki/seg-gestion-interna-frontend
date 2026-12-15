# CONTEXTO_CLAUDE_CODE.md
# seg-gestion-interna-frontend

Documento de referencia obligatorio para Claude Code. Leer completo antes de escribir cualquier línea de código. Es el equivalente de `contexto-gestion-interna-backend.md` (repo hermano `gestion-interna-backend`, misma carpeta padre `gestion-interna-seg/`) pero para el frontend — mismo criterio: se actualiza al cierre de cada fase verificada.

> **Para el estado más reciente (al 2026-11-19), ir directo a la sección "Multi-rol, código PI, categorías de OC, exportaciones Excel y ajustes (2026-10-27 → 2026-11-19)"** cerca del final. Las secciones están en orden cronológico; cuando dos se contradicen, gana la más nueva. Ojo: Tarea, Rubro y el `#N` de proyecto ya no existen en el front.

---

## Visión general del sistema

Panel de gestión interna de SEG Ingeniería. Consume la API REST de `gestion-interna-backend` (NestJS + Prisma, repo separado, sin prefijo `/api`). Reemplaza planillas Excel de procesos administrativos — el primer módulo real es **Órdenes de Compra (OC)**.

No existe todavía ningún módulo terminado más allá de las fundaciones (login + shell). Este documento es la fuente de verdad para retomar el trabajo sin tener que re-explorar el backend ni los repos hermanos de nuevo.

Repos relacionados de la misma empresa (SEG Ingeniería), usados como referencia de patrones ya validados:
- `gestion-interna-backend` — este backend (repo hermano en la misma carpeta padre).
- `mvp-control-de-equipos-seg/frontend-control-de-equipos-seg` — **repo de referencia principal**, Next.js 16 + TypeScript, patrón de auth/cliente HTTP/uploads más maduro. Se copian sus piezas base casi literal (ver sección "Piezas copiadas de repos hermanos").
- `mvp-licencias-seg/licencias-frontend` — Next.js + JavaScript, patrón más simple, **no se usa como base** (menos maduro: fetch manual sin React Query, sin `@theme` de Tailwind, sin uploads).

---

## Decisiones de arquitectura no negociables (ya tomadas, no reabrir sin razón nueva)

### 1. TypeScript sí, a pesar de que la guía de estilos original dice "sin TypeScript"
La guía de estilos que dio el usuario (`GUIA_ESTILOS.md`, ver más abajo) es en realidad la del **sitio público de marketing de SEG**, un proyecto distinto y más simple. Para este panel interno —formularios complejos, roles, máquina de estados de 8 valores en OC, backend 100% tipado— se decidió con el usuario usar TypeScript. Confirmado explícitamente en sesión.

### 2. Sin shadcn/ui — todo a mano
Decisión explícita del usuario: nada de librerías de componentes. Todo se construye siguiendo los patrones JSX de la guía de estilos (colores, tipografía, botones, cards), adaptados donde la guía no cubre necesidades de panel (tablas, formularios, badges de estado, modales).

### 3. 100% client-side — sin Server Actions, sin Route Handlers propios, sin `proxy.ts`/`middleware.ts`
Esta es la desviación más importante respecto a lo que recomienda por defecto la skill de Next.js (que empuja a Server Components + Server Actions + cookies httpOnly). Se decidió **no** seguir esa recomendación genérica y en cambio replicar el patrón **dos veces validado** en esta empresa (los dos repos hermanos resuelven Next.js + backend NestJS separado así):
- JWT guardado en `localStorage` (namespaced: `seg_gi_token`, `seg_gi_usuario`).
- Sesión manejada con Context API (`ProveedorAuth`/`useAuth`), hidratada en un `useEffect` tras el montaje (no se puede leer `localStorage` durante el render en servidor).
- Fetch directo desde Client Components a la API NestJS separada — todas las páginas bajo `(app)/` son Client Components.
- Sin `middleware.ts`/`proxy.ts`: protección de rutas 100% client-side vía componentes wrapper (`RequiereSesion`, `RequiereRol`), no a nivel de red.
- `NEXT_PUBLIC_API_URL` es necesariamente pública (no hay capa de servidor propia que oculte la URL del backend) — no es un descuido, es la consecuencia directa de esta arquitectura.

**Por qué se aceptó el trade-off de seguridad** (XSS podría robar el token de `localStorage`, a diferencia de una cookie httpOnly): es el mismo trade-off ya aceptado dos veces por este equipo en los repos hermanos, y coherente con el criterio que el usuario ya fijó sobre el backend (bug #1 del audit de QA: "empresa chica, todos se conocen, no vale la pena mitigar ese vector" — ver `contexto-gestion-interna-backend.md`).

**No reabrir esta decisión** salvo que el usuario lo pida explícitamente — ya se evaluó la alternativa "a la Next.js" y se descartó a propósito.

### 4. Sin paginación real en las listas
El backend no pagina de verdad — todo `GET` de listado trae todo el dataset y el envoltorio `{datos, total, pagina, porPagina}` siempre trae `pagina: 1, porPagina: datos.length`. El frontend no debe implementar controles de paginación que llamen al backend con `?pagina=`; si en algún momento una lista crece demasiado (ej. `/ordenes-compra` con miles de filas), la paginación tendría que ser client-side sobre el array ya traído, o esperar a que el backend la implemente de verdad primero.

---

## Guía de estilos SEG — qué se reusa literal y qué se adapta

El usuario pegó una guía de estilos completa (`GUIA_ESTILOS.md`, no versionada en este repo, ver el mensaje original en el historial de la sesión donde se creó el proyecto) que describe el sitio público de marketing SEG (Next.js con hero-sliders, anclas de sección, breadcrumbs, footer institucional). Ese sitio **no es este proyecto** — es otro repo que no existe localmente en `SEG/gestion-interna-seg/`. Se adaptó así:

**Se reusa literal:**
- Paleta de colores: `#ca3517` (rojo SEG), `#a82d12` (rojo oscuro/hover), `#8a2410` (rojo profundo), `#000000` (negro), `#1a1a1a` (casi negro/footer). Prohibido cualquier color temático de Tailwind (`sky`, `amber`, `green`, `blue`, `purple`) para diferenciar contenido — solo rojo + grises neutros.
- Tipografía: Red Hat Display vía `next/font/google`, pesos 300-900, variable CSS `--font-red-hat`.
- Escala tipográfica, botones (`rounded-full`, mismas clases de padding/hover), patrón de cards (cabecera roja, borde-top rojo), patrón de encabezado de sección (ícono rojo + `h2` + línea `w-16 h-1 bg-seg-rojo`), alternancia `bg-white`/`bg-gray-50`.

**Se adapta (la guía es de un sitio sin tablas/formularios/estados):**
- Sin hero-slider ni "Hero de página interior" con breadcrumb en cada pantalla — en su lugar `EncabezadoApp` fijo (barra roja + nav negra) + título de página simple.
- Sin navegación interna por anclas sticky — el detalle de una OC (a construir en Fase 3) usa tabs normales entre Datos / Historial / Comentarios, no scroll-anchors.
- Íconos: la guía especifica SVG propios en `viewBox="0 0 64 64"` (arte custom del sitio de marketing, que no tenemos). Se usan en cambio íconos simples `viewBox="0 0 24 24"` estilo stroke (mismo criterio de "SVG inline, sin librerías, `fill`/`stroke="currentColor"`, `aria-hidden="true"`", solo que con un grid de diseño distinto porque no hay acceso al set de arte original). Ver `components/ui/Iconos.tsx`.
- Badges de estado de OC (8 valores de `EstadoOC`): la guía prohíbe colores temáticos — se resuelve con el componente `Insignia` (copiado del repo hermano, ver abajo) que solo usa 5 tonos monocromáticos: `gris | negro | apagado | rojo | rojo-outline`. Mapeo propuesto (a aplicar en Fase 3, todavía no implementado):
  - `BORRADOR` → gris · `PENDIENTE` → rojo-outline · `EN_CONSULTA` → apagado · `APROBADO` → negro · `RECHAZADO` → rojo sólido (terminal negativo) · `PAGO_OBSERVADO` → rojo-outline · `PAGADO` → negro (terminal positivo) · `ANULADO` → apagado (terminal, muted). Diferenciar además por ícono, nunca solo por color.
- Tablas: sin patrón en la guía (el sitio de marketing no tiene tablas) — se construyó `Tabla`/`TablaEncabezadoCelda`/`TablaCelda`/`TablaFila` genéricos con el mismo lenguaje visual.
- Sin dark mode: la guía no define uno, y se removió el bloque `@media (prefers-color-scheme: dark)` que traía el scaffolding de `create-next-app` por defecto — la app es de tema fijo claro.

---

## Mapa completo de la API del backend (fuente de verdad — no hace falta re-explorar el backend)

Relevado exhaustivamente en sesión (ver también `contexto-gestion-interna-backend.md` del repo hermano para el detalle de reglas de negocio). Resumen operativo para el frontend:

### Generalidades
- **Sin prefijo global** (`main.ts` no llama `setGlobalPrefix`) → rutas tal cual, sin `/api`.
- **CORS**: abierto en dev (`NODE_ENV !== 'production'`); en producción solo permite `FRONTEND_URL`.
- **Envoltorio de respuesta única**: `{ datos: T, mensaje: string }` — ver `lib/tipos/respuesta-api.ts` (`RespuestaExitosa<T>`).
- **Envoltorio de lista**: `{ datos: T[], total, pagina, porPagina }` — **sin paginación real** (ver arriba). Ver `RespuestaLista<T>`.
- **Errores**: shape propio del filtro global, siempre `{ error: string, mensaje: string }` (código + mensaje en español ya armado, mensajes de validación ya joineados con `"; "` server-side). **Excepción**: errores de `ParseFilePipe` (validación de PDF en uploads) pueden no pasar por el filtro custom y traer el shape default de Nest (`{ message: string | string[] }`). El cliente HTTP (`lib/http/cliente.ts`) ya maneja ambos casos.
- **Roles**: `SOLICITANTE | ENCARGADO | PAGOS | ADMIN`.
- **JWT**: payload `{ sub, email, rol, sectorId, sectoresEncargado, iat, exp }` (`sectoresEncargado` agregado 2026-09-22, ver sección dedicada más abajo). La respuesta de `POST /auth/login` **no** incluye `sectorId`/`sectoresEncargado` en `usuario` — el frontend los extrae decodificando el JWT (`jwt-decode`, ver `lib/auth/api.ts`).
- **Pipe de validación global**: `whitelist + forbidNonWhitelisted + transform` — cualquier campo no declarado en el DTO del backend hace fallar la request con 400. Ojo con esto al construir formularios: nunca mandar campos "de más" (ej. nunca mandar `clienteId`/`proyectoId`/`tareaId`/`solicitanteId` en el form de crear OC, se derivan server-side).

### Auth
| Método | Ruta | Auth | Body | Respuesta |
|---|---|---|---|---|
| POST | `/auth/login` | pública | `{email, contrasena}` | `{token, usuario:{id,nombre,email,rol}}` |
| GET | `/auth/perfil` | JWT (cualquier rol) | — | `{id,nombre,email,rol}` |

Error login: 401 `CREDENCIALES_INVALIDAS`. Ya implementado en `lib/auth/api.ts` + `lib/auth/contexto.tsx`.

### Usuarios (`/usuarios`) — ADMIN salvo `mi-contrasena`
CRUD estándar. `PATCH /usuarios/mi-contrasena` (cualquier rol autenticado): `{contrasenaActual, contrasenaNueva}`. Campos: `nombre, email, contrasena(solo crear), rol, sectorId?, sectoresEncargadoIds?(array, reemplaza la lista completa), activo?(solo actualizar)`. Baja es **lógica** (`activo=false`), nunca DELETE físico real en negocio aunque el endpoint HTTP es `DELETE`. Errores: 409 `EMAIL_YA_REGISTRADO`, 404 `USUARIO_NO_ENCONTRADO`, 401 `CONTRASENA_ACTUAL_INCORRECTA`.

### Sectores (`/sectores`) — ADMIN todo
`{nombre}` (único). Errores: 409 `SECTOR_YA_EXISTE`, 422 `SECTOR_CON_USUARIOS_ASIGNADOS` / `SECTOR_CON_ORDENES_COMPRA_ASOCIADAS` al eliminar.

### Clientes (`/clientes`) — cualquier rol autenticado
`{nombre, rut, email?, telefono?}`. Errores: 409 `CLIENTE_YA_EXISTE`, 422 `CLIENTE_CON_PROYECTOS_ASOCIADOS`/`CLIENTE_CON_ORDENES_COMPRA_ASOCIADAS`.

### Proveedores (`/proveedores`) — mixto
`GET`/`POST`: cualquier rol. `PATCH`/`DELETE`: `ADMIN, PAGOS, ENCARGADO`. Campos: `{nombre, rut, email?, telefono?, banco, tipoCuenta: TipoCuentaBancaria, numeroCuenta}` — banco/tipoCuenta/numeroCuenta **siempre obligatorios**. Errores: 409 `PROVEEDOR_YA_EXISTE`, 422 `PROVEEDOR_CON_COTIZACIONES_ASOCIADAS`/`PROVEEDOR_CON_ORDENES_COMPRA_ASOCIADAS`.

### Proyectos (`/proyectos`) — cualquier rol autenticado
`{nombre, clienteId}`. Errores: 404 `CLIENTE_NO_ENCONTRADO` (FK inválida), 422 al eliminar (`PROYECTO_CON_COTIZACIONES_ASOCIADAS`/`_CON_TAREAS_ASOCIADAS`/`_CON_ORDENES_COMPRA_ASOCIADAS`).

### Tareas — rutas repartidas entre `/tareas` y `/proyectos/:proyectoId/tareas`
`{nombre, proyectoId}` al crear. **`ActualizarTareaDto` exige `nombre` obligatorio** (no opcional, a diferencia del resto de los módulos). Errores: 404 `TAREA_NO_ENCONTRADA`/`PROYECTO_NO_ENCONTRADO`, 422 `TAREA_CON_REGISTROS_ASOCIADOS`.

### Cotizaciones — versionado inmutable, sin PATCH/DELETE
**Actualizado 2026-09-14 (estado vigente, ver historial de cambios en "Cambio de modelo" y "Costos y ejecución" más abajo):** Rutas: `/cotizaciones/:id`, `/cotizaciones/:id/archivo` (PDF, `StreamableFile`), `/proyectos/:proyectoId/cotizaciones`, `/tareas/:tareaId/cotizaciones[/activa]`, `POST /cotizaciones` (**multipart**, campo `archivo` opcional, PDF máx 10MB). Body: `{proyectoId, tareaId, proveedorId, montoTotal: number, moneda: Moneda, ivaIncluido: boolean}` — `tareaId` es **obligatorio** desde el 2026-08-20 (ya no existe la cotización general a nivel proyecto, ver "Cambio de modelo" más abajo), y **no existe** `GET /proyectos/:proyectoId/cotizaciones/activa` (se borró en el mismo cambio). Cada `POST` marca la versión anterior de esa misma tarea como `REEMPLAZADA` automáticamente (lógica server-side). Respuesta: `{id, proyectoId, tareaId, proveedorId, montoTotal: string /* Decimal */, moneda, ivaIncluido, estado, archivoPdfRuta}`. Errores: 404 `COTIZACION_NO_ENCONTRADA`/`COTIZACION_ACTIVA_NO_ENCONTRADA`/`PROYECTO_O_PROVEEDOR_NO_ENCONTRADO`, 422 `TAREA_NO_PERTENECE_AL_PROYECTO`.

### Órdenes de Compra (`/ordenes-compra`) — módulo completo (Fase 3)
CRUD + 7 endpoints de transición + comentarios + historial. **Sin `@Roles` en el CRUD** — el control fino está en el service: `actualizar`/`eliminar` solo si `estado === BORRADOR` **y** (solicitante dueño, o mismo sector, o ADMIN); si no, 403 `SIN_PERMISO_SOBRE_ORDEN_COMPRA` / 409 `ORDEN_COMPRA_NO_ES_BORRADOR`.

- `POST /ordenes-compra` — **multipart**, campo `factura` opcional (PDF ≤10MB). Body: `{tipo: TipoOC, fecha: ISO string, sectorId, proveedorId, cotizacionId?, moneda, monto: number, concepto, formaPago, pagaIva: boolean, ivaIncluido: boolean, observaciones?}`. **Nunca mandar** `clienteId`/`proyectoId`/`tareaId`/`solicitanteId` — se derivan.
- `PATCH /ordenes-compra/:id` — JSON normal (no toca factura), mismos campos opcionales.
- `PATCH /ordenes-compra/:id/factura` — multipart, `factura` **obligatoria**.
- `GET /ordenes-compra/:id/factura` — `StreamableFile` PDF.
- `DELETE /ordenes-compra/:id` — 422 `ORDEN_COMPRA_CON_COMENTARIOS_ASOCIADOS` si ya tiene comentarios.
- Validaciones de negocio (solo si hay `cotizacionId`): proveedor debe coincidir con el de la cotización (422 `PROVEEDOR_NO_COINCIDE_CON_COTIZACION`), suma de montos de OCs vinculadas no debe superar `cotizacion.montoTotal` (422 `MONTO_EXCEDE_COTIZACION`).
- Respuesta (`RespuestaOrdenCompraDto`): `{id, numero, tipo, fecha, solicitanteId, sectorId, proveedorId, clienteId, proyectoId, tareaId, cotizacionId, moneda, monto: string, concepto, formaPago, pagaIva, ivaIncluido, observaciones, facturaPdfRuta, estado}`.

**Transiciones de estado** (`/ordenes-compra/:id/{enviar|aprobar|rechazar|observar-pago|resolver-observacion|confirmar-pago|anular}`, todas `POST`, `HttpCode 200`, más `GET /ordenes-compra/:id/historial`):

| Endpoint | Roles | Body | Chequeo extra |
|---|---|---|---|
| `enviar` | cualquiera | — | BORRADOR→PENDIENTE |
| `aprobar` | ENCARGADO | — | mismo sector (403 `SIN_PERMISO_SOBRE_SECTOR`) |
| `rechazar` | ENCARGADO | `{motivo}` obligatorio | mismo sector |
| `observar-pago` | PAGOS | `{motivo}` obligatorio | — |
| `resolver-observacion` | PAGOS | `{motivo?}` opcional | — |
| `confirmar-pago` | PAGOS | — | — |
| `anular` | ADMIN, ENCARGADO | `{motivo}` obligatorio | si ENCARGADO, mismo sector; ADMIN sin restricción |
| `historial` (GET) | cualquiera | — | lista `{id, estadoAnterior, estadoNuevo, usuarioId, motivo, creadoEn}` |

Tabla completa de transiciones válidas (para decidir qué botones mostrar según `orden.estado`):
```
BORRADOR        → [PENDIENTE, ANULADO]
PENDIENTE       → [EN_CONSULTA, APROBADO, RECHAZADO, ANULADO]
EN_CONSULTA     → [PENDIENTE, ANULADO]
APROBADO        → [PAGO_OBSERVADO, PAGADO, ANULADO]
RECHAZADO       → []  (terminal)
PAGO_OBSERVADO  → [APROBADO, ANULADO]
PAGADO          → []  (terminal)
ANULADO         → []  (terminal)
```
Error genérico de transición inválida: 409 `TRANSICION_INVALIDA`.

**Importante**: `EN_CONSULTA`↔`PENDIENTE` **no tienen endpoint HTTP propio** — se disparan automáticamente al comentar (`POST /ordenes-compra/:id/comentarios`, `{texto}`): si un ENCARGADO del sector comenta una OC en PENDIENTE → pasa a EN_CONSULTA; si el solicitante comenta una OC en EN_CONSULTA → vuelve a PENDIENTE. **El frontend debe refrescar la OC después de postear un comentario**, el estado puede haber cambiado como efecto lateral.

### Auditoría (`/auditoria`) — solo ADMIN
`GET /auditoria?accion=&entidad=&usuarioEmail=` (filtros opcionales). Respuesta: `{id, usuarioId, usuarioEmail, accion, descripcion, entidad, entidadId, creadoEn}`. Catálogo completo de `accion` disponible en `ACCIONES_AUDITORIA` del backend (`src/auditoria/acciones-auditoria.constantes.ts`) — útil para un `<select>` de filtro, no se copió acá porque es largo, revisar ese archivo si se construye la pantalla de Auditoría (Fase 4).

### Notificaciones
Sin endpoints REST — el frontend no consume nada de este módulo directamente (mails automáticos por evento, transparente).

---

## Enums completos (usar estos valores literales exactos)

```ts
RolUsuario:          "SOLICITANTE" | "ENCARGADO" | "PAGOS" | "ADMIN"
TipoCuentaBancaria:  "CAJA_AHORRO" | "CUENTA_CORRIENTE" | "EXTERIOR"
Moneda:              "UYU" | "USD" | "EUR"
EstadoCotizacion:    "ACTIVA" | "REEMPLAZADA"
TipoOC:               "ARTICULO" | "SERVICIO"                                                        ← pendiente, Fase 3
FormaPago:            "CONTADO_CONTRA_ENTREGA" | "TARJETA_CREDITO" | "DIFERIDO" | "GIRO_RED_COBRANZA" | "TRANSFERENCIA_BANCARIA"  ← pendiente, Fase 3
EstadoOC:             "BORRADOR" | "PENDIENTE" | "EN_CONSULTA" | "APROBADO" | "RECHAZADO" | "PAGO_OBSERVADO" | "PAGADO" | "ANULADO"  ← pendiente, Fase 3
```
`RolUsuario` → `lib/auth/tipos.ts` (Fase 0). `TipoCuentaBancaria` → `lib/proveedores/tipos.ts` (Fase 1). `Moneda` y `EstadoCotizacion` → `lib/cotizaciones/tipos.ts` (Fase 2). Faltan `TipoOC`, `FormaPago`, `EstadoOC`, se agregan en Fase 3 cuando se construya OC.

---

## Piezas copiadas/adaptadas de `frontend-control-de-equipos-seg` (repo hermano)

Ya implementadas en este repo, con estos ajustes respecto al original (el backend de ese repo hermano es distinto al nuestro):

1. **`lib/http/cliente.ts`**: función `peticion<T>()`/`peticionBinaria()` copiada casi literal, con dos ajustes obligatorios:
   - `URL_BASE` default `http://localhost:3000` **sin** `/api` (nuestro backend no tiene prefijo global; el hermano sí).
   - `normalizarMensaje` lee `datos?.mensaje` (shape de nuestro `ExcepcionGlobalFiltro`) con fallback a `datos?.message` (por si un error de `ParseFilePipe` no pasa por el filtro custom) — el hermano solo lee `.message` porque su backend no tiene filtro propio.
   - Se agregó también `codigo: string | null` a `ErrorApi` (el código `error` del backend, ej. `"TRANSICION_INVALIDA"`) para poder discriminar casos específicos en la UI más adelante (útil en Fase 3 para mensajes de error a medida en vez de solo mostrar el mensaje genérico).
2. **`lib/auth/contexto.tsx`**: patrón `ProveedorAuth`/`useAuth` copiado tal cual (hidratación en `useEffect`, `jwt-decode` para validar `exp`, `registrarManejadorExpiracion` para logout automático en 401). Diferencias: nuestro login devuelve `{token, usuario}` (no `{access_token, usuario}`), y se suma la extracción de `sectorId` desde el JWT decodificado en `lib/auth/api.ts` (no viene en el `usuario` de la respuesta de login). El contexto expone `{usuario, cargando, iniciarSesion, cerrarSesion}` — **no expone `token`** (a diferencia del hermano) porque nada lo necesita fuera de `lib/http/cliente.ts`, que lee `localStorage` directo vía `obtenerToken()`.
3. **`components/layout/RequiereSesion.tsx` / `RequiereRol.tsx`**: mismo patrón (`RequiereSesion` redirige a `/login` si no hay sesión tras cargar; `RequiereRol` bloquea con mensaje si el rol no alcanza, no oculta la ruta).
4. **`components/ui/Insignia.tsx`**: copiado literal, 5 tonos (`gris|negro|apagado|rojo|rojo-outline`) — ya alineados con los nombres de color de nuestro `@theme` (`--color-seg-rojo`).
5. **Lint gotcha heredado**: el hook `useEffect` que hidrata la sesión desde `localStorage` dispara `react-hooks/set-state-in-effect` en el linter de Next 16 — se resuelve con `// eslint-disable-next-line react-hooks/set-state-in-effect` (mismo comentario que ya usaba el repo hermano), **solo en la rama `if` que setea sesión válida** — la rama `else` no lo necesitó (el linter no lo marcó ahí, no agregar el disable de más o queda un "unused eslint-disable directive").
6. **Patrón de upload multipart** (`lib/documentos/{tipos,api,hooks}.ts` del hermano) — adaptado en Fase 2 a `lib/cotizaciones/{tipos,api,hooks}.ts` para subir el PDF de cotización. Mismo criterio: `FormData` directo vía `.set()` (nunca `JSON.stringify`), constantes `TIPO_ARCHIVO_COTIZACION_ACEPTADO = "application/pdf"` y `TAMANO_MAXIMO_ARCHIVO_COTIZACION_BYTES = 10 * 1024 * 1024` (coincide con el límite real del backend), validación de tipo/tamaño client-side en el `register(..., {validate})` de React Hook Form antes de subir, descarga vía `peticionBinaria` + blob + `<a download>` (mismo motivo: un `<a>` normal no manda `Authorization`). **Pendiente para Fase 3**: mismo patrón para `lib/ordenes-compra/` (factura).
   - Gotcha de sesión (no del código): al probar el upload con `curl` desde Git Bash en Windows, `-F archivo=@/tmp/...` falla con `curl: (26) Failed to read local file` — el `curl.exe` nativo de este entorno no traduce paths POSIX. Hay que pasar la ruta estilo `C:\Users\...` al `-F`.

---

## Estado actual (actualizado 2026-08-18, cierre de Fase 2)

Repo: `gestion-interna-frontend` dentro de `SEG/gestion-interna-seg/` (misma carpeta padre que el backend). **Corrección sobre lo que decía este documento antes**: sí hay un `git init` con un commit (`9cf5de1 Initial commit from Create Next App`) — lo que sigue sin haber es cualquier commit del trabajo real (Fase 0, 1 y 2 siguen sin commitear, todo vive como working tree sucio). No commitear nada salvo que el usuario lo pida explícitamente (regla general del asistente, no específica de este repo).

### ✅ Fase 0 — Fundaciones: completa
Scaffolding con `create-next-app` (Next.js 16.3.1, React 19.2.8, TypeScript, Tailwind v4, App Router, ESLint flat config, Turbopack, **sin `src/`** — `app/`/`components/`/`lib/` en la raíz, igual que el repo hermano). Dependencias extra instaladas: `@tanstack/react-query`, `react-hook-form`, `clsx`, `jwt-decode`.

Archivos creados (lista completa, no hace falta re-listar el árbol en la próxima sesión):
```
app/globals.css                       → @theme con paleta SEG + font-family Red Hat Display, sin dark mode
app/layout.tsx                        → next/font/google Red Hat Display + ProveedorQuery + ProveedorAuth
app/page.tsx                          → redirect("/dashboard")
app/login/page.tsx                    → formulario de login (react-hook-form) contra useAuth().iniciarSesion
app/(app)/layout.tsx                  → RequiereSesion + EncabezadoApp + <main>
app/(app)/dashboard/page.tsx          → placeholder, saluda al usuario logueado

components/layout/RequiereSesion.tsx  → redirige a /login si no hay sesión tras cargar
components/layout/RequiereRol.tsx     → bloquea con EstadoVacio si el rol no alcanza
components/layout/EncabezadoApp.tsx   → header fijo (barra roja + nav negra), nav filtrada por rol, logout

components/ui/Boton.tsx               → <Boton> (button nativo) y <BotonLink> (next/link), variantes rojo/outline/outline-blanco, tamaños sm/normal/lg
components/ui/Insignia.tsx            → badge, 5 tonos monocromáticos (copiado del hermano)
components/ui/Campo.tsx               → input con label + error, forwardRef (compatible con react-hook-form register)
components/ui/Select.tsx              → select con label + error, forwardRef
components/ui/TextArea.tsx            → textarea con label + error, forwardRef
components/ui/Modal.tsx               → overlay + panel centrado, "use client"
components/ui/Tarjeta.tsx             → TarjetaBordeSuperior, TarjetaCabeceraRoja
components/ui/Tabla.tsx               → Tabla, TablaEncabezadoCelda, TablaCelda, TablaFila
components/ui/EstadoVacio.tsx         → mensaje centrado con ícono opcional
components/ui/EstadoError.tsx         → banner rojo, lee ErrorApi.message
components/ui/Cargando.tsx            → spinner + etiqueta
components/ui/Iconos.tsx              → IconoCerrar, IconoUsuario, IconoSalir, IconoMenu, IconoChevronAbajo (viewBox 24x24, stroke)

lib/tipos/respuesta-api.ts            → RespuestaExitosa<T>, RespuestaLista<T>
lib/http/cliente.ts                   → peticion<T>(), peticionBinaria(), ErrorApi, registrarManejadorExpiracion()
lib/auth/tipos.ts                     → RolUsuario, Usuario, CredencialesLogin, SesionIniciada, PayloadJwt
lib/auth/almacen-token.ts             → guardarSesion/obtenerToken/obtenerUsuarioGuardado/borrarSesion (localStorage)
lib/auth/api.ts                       → iniciarSesion() — llama POST /auth/login y decodifica sectorId del JWT
lib/auth/contexto.tsx                 → ProveedorAuth/useAuth
lib/query-cliente.tsx                 → ProveedorQuery (React Query, staleTime 30s, sin retry, sin refetchOnWindowFocus)
```

**Decisiones tomadas durante la Fase 0:**
- El menú de navegación de `EncabezadoApp` está **hardcodeado** con los items previstos para todas las fases (`/ordenes-compra`, `/proyectos`, `/clientes`, `/proveedores`, `/usuarios`, `/sectores`, `/auditoria`) aunque esas rutas **todavía no existen** — van a dar 404 hasta que se construyan en las fases siguientes. Es intencional (define el mapa de navegación desde ahora), no un bug.
- No se construyó `components/layout/MenuUsuario.tsx` por separado (estaba en el plan original) — se simplificó: el nombre del usuario + botón de logout están inline en `EncabezadoApp`. Extraer a un componente aparte solo si se necesita agregar un dropdown con más opciones.
- No se construyó menú mobile (hamburguesa) — el nav de `EncabezadoApp` es `hidden md:flex`, en mobile hoy no hay forma de navegar salvo por URL directa. Explícitamente diferido a la Fase 5 ("pulido, responsive").
- No se creó `app/(app)/mi-cuenta/page.tsx` todavía (cambiar contraseña propia, `PATCH /usuarios/mi-contrasena`) — el link a `/mi-cuenta` en `EncabezadoApp` ya existe pero hoy da 404. Se construye junto con Fase 1 (catálogo de usuarios) o antes si se prioriza.
- Type helpers de Next 16 (`LayoutProps<'/'>`, generados por `next typegen`): se usó `LayoutProps<"/">` en el layout raíz (`app/layout.tsx`, típed automáticamente por el scaffolding) pero **no** en `app/(app)/layout.tsx` — ahí se tipeó `children: ReactNode` a mano porque un route group cubre múltiples rutas hijas y no hay un único path canónico para pasarle al helper. Es válido, no es un error, `LayoutProps` es azúcar opcional.

### ✅ Fase 1 — Catálogos simples: completa (2026-08-18)
CRUD completo para los 4 catálogos, patrón `lib/<dominio>/{tipos,api,hooks}.ts` con React Query validado y replicado 4 veces sin sorpresas:
```
lib/clientes/{tipos,api,hooks}.ts        → CRUD completo, cualquier rol autenticado
lib/proveedores/{tipos,api,hooks,presentacion}.ts → CRUD, alta abierta a todos, editar/eliminar solo ADMIN/PAGOS/ENCARGADO (regla del backend)
lib/sectores/{tipos,api,hooks}.ts        → CRUD, todo ADMIN
lib/usuarios/{tipos,api,hooks,presentacion}.ts → alta/edición ADMIN; "eliminar" es baja lógica (DELETE → activo=false), botón "Reactivar" hace PATCH {activo:true}; incluye cambiarContrasenaPropia (mi-contrasena)

components/{clientes,proveedores,sectores,usuarios}/{Tabla*.tsx,Modal*.tsx} → un solo Modal por dominio sirve para crear y editar (prop `entidad: T | null`, null = crear)
components/ui/BotonAccionFila.tsx, IconoMas/Editar/Eliminar en Iconos.tsx    → nuevos, para acciones de fila en tablas (se van a reusar en Fase 3)

app/(app)/{clientes,proveedores,sectores,usuarios,mi-cuenta}/page.tsx
```
**Decisión de patrón para todas las fases siguientes**: el modal de create/edit se monta condicionalmente (`{modalAbierto && <ModalX .../>}`), no con un prop `abierto` en un componente siempre montado — así el `useForm` arranca limpio cada vez que se abre, sin necesitar `useEffect`+`reset` para sincronizar `defaultValues` con la entidad que se está editando.

### ✅ Fase 2 — Proyectos / Tareas / Cotizaciones: completa (2026-08-18)
```
lib/proyectos/{tipos,api,hooks}.ts
lib/tareas/{tipos,api,hooks}.ts          → ActualizarTareaDto.nombre es obligatorio (no opcional), a diferencia del resto
lib/cotizaciones/{tipos,api,hooks,presentacion}.ts → Moneda/EstadoCotizacion declarados acá; patrón de upload multipart (ver sección "Piezas copiadas" más arriba)

lib/clientes/hooks.ts, lib/proveedores/hooks.ts → se agregó useMapaClientes()/useMapaProveedores() (Map<id,entidad> vía useMemo), porque ningún DTO del backend devuelve nombres anidados, solo IDs — hay que resolverlos del lado del cliente contra los catálogos de Fase 1

components/proyectos/{TablaProyectos,ModalProyecto,FichaCliente,ProveedoresInvolucrados}.tsx
components/tareas/{TablaTareas,ModalTarea}.tsx
components/cotizaciones/{TablaCotizaciones,ModalCotizacion}.tsx

app/(app)/proyectos/page.tsx             → lista, Cliente resuelto vía mapa
app/(app)/proyectos/[id]/page.tsx        → el expediente: ficha de Cliente + "Proveedores involucrados" (derivado en el front, filtrando cotizaciones estado=ACTIVA, no es un endpoint nuevo) + Tareas + Cotizaciones (agrupadas por tarea o "General del proyecto", con Insignia Activa/Reemplazada y descarga de PDF)
```
Hallazgo clave de la API que ahorra llamadas: `GET /proyectos/:id/cotizaciones` devuelve **todas** las cotizaciones del proyecto (las generales y las de cada tarea) en una sola llamada — no hace falta pedir tarea por tarea. El agrupado por alcance se hace 100% client-side con `.filter()`.

**Petición del usuario, todavía no resuelta del todo** (ver sección "Pendientes" más abajo): el nombre "Tarea" no es descriptivo para lo que representa acá (no es una tarea de gestión de proyecto, es una subdivisión de compras/presupuesto dentro de un proyecto). Se decidió cambiar la etiqueta visible a "Rubro" — pendiente de implementar.

### Mejoras post-Fase 2 aplicadas sobre Proyectos (2026-08-18)

Antes de codear, se armó un **canvas de diseño** (skill `design`, Claude Design preview) con mockups de Dashboard mejorado, listado de Proyectos, detalle con tabs, y comparación de estados de carga — publicado como Artifact: `https://claude.ai/code/artifact/35731477-4ffd-4654-b3a0-d1a240750d3f`. De ese mockup se aplicó una parte y se descartó/difirió otra explícitamente con el usuario:
- **Dashboard**: NO se tocó — el mockup mostraba KPIs de Órdenes de Compra que todavía no existen (Fase 3) ni Auditoría (Fase 4); el usuario eligió esperar a esas fases en vez de hardcodear números falsos. `app/(app)/dashboard/page.tsx` sigue siendo el placeholder de Fase 0.
- **Etiqueta "Rubro"**: el mockup la mostraba, pero el usuario pidió mantener "Tarea" por ahora (ver "Pendientes").
- **Lo que sí se aplicó** (todo con datos reales, sin números inventados):
  - `app/(app)/proyectos/page.tsx`: buscador por nombre + filtro por cliente (client-side, sobre `proyectos.data` ya cacheado). `TablaProyectos` ahora recibe `hayFiltrosActivos` para diferenciar el mensaje de "no hay proyectos" vacío real vs. "no hay proyectos que coincidan con el filtro".
  - `components/proyectos/ResumenFilaProyecto.tsx` (nuevo): agrega 2 columnas a la tabla de proyectos — cantidad de Tareas y "Cotizaciones activas" (cantidad + monto si todas comparten moneda). Usa `useTareasDeProyecto`/`useCotizacionesDeProyecto` **por fila** — es un patrón N+1 (2 requests extra por proyecto listado), igual que los `mapa` de clientes/proveedores; aceptable a esta escala, pero si la lista de proyectos crece mucho el backend necesitaría un endpoint de resumen agregado.
  - `app/(app)/proyectos/[id]/page.tsx`: reorganizado en **tabs** (Resumen / Tareas / Cotizaciones) en vez de las secciones apiladas de Fase 2 — reduce el scroll. Arriba de las tabs, 3 tarjetas fijas: Cliente, **Comprometido** (suma de cotizaciones activas por moneda, ver abajo) y **Proveedores activos** (cantidad de proveedores distintos con cotización activa).
  - **`BarraComprometido`** (`components/proyectos/BarraComprometido.tsx`, nuevo): dentro de la tarjeta "Comprometido", una barra apilada horizontal con el desglose por proveedor. Se descartó la torta que pidió el usuario originalmente a favor de esto siguiendo la skill `dataviz` (para "parte de un total" recomienda barra apilada, más fácil de comparar que ángulos). Color: **secuencial de un solo tono** (rojo más oscuro = mayor monto, usando los 3 tonos ya en `@theme`: `seg-rojo-profundo`→`seg-rojo-oscuro`→`seg-rojo`), nunca colores por categoría — respeta la regla de "solo rojo + grises" y evita el problema de que un monocromático no puede pasar el validador de paleta categórica (no aplica: la guía dice explícitamente que el validador categórico no se corre sobre una rampa secuencial). A partir del 4to proveedor se agrupan en "Otros proveedores" (gris) en vez de generar más tonos. Solo se muestra si hay **2+ proveedores distintos** activos en esa moneda — con uno solo, el número ya cuenta toda la historia y no amerita gráfico (regla "¿es esto un gráfico?" de la skill `dataviz`).
    - `lib/cotizaciones/presentacion.ts`: `calcularComprometido()` ahora devuelve `{moneda, total, porProveedor: [{proveedorId, total}]}[]` (antes solo `{moneda, total}`) — cambio no rompe a los consumidores existentes porque solo agrega un campo.
    - **Gotcha de negocio importante para cuando se retome esto**: las cotizaciones se reemplazan por **alcance** (proyecto general, o una tarea puntual), **no por proveedor** — un segundo `POST /cotizaciones` con `tareaId` igual (o ambos generales) reemplaza la anterior sin importar si es otro proveedor. Para tener 2 proveedores simultáneamente activos en la misma moneda hacen falta 2 alcances distintos (ej. uno general + uno en una tarea).
  - **Estados de carga y transición** (toda la app, cero dependencias nuevas): `components/ui/EsqueletoTabla.tsx` (nuevo, skeleton genérico con `animate-pulse` de Tailwind) usado en `loading.tsx` de `/proyectos`, `/clientes`, `/proveedores`, `/sectores`, `/usuarios` (convención nativa de Next App Router — se muestra mientras carga el chunk JS de la ruta, no reemplaza el `<Cargando/>` que ya cubre la espera de datos de React Query). `/proyectos/[id]/loading.tsx` tiene su propio skeleton a medida (cabecera + 3 tarjetas + bloque). Además, `@keyframes fade-in` en `app/globals.css` + clase `animate-[fade-in_200ms_ease-out]` agregada al `<div>` raíz de las 8 páginas de `(app)/` — como cada `page.tsx` monta un nodo DOM nuevo en cada navegación (aunque el `<main>` del layout no se desmonta), la animación se re-dispara sola en cada cambio de ruta sin necesitar `key` ni hacer cliente el layout.

### Verificación hecha en Fase 1 y Fase 2
- `npx tsc --noEmit` y `npx eslint .` sin errores en ningún punto de las dos fases (incluidas las mejoras post-Fase 2 de más arriba).
- Todo el CRUD de los 4 catálogos de Fase 1 probado con `curl` contra el backend real (crear/listar/actualizar/dar de baja/reactivar/eliminar), confirmando que los shapes de request/response coinciden exactamente con los tipos declarados. Registros de prueba limpiados después (`DELETE`) salvo donde no aplica (ver Fase 2).
- Fase 2: creé cliente/proveedor/proyecto/tarea de prueba y subí una cotización real con PDF adjunto por multipart contra el backend; confirmé que el reemplazo automático de versión funciona (`estado` pasa a `REEMPLAZADA` en la versión vieja) y que la descarga (`GET /cotizaciones/:id/archivo`) devuelve `200 application/pdf`.
- **No hay `DELETE` para Cotizaciones en el backend** (son inmutables a propósito, son el historial de versiones) → los registros de prueba de Fase 2 (`Proyecto QA Fase2`, `Cliente QA Fase2`, `Proveedor QA Fase2`, `Tarea QA`) **quedaron sin poder limpiar** porque el proyecto/tarea no se pueden eliminar teniendo cotizaciones asociadas (422). Van a aparecer en las listas hasta que se borren a mano en la base o se decida qué hacer con ellos.
- **Datos de prueba adicionales (2026-08-18, para demostrar `BarraComprometido`)**: sobre `Proyecto QA` (**un proyecto de prueba creado por el usuario, distinto de mi `Proyecto QA Fase2`**), agregué el proveedor `Proveedor QA 2` y la tarea `Tarea QA demo barra` con una cotización activa en UYU, para que hubiera 2 proveedores activos en la misma moneda y la barra mostrara 2 segmentos. No se limpió (mismo motivo: no hay `DELETE` de cotizaciones).
- Confirmado con `curl` que Tailwind compiló realmente la animación `fade-in` (keyframes + clase `animate-[fade-in_200ms_ease-out]`) en el CSS servido — no se pudo ver el efecto visual en sí sin navegador.
- **La extensión Claude in Chrome sigue sin conectar** en esta sesión — toda la verificación de este bloque fue por `tsc`/`eslint`/`curl` directo a la API. **Pero el usuario sí probó Fase 2 en un navegador real por su cuenta** (mandó una captura de `/proyectos/[id]`) y confirmó que la UI funciona — primera confirmación visual real del proyecto, aunque no la hice yo.

### Header (cambios post-Fase 0, 2026-08-18)
- Logo real (`public/seg ingenieria logo.png`) reemplaza el texto "SEG" en `EncabezadoApp` y aparece también arriba del form de `/login`.
- Favicon: el logo se copió a `app/icon.png` (convención de Next App Router, mismo patrón que el repo hermano) y se borró el `app/favicon.ico` default de `create-next-app` para que no compita.
- Nav centrado (`justify-center` en el `<nav>`) y orden final: Inicio, Órdenes de Compra, Proyectos, Clientes, Proveedores, **Sectores, Usuarios**, Auditoría (Sectores antes de Usuarios — orden pedido explícitamente por el usuario, no es el orden original de Fase 0).

### Gotcha de entorno — histórico, no repetir sin chequear primero
En la sesión de Fase 0 el puerto 3000 estaba ocupado por otro proyecto (`dashboard segEmove`) y se corrió el backend en 3001. **En la sesión de Fase 1/2 el 3000 estaba libre** — backend corrió en el 3000 default, frontend en 3100 (`npm run dev -- --port 3100`), `.env.local` con `NEXT_PUBLIC_API_URL=http://localhost:3000`. No asumir cuál de los dos casos aplica: correr `Get-NetTCPConnection -LocalPort 3000` (o `docker ps`/`curl` directo) antes de decidir el puerto en la próxima sesión.

### Cómo levantar el entorno local (para la próxima sesión)
1. Postgres: `docker ps` para ver si el contenedor `seg-gestion-interna-postgres` (imagen `postgres:16`, puerto `5432`) ya está corriendo. Si no, el usuario tiene que levantarlo.
2. Backend: `cd gestion-interna-backend && npm run start:dev` (puerto 3000 por defecto, usar `PORT=xxxx` si está ocupado — chequear primero, ver gotcha arriba).
3. Frontend: `cd gestion-interna-frontend && npm run dev` (puerto 3000 por defecto también — **conflicto entre sí**, correr en otro puerto con `npm run dev -- --port 3100` si el backend ya toma el 3000). Revisar que `.env.local` apunte al puerto real del backend.
4. Usuarios de prueba (seed del backend, contraseña `Cambiar123!` para los 4, confirmado funcionando con login real vía API en esta sesión):
   | Rol | Email |
   |---|---|
   | ADMIN | `admin@segingenieria.com` |
   | ENCARGADO | `encargado@segingenieria.com` |
   | PAGOS | `pagos@segingenieria.com` |
   | SOLICITANTE | `solicitante@segingenieria.com` |

### Producción (Railway)

Desplegado: frontend `https://frontend-production-cbe52.up.railway.app`, backend `https://backend-production-dc81.up.railway.app`, mismos 4 usuarios de prueba de la tabla de arriba ya seedeados ahí (misma contraseña). Detalle completo del deploy (servicios, builder, gotchas, variables, estado de notificaciones por mail) en `contexto-gestion-interna-backend.md` → sección "Comandos de Railway" / "Despliegue actual en producción".

## Pendientes / decisiones abiertas

- ~~**Bug real por arreglar: fecha por defecto de OC nueva usa `toISOString()`**~~ — **resuelto (2026-08-21)**, ver detalle en la sección de testing exhaustivo más abajo.
- **Renombrar "Tarea" → "Rubro" (solo la etiqueta visible)** — decidido con el usuario el 2026-08-18, **todavía no implementado**.
  - **Por qué**: "Tarea" sugiere gestión de proyecto (fechas, responsable, estado, checklist), pero la entidad no tiene nada de eso — solo sirve para agrupar cotizaciones/compras dentro de un proyecto. Es una subdivisión presupuestaria, y "Rubro" es el término estándar de esa jerga en ingeniería/construcción (se prefirió sobre "Partida"/"Ítem").
  - **Alcance acordado — solo texto visible, nada de código**: el backend sigue siendo `Tarea`/`/tareas` (modelo Prisma, rutas, DTOs) tal cual, no se toca. Tampoco se renombran identificadores del frontend (`lib/tareas/*`, `components/tareas/*`, variables/tipos `tarea`/`Tarea` siguen igual) — únicamente cambia el string que ve el usuario.
  - **Dónde hay que tocar cuando se implemente**: `app/(app)/proyectos/[id]/page.tsx` (título de sección "Tareas" y botón "Nueva tarea"), `components/tareas/TablaTareas.tsx` (`EstadoVacio`, botones), `components/tareas/ModalTarea.tsx` (título del modal), `components/cotizaciones/ModalCotizacion.tsx` (label del `Select` "Alcance" y "General del proyecto" quedan igual, pero listar tareas ahí también es "Rubro"), `components/cotizaciones/TablaCotizaciones.tsx` y `components/proyectos/ProveedoresInvolucrados.tsx` (donde se muestra el nombre de la tarea como "alcance").
  - **Si en el futuro se pide el rename completo** (código + backend + rutas + migración Prisma en `gestion-interna-backend`), es un cambio de otro orden — evaluarlo aparte, no mezclarlo con el cambio de etiqueta.
- **Datos de prueba de Fase 2 sin limpiar** en la base local (`Proyecto QA Fase2`, `Cliente QA Fase2`, `Proveedor QA Fase2`, `Tarea QA` + 3 cotizaciones) — ver sección de verificación de Fase 2 arriba, no se pueden borrar vía API porque las cotizaciones no tienen `DELETE`.
- **Verificación visual en navegador real** sigue pendiente desde Fase 0 — la extensión Claude in Chrome no conectó en ninguna sesión hasta ahora. Todo lo construido en Fase 0/1/2 se probó por `tsc`/`eslint`/`curl`, nunca clickeando la UI. **Actualización 2026-08-18**: el usuario sí probó Fase 2 en un navegador real fuera de esta sesión (mandó una captura) — la UI funciona, confirmado independientemente de esta limitación.
- **Tipo de cambio / conversión de moneda — resuelto (2026-08-19).** Implementado tal cual estaba previsto en este mismo punto (backend `TipoCambio`/`tipos-cambio/`, frontend `lib/tipos-cambio/`), con un ajuste de UX: la edición de las tasas no fue a `/configuracion` ni a Sectores — el usuario pidió tenerla "escondida" al final de la página de **Auditoría** (`SeccionTiposCambio`, ver "Costos y ejecución" más abajo para el detalle vigente de la tarjeta de costos — se llamó "Comprometido" y "Costos y rentabilidad" en versiones anteriores).

---

## Plan de fases (retomar desde acá)

### ✅ Fase 0 — Fundaciones (completa, ver arriba)

### ✅ Fase 1 — Catálogos simples (completa, ver "Estado actual" arriba)

### ✅ Fase 2 — Proyectos / Tareas / Cotizaciones (completa, ver "Estado actual" arriba)

### ✅ Fase 3 — Órdenes de Compra (completa, 2026-08-18)

El módulo real es más rico que el resumen original de este documento — antes de codear se releyó el backend completo (cadena de validaciones, eventos, servicio de aprobación separado del CRUD) y se armó un plan de negocio con el usuario (ver decisiones abajo). Estructura final:

```
lib/ordenes-compra/{tipos,api,hooks,presentacion}.ts → TipoOC/FormaPago/EstadoOC declarados acá. presentacion.ts centraliza TODAS las reglas de permiso por acción (puedeEditar, puedeEnviar, puedeAprobarORechazar, puedeObservarPago, puedeConfirmarPago, puedeResolverObservacion, puedeAnular) como funciones puras {orden, usuario}→boolean — un solo lugar, no repetir la lógica en cada botón. También calcularSaldoDisponible(cotizacion, ordenes) para el selector de cotización del formulario.
lib/comentarios/{tipos,api,hooks}.ts → useCrearComentario invalida ordenes-compra + historial además del hilo, porque comentar puede cambiar el estado como efecto lateral.

lib/sectores/hooks.ts, lib/usuarios/hooks.ts → se agregó useMapaSectores()/useMapaUsuarios() (mismo patrón mapa que clientes/proveedores). OJO: GET /usuarios es ADMIN-only en el backend — useMapaUsuarios() falla (403) para el resto de los roles y el mapa queda vacío (sin crash, sin reintentos por la config global de React Query). Por eso HistorialOrdenCompra/HiloComentarios comparan primero contra el usuario logueado y muestran "Vos" antes de caer al mapa — así todos los roles pueden identificar al menos sus propias acciones.
lib/cotizaciones/{api,hooks}.ts → se agregó obtenerCotizacion(id)/useCotizacion(id) (GET /cotizaciones/:id), no existía porque Fase 2 solo necesitaba listados anidados.

components/ordenes-compra/{FormularioOrdenCompra,TablaOrdenesCompra,TablaOrdenesCompraProyecto,HistorialOrdenCompra,HiloComentarios,ModalMotivoTransicion,ModalAdjuntarFactura}.tsx

app/(app)/ordenes-compra/page.tsx              → lista + accesos rápidos por rol (Mis borradores / Pendientes de mi aprobación si ENCARGADO / Para pagar si PAGOS) + filtros manuales Estado/Sector
app/(app)/ordenes-compra/nueva/page.tsx        → página completa (no modal — el form tiene ~12 campos + selector de cotización + factura, no entra cómodo en el Modal de 512px que usan los demás dominios)
app/(app)/ordenes-compra/[id]/page.tsx         → detalle: datos, botones de transición (gateados por las funciones de presentacion.ts), factura, historial, comentarios
app/(app)/ordenes-compra/[id]/editar/page.tsx  → reusa FormularioOrdenCompra con ordenExistente
```

**El modelo de negocio, para no tener que releer el backend de nuevo:**
- Una OC puede existir "suelta" (sin cliente/proyecto/tarea) o vinculada a una Cotización — si se vincula, `clienteId`/`proyectoId`/`tareaId` se derivan solos en el backend (el DTO de creación solo manda `cotizacionId`, nunca esos tres campos). El vínculo a la cotización es **inmutable** — `ActualizarOrdenCompraDto` no tiene `cotizacionId`.
- **Varias OC pueden vincularse a la misma cotización** (compras parciales contra un saldo) — el backend valida que la suma de montos de OCs no-ANULADAS no supere `cotizacion.montoTotal`. El formulario de alta muestra "saldo disponible" calculado en el front con `calcularSaldoDisponible()`, pero el backend es la autoridad final (puede rechazar con 422 igual si hay una carrera).
- **La máquina de estados NO es "ADMIN puede todo"**: `aprobar`/`rechazar` son `@Roles(ENCARGADO)` — ni ADMIN puede. `observar-pago`/`resolver-observacion`/`confirmar-pago` son `@Roles(PAGOS)` — tampoco ADMIN. Solo `anular` acepta ADMIN (sin restricción) o ENCARGADO (de ese sector). Verificado con los 4 usuarios de prueba contra el backend real, incluyendo los 403 esperados cuando el rol no corresponde.
- `EN_CONSULTA`↔`PENDIENTE` no son botones — se disparan solos al comentar (ENCARGADO del sector comenta una OC PENDIENTE→EN_CONSULTA; el solicitante responde→PENDIENTE). Verificado end-to-end con curl.
- **Decisión tomada con el usuario**: el backend permite que CUALQUIER usuario autenticado llame `enviar` sobre cualquier OC (no chequea pertenencia, a diferencia de editar/eliminar) — se decidió restringirlo en el front al mismo criterio que editar/eliminar (solicitante, mismo sector, o ADMIN), aunque el backend sea más laxo.
- Adjuntar/reemplazar factura funciona **en cualquier estado**, no solo BORRADOR (verificado sobre una OC ya PAGADA).
- Se agregó una 4ª tab "Órdenes de Compra" en `/proyectos/[id]` (pedido explícito del usuario: "ver las OC agrupadas a tareas y a proyectos") — reusa `useOrdenesCompra()` global filtrado client-side por `proyectoId`, agrupado por tarea igual que `TablaCotizaciones` de Fase 2.
- El Dashboard **sigue sin tocarse**, se decidió explícitamente dejarlo para Fase 5 aunque ahora ya hay datos reales de OC (para que el resumen salga completo junto con Auditoría).

**Verificación exhaustiva contra el backend real** (no solo `tsc`/`eslint`, que también salieron limpios): se corrió el ciclo de vida completo de una OC con los 4 roles de prueba — creación → enviar → comentario de ENCARGADO (PENDIENTE→EN_CONSULTA, confirmado) → respuesta del solicitante (→PENDIENTE, confirmado) → aprobar (ENCARGADO) → observar-pago (PAGOS) → resolver-observación → confirmar-pago (PAGADO) — más los permisos negativos (ADMIN no puede aprobar: 403: ENCARGADO no puede observar-pago: 403; PAGOS no puede anular: 403; anular sobre PAGADA: 409 TRANSICION_INVALIDA), las validaciones de cotización (`PROVEEDOR_NO_COINCIDE_CON_COTIZACION`, `MONTO_EXCEDE_COTIZACION`, derivación correcta de cliente/proyecto/tarea), factura en cualquier estado, y los permisos de editar/eliminar (403 `SIN_PERMISO_SOBRE_ORDEN_COMPRA`, 409 `ORDEN_COMPRA_NO_ES_BORRADOR`). **12 escenarios, todos coincidieron exactamente con lo codeado, cero sorpresas.**

Quedó una OC de prueba sin poder limpiar (#16, terminó PAGADA con factura adjunta — no se puede eliminar fuera de BORRADOR, mismo patrón que los datos de prueba de fases anteriores).

### ✅ Fase 4 — Auditoría (completa, 2026-08-18)

```
lib/auditoria/{tipos,api,hooks,presentacion}.ts
components/auditoria/TablaAuditoria.tsx
app/(app)/auditoria/page.tsx → RequiereRol(["ADMIN"])
```

- `ENTIDADES_AUDITORIA` (8 valores: Usuario, Sector, Cliente, Proveedor, Proyecto, Tarea, Cotizacion, OrdenCompra) y `ACCIONES_AUDITORIA` (32 valores) están **hardcodeados a mano** en `presentacion.ts` — el backend filtra por igualdad exacta y no tiene un endpoint de "valores distintos", así que si se agrega una acción/entidad nueva en `gestion-interna-backend/src/auditoria/acciones-auditoria.constantes.ts` hay que actualizar esta lista a mano. `formatearAccion()` humaniza el string (`APROBAR_ORDEN_COMPRA` → "Aprobar orden compra") con una transformación genérica en vez de mapear las 32 etiquetas a mano.
- El filtro de Usuario usa `useUsuarios()` (ADMIN-only, pero esta página también lo es, así que no hay problema de 403 como en Fase 3).

**Paginación real agregada al backend — la primera del proyecto.** Auditoría es la única tabla que crece sin límite natural (cada acción de cualquier módulo genera una fila, para siempre), a diferencia de los catálogos que se estabilizan chicos — por eso se decidió con el usuario que ésta sí necesitaba paginación de verdad, y no alcanzaba con limitar el renderizado del lado del cliente (eso no reduce lo que se transfiere por red). Cambios en `gestion-interna-backend` (cross-repo):
  - `GET /auditoria` ahora acepta `?pagina=&porPagina=` (default 1/50, `porPagina` clampeado a un máximo de 200) además de los filtros existentes.
  - `IAuditoriaRepositorio` ganó `PaginacionAuditoria` y `contarConFiltros()` — `buscarConFiltros()` ahora aplica `skip`/`take`.
  - El envoltorio `{datos, total, pagina, porPagina}` ahora es **real** acá (en el resto del backend `total`/`pagina`/`porPagina` son siempre `datos.length`/`1`/`datos.length`, una paginación "de mentira" — ver decisión no negociable #4 al principio de este documento, que sigue aplicando para todo lo demás).
  - Verificado con curl: `porPagina=10` trae 10 de 79, `pagina=2` trae el siguiente bloque, `porPagina=500` clampea a 200, sin parámetros trae 50 por defecto.
- **Frontend**: `lib/auditoria/api.ts` es el único `api.ts` del proyecto que devuelve el sobre completo (`{datos, total, ...}`) en vez de desenvolver `.datos` — necesita `total` para el botón "Cargar más". `useAuditoriaPaginada(filtrosBase, paginasCargadas, porPagina)` en `hooks.ts` pide las páginas `1..paginasCargadas` con `useQueries` (cada página queda cacheada por separado — "Cargar más" solo pide la página nueva) y devuelve el array ya combinado — **a propósito no se usó un acumulador de estado + `useEffect`** (la primera versión sí lo hacía y el linter la rechazó con `react-hooks: no-set-state-in-effect`, correctamente — ver ese error si se repite el patrón en otro lado).
- Cambiar cualquier filtro reinicia `paginasCargadas` a 1.

**Gotcha de esta sesión (herramienta, no del código)**: mientras se iteraba sobre la versión con `useEffect`, el dev server logueó varios "Fast Refresh had to perform a full reload due to a runtime error" — si alguien tenía `/auditoria` abierto en el navegador en ese momento pudo ver un error parpadear. Se resolvió al reescribir con `useQueries`; las cargas posteriores quedaron limpias sin warnings.

### Mejora post-Fase 4 — Costo/rentabilidad en la tarjeta "Comprometido" (2026-08-19) — HISTÓRICO, superado el 2026-09-11

**Todo lo que describen estas dos secciones (esta y "Cambio de modelo — Propuesta de Inversión" de abajo) fue revertido/reemplazado el 2026-09-11 — ver "Costos y ejecución" más abajo para el modelo vigente.** Se dejan sin borrar porque explican el porqué de decisiones que siguen siendo relevantes (ej. por qué el cálculo es 100% client-side, por qué se sacó "General del proyecto" de Cotizaciones), pero **ningún nombre de componente, campo o endpoint de estas dos secciones existe ya tal cual** — no copiar código de acá sin verificar primero contra `lib/proyectos/presentacion.ts` real.

La tarjeta "Comprometido" de `/proyectos/[id]` (antes: solo el total comprometido + barra por proveedor) ahora muestra Costo aproximado, Honorarios, Costo SEG (editable), Gastado y Margen de equipo, con un gráfico nuevo (`BarraCostosProyecto`, Costo cliente/Costo SEG/Gastado) que **reemplazó y borró** `BarraComprometido` (quedó sin otros usos). También se borró `calcularComprometido`/`ComprometidoPorProveedor`/`ComprometidoPorMoneda` de `lib/cotizaciones/presentacion.ts` (quedaron sin consumidores).

- `lib/proyectos/presentacion.ts` (nuevo) → `calcularResumenCostos(proyecto, cotizaciones, ordenesCompra, monedaSeleccionada?)` + `obtenerMonedasDisponibles(cotizaciones, ordenesCompra)`. Todo el cálculo se hace **en una sola moneda a la vez**, elegible con un selector en la tarjeta (ver `TarjetaComprometido`, actualización 2026-08-19 más abajo) — nunca se mezclan montos de distinta moneda en una resta. Por defecto arranca en la moneda de la cotización general ACTIVA del proyecto. Costo aproximado/Honorarios/Margen de equipo dependen de esa cotización general, así que solo tienen valor cuando la moneda elegida coincide con la suya — en cualquier otra moneda salen `null` (la tarjeta muestra "—"); Costo SEG (calculado) y Gastado sí se recalculan para la moneda que se esté mirando. Si no hay ninguna moneda con actividad (sin cotizaciones activas de ningún tipo), `calcularResumenCostos` devuelve `null` y la tarjeta cae al estado "Sin cotizaciones activas" de siempre.
- **Actualización 2026-08-19 (mismo día, selector de moneda)**: la tarjeta muestra la moneda actual arriba a la derecha (junto al título, que pasó de `page.tsx` a dentro de `TarjetaComprometido` para poder ponerlos en la misma fila) con un botón "Cambiar". El override manual de "Costo SEG" solo es **editable** cuando la moneda mostrada coincide con la de la cotización general (`resumen.costoSegEditable`) — en cualquier otra moneda se ve sin botón de editar.
- **Actualización 2026-08-19 (mismo día, conversión real en vez de excluir)**: la primera versión del selector solo dejaba ver montos que ya estaban en esa moneda (todo lo demás quedaba en 0/"—"), poco útil. Se reemplazó por conversión real usando `lib/tipos-cambio/` (ver contexto del backend, sección "Avance de pago por proyecto", para el modelo/endpoints `TipoCambio`) — `calcularResumenCostos` ahora recibe también `tasas: Map<Moneda, number>` (armado en `TarjetaComprometido` desde `useMapaTiposCambio()`) y convierte **todo** (costo aproximado, honorarios, costo SEG calculado, gastado, y el override manual) a la moneda elegida antes de sumar/restar — nunca se mezclan montos sin convertir. El botón "Cambiar" ahora cicla siempre entre las 3 monedas soportadas (`MONEDAS` de `lib/cotizaciones/presentacion.ts`), no solo entre las que ya tienen datos — así siempre se puede probar, aunque el proyecto hoy solo tenga actividad en una. La UI para que ADMIN edite las tasas (`SeccionTiposCambio`) vive al final de `/auditoria` (pedido explícito del usuario, no en una página nueva).
- `components/proyectos/TarjetaComprometido.tsx` (nuevo, reemplaza el bloque inline que había en `page.tsx`) → encapsula la edición de "Costo SEG": un valor manual se guarda vía `useActualizarProyecto(id).mutateAsync({ costoSegManual })` y queda fijo hasta tocar "Volver a calcular" (`useRecalcularCostoSegProyecto`, `POST /proyectos/:id/recalcular-costo-seg`). Es el primer campo editable de este tipo en la app — no existe (ni se creó) un componente `CampoEditable` genérico, la edición vive local a este componente.
- ~~`components/cotizaciones/ModalCotizacion.tsx` → nuevo campo "Honorarios" (opcional), visible **solo** cuando el alcance elegido es "General del proyecto"~~ — **eliminado el 2026-08-20**, ver más abajo.
- Sin restricción de rol nueva para ver/editar costo SEG o margen — decisión explícita del usuario, mismo criterio abierto que ya tenía Proyectos/Cotizaciones.

### Cambio de modelo — Propuesta de Inversión reemplaza a la cotización general (2026-08-20)

Mismo cambio de negocio documentado en `contexto-gestion-interna-backend.md` (sección "Modelo de dominio" y "Avance de pago por proyecto"): se separó la propuesta comercial a nivel proyecto (ahora `PropuestaInversion`) de las cotizaciones de proveedores por tarea (`Cotizacion`, `tareaId` ya obligatorio). Cambios de frontend:

- **Pestaña nueva "Propuesta de inversión"** en `app/(app)/proyectos/[id]/page.tsx`, ubicada justo al lado de "Resumen" (orden final: Resumen, Propuesta de inversión, Cotizaciones, Órdenes de Compra). Muestra `TablaPropuestasInversion` (costo total, ahorro mensual, meses, % SEG, honorarios ya calculados por el backend, estado, descarga de archivo) + botón "Nueva versión" → `ModalPropuestaInversion` (costo total aproximado, ahorro mensual, cantidad de meses, % SEG, moneda, archivo PDF/Word/imagen opcional). Módulo nuevo `lib/propuestas-inversion/{tipos,api,hooks,presentacion}.ts`, mismo patrón de `lib/cotizaciones/` (versionado, `FormData` a mano) salvo que acepta 5 tipos de archivo en vez de solo PDF (`TIPOS_ARCHIVO_PROPUESTA_INVERSION_ACEPTADOS`, array de mimetypes, no un string único como `TIPO_ARCHIVO_COTIZACION_ACEPTADO`).
- **"Tareas" se fusionó dentro de la pestaña "Cotizaciones"** (ya no es pestaña propia): arriba la tabla de tareas con "Nueva tarea", abajo la tabla de cotizaciones con "Nueva cotización" — mecánicamente trivial, `TablaTareas`/`ModalTarea` son los mismos componentes de siempre, solo cambió dónde se montan en `page.tsx`. Si el proyecto todavía no tiene tareas, el botón "Nueva cotización" no se muestra y se avisa con un mensaje ("Creá una tarea antes de cargar una cotización.") en vez del formulario.
- `components/cotizaciones/ModalCotizacion.tsx`: se sacó la opción "General del proyecto" del Select (ahora "Tarea", requerido, sin sentinela `GENERAL`) y el campo condicional "Honorarios". `components/cotizaciones/TablaCotizaciones.tsx` ya no agrupa con el grupo sintético `{id: null, nombre: "General del proyecto"}`, agrupa directo por `tareas`. `components/proyectos/ProveedoresInvolucrados.tsx` simplificado (ya no hace falta el ternario "General del proyecto").
- `lib/proyectos/presentacion.ts` (`calcularResumenCostos`/`obtenerMonedasDisponibles`): ahora reciben `propuestaActiva: PropuestaInversion | null` en vez de derivar `general` de las cotizaciones (`cotizaciones.find(c => c.tareaId === null...)`, que ya no puede pasar). Costo aproximado sale de `propuestaActiva.costoTotalAproximado`, honorarios de `propuestaActiva.honorarios` (ya viene calculado del backend, no se duplica la fórmula en el frontend). El resto (costo SEG calculado desde cotizaciones de tarea activas, gastado desde OC pagadas, margen de equipo) no cambió.
- `components/proyectos/TarjetaComprometido.tsx` ahora pide también `usePropuestasInversionDeProyecto(proyecto.id)` y deriva la activa con `encontrarPropuestaActiva()`. Mensaje de estado vacío actualizado a "Sin propuesta ni cotizaciones activas".
- **Gotcha de test confirmado en esta sesión** (aplica a cualquier prueba manual futura del upload de Propuesta de Inversión): el `FileTypeValidator` de Nest en esta versión valida por número mágico real del archivo (librería `file-type`), no por el `Content-Type` que manda el cliente — un archivo de prueba con contenido de texto plano pero extensión `.docx`/`.png` es rechazado igual. Para probar manualmente hace falta un archivo genuino de ese tipo (un PDF real arranca con `%PDF` y sí tiene magic number, por eso nunca se notó este detalle antes con `Cotizacion`).
- Verificado `tsc --noEmit`/`eslint` sin errores en ambos repos. **No se pudo verificar visualmente en navegador** (Claude in Chrome sigue sin conectar en esta sesión, misma limitación de siempre) — toda la verificación de este cambio fue contra el backend real (`curl` multipart con PDF/Word/imagen genuinos) más `tsc`/`eslint`.

### Costos y ejecución — reemplaza Propuesta de Inversión (2026-09-11, modelo vigente)

Mismo cambio de negocio documentado en `contexto-gestion-interna-backend.md` (sección "Modelo de dominio" → "Actualización 2026-09-11"). El usuario decidió sacar `PropuestaInversion` por completo: la tarjeta de costos pasa a calcular todo a partir de Cotizaciones de tarea y OC pagadas, sin depender de una entidad comercial separada a nivel proyecto ni de un override manual. Cambios reales (commit `601d03f`):

- **Se borró la pestaña "Propuesta de inversión"** de `app/(app)/proyectos/[id]/page.tsx` — las tabs quedaron en **Resumen, Cotizaciones, Órdenes de Compra** (3, no 4). Se borraron `ModalPropuestaInversion.tsx`, `TablaPropuestasInversion.tsx` y todo `lib/propuestas-inversion/`.
- **`components/cotizaciones/ModalCotizacion.tsx`** ganó el checkbox **"Incluye IVA"** (`ivaIncluido: boolean`, default `false`) — es el dato que reemplaza a `honorarios`/`PropuestaInversion` para poder calcular montos netos.
- **La tarjeta se renombró "Costos y ejecución"** (antes "Comprometido"/"Costos y rentabilidad") — `components/proyectos/TarjetaComprometido.tsx` quedó reescrito por completo. Ya no muestra Costo aproximado/Honorarios/Margen de equipo (dependían de la propuesta) ni tiene edición manual de Costo SEG — ahora solo dos números: **Costo SEG** y **Ejecución**, siempre netos de IVA, más un **desglose por tarea/proveedor** de cotizado vs. pagado.
- **`lib/proyectos/presentacion.ts` reescrito** (ver el archivo real para la fórmula exacta, esto es un resumen):
  - `calcularResumenCostos(cotizaciones, ordenesCompra, tasas, monedaSeleccionada?)` → `{moneda, monedasDisponibles, costoSeg, ejecucion} | null` (`null` si no hay ninguna cotización activa ni OC pagada en ninguna moneda). **Cambió la firma**: ya no recibe `proyecto`/`propuestaActiva`, solo `cotizaciones`/`ordenesCompra`/`tasas`/moneda opcional.
  - `costoSeg` = suma de `montoTotal` **neto de IVA** de las cotizaciones de tarea `ACTIVA`, convertido a la moneda elegida. `ejecucion` = suma de `monto` **neto de IVA** de las OC en estado `PAGADO`, convertido igual.
  - Neto de IVA usa una tasa **fija** `TASA_IVA_URUGUAY = 0.22` (no hay tasa configurable en ningún lado del sistema): para Cotizacion, si `ivaIncluido` divide por `1.22`; para OrdenCompra, solo divide si `pagaIva && ivaIncluido` a la vez (si no paga IVA, o si paga IVA pero el monto no lo incluye — se agrega aparte al pagar —, el monto ya es neto).
  - `calcularDesglosePorTarea(tareas, cotizaciones, ordenesCompra, tasas, moneda)` (nueva) → por cada tarea, lista de `{proveedorId, cotizado, pagado}` (ambos netos y convertidos) para los proveedores con actividad en esa tarea.
  - Conversión de moneda (pivote UYU vía `useMapaTiposCambio()`) y el selector "Cambiar" que cicla entre las 3 monedas soportadas **no cambiaron** respecto a la versión anterior.
- `BarraCostosProyecto` (gráfico) ajustado a los 2 valores nuevos (`costoSeg`/`ejecucion`) en vez de 3.
- `lib/auditoria/presentacion.ts` perdió las entradas de acciones de Propuesta de Inversión.
- Verificado `tsc --noEmit`/`eslint` sin errores en ambos repos. **No verificado visualmente en navegador** (misma limitación de siempre, ver [[feedback_claude_in_chrome_no_conecta]]).
- **Gotcha de despliegue real de este mismo cambio**: la migración de backend asociada (borra `propuestas_inversion`, agrega `iva_incluido`) quedó sin aplicar a mano en Railway durante 3 días (11 al 14/09) — producción devolvió `500` en cualquier pantalla que trajera Cotizaciones. Resuelto el 2026-09-14 con `railway ssh --service backend` + `npx prisma migrate deploy` (ver detalle completo en `contexto-gestion-interna-backend.md`, sección "Comandos de Railway"). **Lección para la próxima vez que se pushee un cambio de schema**: aplicar la migración a producción el mismo día del push, no dejarla para "después".

### 🟡 Fase 5 — Pulido (mayormente completa, 2026-08-20)

**Corrección sobre lo que decía este documento antes**: el Dashboard real por rol (`TarjetaConteoOC`, secciones por rol en `app/(app)/dashboard/page.tsx`) y el menú hamburguesa mobile de `EncabezadoApp` **ya estaban implementados** desde el commit `b1300e0` ("Fase 3-4 y parte de Fase 5") — este documento nunca se actualizó para reflejarlo. Confirmado con el usuario que el resto de esta sesión solo ataca lo que realmente faltaba, sin retocar eso.

Hecho en esta sesión (auditoría de 2 agentes en paralelo — responsive/mobile, y loading/error — sobre toda la app, con gaps puntuales confirmados y arreglados):
- **Responsive**: tabs de `/proyectos/[id]` (`overflow-x-auto` + `whitespace-nowrap`, desbordaban en 375-428px con 4 tabs) y el modo edición de "Costo SEG" en `TarjetaComprometido.tsx` (`flex-wrap` en el input+botones, desbordaba la tarjeta).
- **Loading/error**: `descargarFactura.error` ahora se muestra (antes fallo silencioso) en `/ordenes-compra/[id]`; etiqueta de historial "Cargando..." → "Cargando historial..."; falta `disabled={mutacionEnCurso}` en "Resolver observación"; `TablaUsuarios.tsx` dejó de reimplementar el mensaje de error a mano y de usar `.mutate()` fire-and-forget — ahora usa `EstadoError` (una sola vez arriba de la tabla, `onError` callback desde `AccionesUsuario`) y `mutateAsync`+try/catch, igual que `TablaClientes`/`TablaProveedores`/`TablaSectores`/`TablaProyectos`.
- **`loading.tsx` nuevos**: `dashboard/loading.tsx` y `ordenes-compra/[id]/loading.tsx` (antes heredaba el `EsqueletoTabla` del padre, un mismatch de layout al ser una tarjeta de detalle, no una tabla) — mismo estilo a medida que `proyectos/[id]/loading.tsx`.
- **Explícitamente fuera de alcance** (convención ya aceptada, no son bugs de esta fase): el patrón `useMapaX()` sin loading/error individual en filas/celdas (usado en toda la app desde Fase 2), los combos de filtro que quedan momentáneamente vacíos mientras cargan, la inconsistencia `isSubmitting` (formularios) vs. `.isPending` (acciones de fila/modal), y los dos mecanismos de error que conviven en el detalle de OC (a nivel página vs. prop de modal).
- Verificado `tsc --noEmit`/`eslint` sin errores. **Verificación visual en navegador sigue sin poder hacerse** — Claude in Chrome no conectó tampoco en esta sesión (mismo historial desde Fase 0).

**Lo único que queda de Fase 5**: la primera verificación visual real en navegador (bloqueada por la extensión Chrome).

### Testing exhaustivo end-to-end (2026-08-20/21)

Pase de testing completo pedido por el usuario ("probá absolutamente todo"), ignorando a propósito bugs que requieran un usuario malicioso o técnico. Claude in Chrome **volvió a no conectar** (mismo problema de siempre, en ninguna sesión del proyecto conectó nunca) — la verificación siguió siendo 100% no visual: ~108 aserciones de API real contra el backend (cubre todo lo que la UI dispara) más lectura exhaustiva de código de `lib/**/presentacion.ts` y de los componentes, hecha por sub-agentes en paralelo con instrucciones de distinguir "confirmado en código" de "sospecha sin confirmar visualmente".

**Bug real encontrado — resuelto (2026-08-21):**
- ~~**`components/ordenes-compra/FormularioOrdenCompra.tsx:76`** — la fecha por defecto de una OC nueva se calcula con `new Date().toISOString().slice(0, 10)`, exactamente el anti-patrón que `contexto-gestion-interna-backend.md` prohíbe por escrito (Uruguay es UTC-3, `toISOString()` corre a UTC y adelanta el día). Reproducible todos los días entre las 21:00 y las 23:59 hora Uruguay.~~ — **arreglado**: nueva función `obtenerFechaLocalDeHoy()` en `lib/ordenes-compra/presentacion.ts` (arma el string `YYYY-MM-DD` a mano con `getFullYear()/getMonth()/getDate()` locales, sin pasar por UTC), usada como default de `fecha` en el formulario. No hace falta tocar el date-picker nativo aparte: el input sigue siendo un string plano, react-hook-form no lo reconstruye vía `Date`.

**Hallazgos menores — todos resueltos (2026-08-21):**
- ~~`lib/auditoria/presentacion.ts` (`ACCIONES_AUDITORIA`/`ENTIDADES_AUDITORIA`, hardcodeadas a mano) no incluyen `"ACTUALIZAR_TIPO_CAMBIO"` ni `"TipoCambio"`, ni `"RECALCULAR_COSTO_SEG_PROYECTO"`~~ — agregadas las tres, verificadas una a una contra `src/auditoria/acciones-auditoria.constantes.ts` del backend (sin gaps restantes).
- ~~`components/ui/Modal.tsx` no tiene `max-h-*`/`overflow-y-auto` en el panel~~ — el panel ahora es `flex max-h-[90vh] flex-col`, con el header fijo y el body (`{children}`) en su propio `overflow-y-auto`.
- ~~`app/(app)/ordenes-compra/[id]/page.tsx`: `mutacionEnCurso` no cubría los botones que abren modal (`rechazar`/`observar-pago`/`anular`)~~ — los tres ahora llevan `disabled={mutacionEnCurso}` igual que `enviar`/`aprobar`/`confirmarPago`.
- ~~`components/proyectos/TarjetaComprometido.tsx` + `lib/tipos-cambio/hooks.ts`: el guard de carga de la tarjeta no esperaba la query de tipos de cambio~~ — se agregó `useTiposCambio()` (además de `useMapaTiposCambio()`) y `!tiposCambio.data` al guard de carga, junto a `cotizaciones`/`ordenesCompra`/`propuestas.data`.
- Backend: 6 errores de `eslint` (solo `prettier/prettier`, formato) en archivos no relacionados con este repo — sin cambios, ver el detalle en `contexto-gestion-interna-backend.md`.

**Confirmado sin hallazgos** (para que quede explícito qué se cubrió, no hace falta re-revisar en la próxima sesión): las 7 funciones de gating de `lib/ordenes-compra/presentacion.ts` comparadas línea por línea contra la tabla de transiciones y las reglas de rol/sector — coinciden exactamente; `calcularSaldoDisponible` excluye `ANULADO` y no aplica el caso "excluir la OC en edición" porque `cotizacionId` es inmutable; `calcularResumenCostos`/`obtenerMonedasDisponibles` (conversión de moneda, pivote UYU, casos borde de propuesta nula/override manual) sin bugs de signo ni doble conversión; `components/ui/Tabla.tsx` ya envuelve todo en `overflow-x-auto`, ninguna tabla desborda horizontalmente; patrón de modal montado condicionalmente sin riesgo de `defaultValues` desincronizados en los 9 dominios; descarga de archivos (blob + `<a download>`, 3 lugares) sin fugas de `revokeObjectURL`; invalidación de queries de comentarios/tareas correcta; Dashboard (`TarjetaConteoOC` y conteos por rol en `app/(app)/dashboard/page.tsx`) arma bien los filtros por rol (SOLICITANTE por `solicitanteId` propio, ENCARGADO por su `sectorId`, sin doble conteo); menú mobile de `EncabezadoApp.tsx` cierra al navegar y usa la misma lista de items que desktop; módulo Propuesta de Inversión (`ModalPropuestaInversion`/`TablaPropuestasInversion`, los 5 mimetypes aceptados, honorarios mostrados tal cual vienen del backend); `mi-cuenta/page.tsx` valida coincidencia de contraseña nueva/confirmación y muestra bien el error `CONTRASENA_ACTUAL_INCORRECTA`; `RequiereRol.tsx` sin bugs de comparación.

---

## Un ENCARGADO puede aprobar más de un sector (2026-09-22, commit `10d223a`)

Espejo del cambio de backend (ver `contexto-gestion-interna-backend.md`, misma fecha): `Usuario` ahora trae `sectoresEncargado: string[]` además de `sectorId`, extraído del JWT decodificado igual que `sectorId` (`lib/auth/api.ts`, `lib/auth/tipos.ts`).

- **`lib/ordenes-compra/presentacion.ts`**: las 7 funciones de gating (referenciadas más arriba y ya auditadas línea por línea el 2026-08-21) dejaron de comparar `usuario.sectorId === orden.sectorId` — ahora usan un helper interno `esEncargadoDelSector()` que chequea `usuario.sectoresEncargado.includes(orden.sectorId)`. Afecta a `esDeLaOrden` (editar/enviar borrador), `puedeAprobarORechazar` y `puedeAnular`. Si se vuelve a auditar esta sección, el criterio de "mismo sector" pasó a ser "sector dentro de la lista", no cambia nada más de la lógica.
- **Dashboard** (`app/(app)/dashboard/page.tsx`): la tarjeta "Pendientes de mi aprobación" (y las otras dos de ENCARGADO) arman `sectorId` como la unión de `[usuario.sectorId, ...usuario.sectoresEncargado]` sin duplicados, unida por coma — el backend acepta `sectorId` como CSV en `GET /ordenes-compra` (`{ in: [...] }`). Antes solo contaba el sector de perfil.
- **`ModalUsuario.tsx`**: nuevo grupo de checkboxes "Sectores que puede aprobar" (uno por sector, `register("sectoresEncargadoIds")` — react-hook-form arma el array solo), visible únicamente cuando el rol elegido en el formulario es `ENCARGADO` (`useWatch({ control, name: "rol" })`, no `watch()` directo — evita el warning de React Compiler sobre APIs no memoizables). Al cambiar el rol a otro que no sea `ENCARGADO`, no se manda la lista aunque haya quedado tildada.
- **Fuera de alcance a propósito**: el filtro de sector en `app/(app)/ordenes-compra/page.tsx` sigue siendo un `<select>` de un solo valor, precargado con `usuario.sectorId` — no se rediseñó como multi-select. No es un bug de permisos (la visibilidad de la lista no está restringida por sector en el backend), solo un valor por defecto que no refleja todos los sectores de un encargado multi-sector.
- Verificado `tsc --noEmit`/`eslint` sin errores. **Verificación visual en navegador no se hizo** (mismo bloqueo de siempre — Claude in Chrome no conectó en ninguna sesión de este proyecto) — se probó el flujo real contra la API del backend en local (login, agregar un segundo sector, aprobar una orden de ese sector) en vez de en el navegador.

---

## Orden de Compra (entidad nueva) — Fase 1 (2026-09-30)

Espejo del cambio de backend (ver `contexto-gestion-interna-backend.md`, misma fecha). Entra en escena una entidad NUEVA **"Orden de Compra" (OC)** que en el código se llama `SolicitudCompra` y vive en rutas `/solicitudes-compra`. **No confundir** con el módulo existente `ordenes-compra`, que es la "Orden de Pago" (OP) y NO se tocó (solo se reusó como molde). Nuevo flujo: Proyecto → OC (con adjunto PDF obligatorio) → el backend auto-crea Cotización + Tarea → la aprueba el ENCARGADO del sector.

**Capa de dominio nueva:**
- `lib/rubros/{tipos,api,hooks}.ts` — `useRubros()` (catálogo global, patrón `useProveedores`).
- `lib/solicitudes-compra/{tipos,api,hooks,presentacion}.ts` — espejo de `lib/ordenes-compra/`. `api.ts` sube el `adjunto` por multipart (`FormData` + `peticion({formData})`). `hooks.ts` tiene `useTransicionSolicitudCompra` factorizado. `presentacion.ts` replica el gating puro: `puedeEnviar`, `puedeAprobarORechazar` (`estado==='PENDIENTE' && rol==='ENCARGADO' && sectoresEncargado.includes(sectorId)`), `puedeAnular`, `puedeEliminar`.
- `lib/cotizaciones/` — se agregó `CotizacionBusqueda`, `listarCotizaciones()` y `useCotizaciones()` para la búsqueda global (se mantuvo lo existente).

**Pantallas:**
- `app/(app)/solicitudes-compra/` — `page.tsx` (listado + buscador client-side por número/concepto/proveedor + filtro de estado, patrón `clientes/page.tsx`), `nueva/page.tsx`, `[id]/page.tsx` (detalle con datos resueltos por los mapas, botones Enviar/Aprobar/Rechazar/Anular/Eliminar condicionados por `presentacion.ts`, historial, ver adjunto), `loading.tsx`.
- `components/solicitudes-compra/`: `FormularioSolicitudCompra.tsx` (Proyecto → **SelectorRubro** → Proveedor → Tipo → Monto/Moneda → Concepto → IVA → Observaciones → **Adjunto PDF obligatorio**; cliente derivado read-only; submit multipart), `SelectorRubro.tsx` (Select de rubros activos + "Otros" revela un `<Campo>` de texto → manda `rubroNombre`), `TablaSolicitudesCompra.tsx`, `HistorialSolicitudCompra.tsx`. Para rechazar/anular se reusó `ModalMotivoTransicion` de `ordenes-compra`.
- `app/(app)/cotizaciones/page.tsx` — búsqueda global reutilizable (texto por proyecto/proveedor/rubro + estado), descarga de PDF con `useDescargarCotizacion`.

**Cambios en pantallas existentes:**
- `app/(app)/proyectos/[id]/page.tsx` — se **quitó** la creación de cotización (`ModalCotizacion`, botón "Nueva cotización", estados/handlers); `TablaCotizaciones` quedó solo lectura (`onNuevaCotizacion` pasó a opcional). Tabs reorganizados: **Resumen / Órdenes de Compra / Cotizaciones / Órdenes de Pago / Tareas**.
- `components/layout/EncabezadoApp.tsx` — nav nuevos: "Órdenes de Compra" → `/solicitudes-compra` y "Cotizaciones" → `/cotizaciones`.

**Decisiones / notas:**
- **No** hay página `[id]/editar` ni botón Editar (edición diferida en Fase 1: editaría la cotización enlazada; se usa eliminar+recrear en BORRADOR).
- El adjunto se ve/descarga por blob con token (la API exige `Authorization`, no admite link directo), igual que factura/cotización.
- Proyecto y Rubro se manejan con `useState` (no RHF) por su lógica condicional, igual que el selector de proyecto del molde.
- **Deuda menor**: `crearCotizacion`/`ModalCotizacion` quedaron en el repo pero **sin referencias** (el endpoint `POST /cotizaciones` ya no existe) — borrarlos en una pasada de limpieza.
- Verificado `tsc --noEmit` **limpio**, `eslint` **limpio**, y `next build` compila la app (el único fallo es el fetch de Google Fonts offline en `app/layout.tsx`, preexistente y de red, no de código). Verificación visual en navegador sigue bloqueada; el flujo se validó contra la API real del backend (26/26 checks E2E, documentado del lado backend).

---

## Fase 2 OC→OP, rename físico OC/OP, y ajustes (2026-10-01 → 2026-10-19)

Espejo de la sección homónima de `contexto-gestion-interna-backend.md`. Documenta **todo lo posterior al 2026-09-30** en el frontend. **Cuando haya conflicto con secciones más viejas, esta gana.**

### Rename físico OC/OP — espejo del backend (commit `4b45bef`)

Se renombró el dominio en el código para que coincida con el negocio. **La advertencia de "no confundir SolicitudCompra con ordenes-compra" de la sección "Orden de Compra (entidad nueva) — Fase 1" ya no aplica** — ahora:

| Concepto | Carpeta `lib/` | Carpeta `components/` | Ruta `app/(app)/` |
|---|---|---|---|
| **Orden de Compra** (OC, ex `solicitudes-compra`) | `lib/ordenes-compra/` | `components/ordenes-compra/` | `/ordenes-compra` |
| **Orden de Pago** (OP, ex `ordenes-compra`) | `lib/ordenes-pago/` | `components/ordenes-pago/` | `/ordenes-pago` |

- `components/ordenes-compra/`: `FormularioOrdenCompra`, `SelectorRubro`, `TablaOrdenesCompra`, `HistorialOrdenCompra`.
- `components/ordenes-pago/`: `FormularioOrdenPago`, `TablaOrdenesPago`, `TablaOrdenesPagoProyecto`, `HistorialOrdenPago`, `HiloComentarios`, `ModalMotivoTransicion`, `ModalAdjuntarFactura`, `ModalConfirmacionExcesoMonto`.
- `app/(app)/ordenes-compra/{page,nueva,[id],loading}` y `app/(app)/ordenes-pago/{page,nueva,[id],loading}` (misma estructura espejada).
- **Menú** (`EncabezadoApp.tsx`, commit `0ec51d6`): orden final con "Órdenes de Compra" → `/ordenes-compra`, "Órdenes de Pago" → `/ordenes-pago`, y "Cotizaciones" ubicada **después** de Órdenes de Pago.

### La OP se crea seleccionando una OC aprobada, no un proyecto (commits `504c0e7`/`5edffec`)

`FormularioOrdenPago` ya no arranca eligiendo proyecto: se elige una **OC aprobada** y de ahí se heredan proveedor/sector/moneda/cotización/etc. (el backend los deriva — el form solo manda `ordenCompraId` + fecha/monto/concepto/formaPago/pagaIva/observaciones). El selector de OC muestra `#N - nombre - cliente` (commit `ea86525`).

### Pago único en el alta de OC (commit `f254b69`)

`FormularioOrdenCompra` tiene el checkbox **"pago único"** (`esPagoUnico`) que, al tildarse, revela el `Select` de `pagoUnicoFormaPago`. Si la OC es pago único, al aprobarla el backend genera sola la OP **ya APROBADA** (desde 2026-11-23; antes quedaba PENDIENTE — ver contexto del backend) — el frontend no crea esa OP a mano.

### Alarma de monto — `ModalConfirmacionExcesoMonto` (commit `504c0e7`)

Cuando el monto de la OP supera el saldo de la cotización, el backend devuelve 422 `MONTO_EXCEDE_COTIZACION`. El frontend lo detecta por el `codigo` del `ErrorApi`, abre `ModalConfirmacionExcesoMonto` con la advertencia y, si el usuario confirma, **reenvía con `confirmarExcesoMonto: true`** para forzar el alta. (Es el primer uso real del campo `codigo: string | null` que se había agregado a `ErrorApi` en Fase 0 "por si acá").

### "Tarea" → "Rubro" (etiqueta visible) — IMPLEMENTADO (commit `8f00d6c`)

El renombre de etiqueta que figuraba como **pendiente** en la sección "Pendientes / decisiones abiertas" **ya está hecho**: donde el usuario ve "Tarea"/"alcance" ahora dice "Rubro". El backend y los identificadores de código siguen siendo `Tarea`/`/tareas` (solo cambió el string visible, tal como estaba acordado). En el mismo commit se reordenó la tab de Cotizaciones. **Ignorar el punto "Renombrar Tarea → Rubro — todavía no implementado" de Pendientes: está cerrado.**

### IVA centralizado en `lib/iva.ts` (commit `7e7226f`)

Se extrajo la lógica de IVA a `lib/iva.ts`: `TASA_IVA_URUGUAY = 0.22` (fija, no hay tasa configurable en ningún lado) y `calcularMontoConIva(montoNeto)`. Los formularios de OC y OP dejaron de repetir el cálculo inline y lo importan de ahí. Es el equivalente frontend del `TASA_IVA_URUGUAY` que ya usaba `lib/proyectos/presentacion.ts` para el neto de IVA.

### Proyecto #N en UI (commits `10925a5`/`ea86525`)

El `numero` secuencial del proyecto (nuevo en el backend) se muestra como `#N` en la tabla de proyectos, en el detalle, y en los selectores de proyecto/OC (`#N - nombre - cliente`).

### `useMapaUsuarios()` ya no es solo-ADMIN (commit `7a6a4de`)

Como el backend abrió `GET /usuarios` a cualquier autenticado (ver su contexto), el gotcha de Fase 3 "`useMapaUsuarios()` falla con 403 para no-ADMIN y el mapa queda vacío" **ya no aplica** — todos los roles resuelven nombres de usuario en los historiales. El fallback "Vos" sigue estando, pero ya no es la única vía para los no-ADMIN. Solo se actualizó el comentario del hook.

### Limpieza: código muerto de creación de cotización eliminado (commit `9547566`)

La **"deuda menor"** de la sección "Orden de Compra (entidad nueva) — Fase 1" (`crearCotizacion`/`ModalCotizacion` sin referencias tras cerrarse `POST /cotizaciones`) **ya se saldó**: se borró ese código muerto.

### Verificación

Toda esta tanda se validó con `tsc --noEmit`/`eslint` limpios y pruebas E2E contra la API real del backend (ver el detalle de checks en el contexto del backend). La verificación visual en navegador sigue sin hacerse desde la sesión ([[feedback_claude_in_chrome_no_conecta]]); el usuario prueba la UI por su cuenta.

---

## Multi-rol, código PI, categorías de OC, exportaciones Excel y ajustes (2026-10-27 → 2026-11-19)

Espejo de la sección homónima de `contexto-gestion-interna-backend.md`, que tiene el detalle de reglas de negocio y endpoints. Documenta **todo lo posterior al 2026-10-27** en el frontend. Todo está mergeado a `main` y deployado (último deploy 2026-11-19, front `825c4d5`). **Cuando haya conflicto con secciones más viejas, esta gana.** Lo que queda superado:
- **No existen más Tarea ni Rubro en el front**: se borraron `lib/tareas`, `lib/rubros`, `components/tareas` y `SelectorRubro`, y se sacó la pestaña "Rubros" del detalle de proyecto. Lo que digan las secciones de Fase 2, "Tarea → Rubro" y "Costos y ejecución" sobre tareas es historia.
- **El proyecto se identifica por su código PI**, no por `#N`. La sección "Proyecto #N en UI" quedó obsoleta.
- **`Usuario.rol` pasó a `roles: RolUsuario[]`**. Las menciones a "el rol del usuario" en singular hay que leerlas como "alguno de sus roles".

### Multi-rol (commit `00ac4f3`)

- `Usuario.roles` en `lib/auth/tipos.ts`. Helpers `tieneRol(usuario, rol)` y `tieneAlgunRol(usuario, roles)` en `lib/auth/roles.ts`: **usar siempre estos**, nunca comparar `usuario.rol`.
- La sesión en localStorage tiene compatibilidad con sesiones viejas: si encuentra `rol` lo convierte a `[rol]`.
- El gating de la UI (botones de aprobar, de pagos, menú de admin) usa los helpers. El formulario de usuarios permite elegir varios roles.

### Código de inversión (PI) en Proyecto (commit `01c781a`)

- `Proyecto.codigoInversion` reemplaza a `numero`. En `ModalProyecto` es obligatorio al crear, con validación de formato (`^\d{5}PI\d{2}$`), y **queda deshabilitado al editar** porque el backend no lo deja cambiar.
- La tabla, el detalle y el selector de proyecto en la OC muestran el código PI.

### Categoría de OC y baja de Tarea/Rubro (commit `b029c03`)

- El alta de OC tiene un selector de **Categoría**. La lista y su orden están en `CATEGORIAS_ORDEN_COMPRA` y las etiquetas en `ETIQUETAS_CATEGORIA`, las dos en `lib/ordenes-compra/presentacion.ts`.
- **Proyecto y cliente se piden solo si la categoría los requiere** (`categoriaRequiereProyecto`, hoy solo ESCO). Esa lista tiene que coincidir con `CATEGORIAS_CON_PROYECTO` del backend.
- **El PDF es obligatorio solo si el monto sin IVA llega a 1000 USD**, convertido con los tipos de cambio (`UMBRAL_PDF_USD`). Por debajo es opcional.
- La tabla de OC muestra la categoría. Los detalles de OC y OP aceptan proyecto, cliente, cotización y adjunto en null.
- En el detalle de proyecto, cotizaciones y OP se muestran en lista plana y los costos se desglosan por proveedor.
- **2026-11-19 (commit `13e9de9`)**: se quitó la categoría "Productos - Reposición" (`PRODUCTOS_REPOSICION`) del tipo, las etiquetas y la lista. El backend recreó el enum y pasó las OC existentes a "Productos - Stock".

### Editar una orden aprobada y reenviarla (commit `023a69f`)

- **OC**: botón "Editar" en el detalle de una OC **aprobada**. Lleva a `ordenes-compra/[id]/editar` (`FormularioEditarOrdenCompra`), que hace `PATCH /ordenes-compra/:id`.
- **OP**: botón "Editar y reenviar" en el detalle de una OP **aprobada**. Lleva a `ordenes-pago/[id]/modificar` (`FormularioModificarOrdenPago`), que hace `PATCH /ordenes-pago/:id/modificar`. **No confundir con `ordenes-pago/[id]/editar`**, que es la edición de borradores de siempre.
- Los ven solo el solicitante, el encargado del sector o un admin (`puedeEditar` en `lib/ordenes-*/presentacion.ts`). Los dos formularios avisan que al guardar la orden vuelve a Pendiente y se le manda de nuevo al encargado.

### Aprobador suplente (commit `699121b`)

- `ModalUsuario` tiene un selector nuevo, "Sectores que puede aprobar como suplente" (`sectoresSuplenteIds`).
- `puedeAprobarORechazar`, en OC y OP, también muestra el botón al **suplente del sector**, aunque no tenga el rol ENCARGADO.
- `sectoresSuplente` se lee del token. Si la sesión es vieja y no lo trae, se toma como `[]`.

### La OP la aprueba quien aprobó la OC (2026-11-23, rama `op-aprueba-quien-aprobo-oc`)

- `OrdenPago.aprobadorAsignadoId?` (solo viene en el detalle). `puedeAprobarORechazar` de OP: suplente del sector → sí; si hay `aprobadorAsignadoId` → solo ese usuario; si no → encargado del sector (regla anterior). Es la misma regla que `AprobadorOrdenPagoService` del backend.
- El detalle de la OP muestra "Aprueba: <nombre>" mientras está PENDIENTE o EN_CONSULTA y hay aprobador asignado (usa `useUsuarios`).

### Proveedores: cuentas en pesos y en dólares (commit `7008f40`)

- El formulario de proveedor tiene dos campos de cuenta, pesos y dólares, y exige al menos uno. La tabla de proveedores y el detalle de OP muestran las dos.
- El resto del lado OP usa `cuentaPorDefecto(proveedor)` (`lib/proveedores/presentacion.ts`): pesos si existe, si no dólares.

### Órdenes de Pago: datos bancarios para PAGOS (commit `be70f7d`)

- Si la forma de pago es transferencia, el detalle de la OP muestra una tarjeta con banco, tipo y número de cuenta. Si faltan datos, muestra un aviso con link a Proveedores.
- La tabla de OP tiene una columna de datos bancarios que solo ve el rol PAGOS.

### Tipo "Otros" y etiquetas de Clientes (commits `5262ec6`, `d82faf9`)

- `TipoOrdenCompra`/`TipoOC` suman `OTROS`.
- En Clientes, "Nombre" pasó a **"Razón social"** y "RUT" a **"Rut - Id Fiscal"**. Es solo texto: los campos siguen siendo `nombre` y `rut`.

### Exportaciones a Excel

Todas usan el mismo patrón: `lib/exportacion-*/api.ts`, que llama a `peticionBinaria(ruta)`, y `hooks.ts`, con un `useMutation` que crea un blob, arma un `<a download>` y le hace click. El nombre del archivo lo manda el backend. El botón es `Boton` outline `sm` y muestra "Generando Excel..." mientras descarga; si falla, aparece un `EstadoError`.

| Pantalla | Botón | Quién lo ve | Lib | Endpoint |
|---|---|---|---|---|
| `/ordenes-pago` | "Descargar Excel de pagos" | solo rol PAGOS | `lib/exportacion-pagos` (`3101d6a`) | `/exportacion-pagos` |
| `/ordenes-compra` | "Exportar a Excel" | todos | `lib/exportacion-compras` (`fe8d504`) | `/exportacion-compras` |
| `/ordenes-pago` | "Exportar a Excel" | todos | `lib/exportacion-ordenes-pago` (`fba3bc6`, 2026-11-19) | `/exportacion-ordenes-pago` |
| `/cotizaciones` | "Exportar a Excel" | todos | `lib/exportacion-cotizaciones` (`fba3bc6`, 2026-11-19) | `/exportacion-cotizaciones` |

Los Excel exportan **todo** lo vigente del backend: no aplican los filtros que estén puestos en pantalla.

### Deploy: Dockerfile con Next standalone (commit `e9cbf3e`)

- El front dejó de usar Railpack, porque el daemon buildkit de Railway fallaba de forma intermitente. Ahora tiene un **Dockerfile multi-stage** (`node:22-slim`), `output: "standalone"` en `next.config.ts` y se sirve con `node server.js`. En `railway.json` el builder es `DOCKERFILE`.
- **`NEXT_PUBLIC_API_URL` se hornea en el build** vía `ARG`: si cambia, hay que rebuildear, no alcanza con reiniciar.
- Al pushear a `main`, Railway deploya solo. **Supersede lo que diga la sección "Producción (Railway)" sobre Railpack/nixpacks.**

### Verificación de esta tanda

`tsc --noEmit`, `eslint` y `next build` salen limpios. El 2026-11-19 se verificó en prod que los bundles de `/cotizaciones` y `/ordenes-pago` llaman a los endpoints nuevos y que estos responden con un `.xlsx`, aunque con la base de prod todavía vacía. La UI no se probó en navegador desde la sesión: la prueba el usuario.

---

## Dashboard: las tarjetas de OC cuentan órdenes de compra (2026-12-15, commit `e892f9b`, merge `d91e0b5`)

**Cómo apareció:** el encargado de HELIOTEC (`gonzalez@segheliotec.com`) recibía bien los mails de OC pendiente, pero en el inicio veía "Pendientes de mi aprobación: 0". Sus permisos en prod estaban bien: era encargado de HELIOTEC desde la migración del 2026-09-22 y las 4 OC pendientes eran de ese sector.

**Causa:** `TarjetaConteoOC` usaba `useConteoOrdenesPago`, así que contaba **órdenes de pago**. Quedó así desde el rename físico OC↔OP (`4b45bef`): la tarjeta siguió apuntando a lo que antes se llamaba "orden de compra". Desde el pago único auto-aprobado (2026-11-23) casi no quedan OP en PENDIENTE, así que el contador daba 0 para **todos** los encargados. La revisión del 2026-08-21 ("Confirmado sin hallazgos", más arriba) dio el dashboard por bueno porque fue antes del rename.

**Cambio:**
- `lib/ordenes-compra/hooks.ts`: nuevo `useConteoOrdenesCompra(filtros)`. Pide `porPagina: 1` y usa el `total`. La query key cuelga de `"ordenes-compra"`, así que se refresca con las mismas invalidaciones que el listado.
- `components/dashboard/`:
  - `TarjetaConteo.tsx`: solo la presentación.
  - `TarjetaConteoOC.tsx`: cuenta OC.
  - `TarjetaConteoOP.tsx`: cuenta OP.
  - Las dos aceptan `filtrosA` y un `filtrosB` opcional, que se suma.
- `app/(app)/dashboard/page.tsx`: las etiquetas dicen "OC" u "OP" y se agregó el botón **"Ver Órdenes de Compra"**, que antes no estaba en el inicio.

| Rol | Tarjetas |
|---|---|
| SOLICITANTE | Mis OC en borrador · Mis OC esperando aprobación · Mis OP pagadas |
| ENCARGADO | OC pendientes de mi aprobación · OP pendientes de aprobación · OP en consulta · OP aprobadas, esperando pago |
| PAGOS | OP para pagar · OP observadas · OP pagadas (sin cambios, solo etiquetas) |
| ADMIN | OC pendientes de aprobación · OP pendientes / en consulta · OP para pagar ("Borradores" se reemplazó por "OC pendientes") |

- **La OC no tiene `EN_CONSULTA`** (solo `BORRADOR`, `PENDIENTE`, `APROBADO`, `RECHAZADO`, `ANULADO`). Por eso "Esperando resolución" del solicitante pasó a contar solo PENDIENTE, y "En consulta" del encargado cuenta OP.
- Los filtros por sector del encargado no cambiaron: siguen usando la unión `[sectorId, ...sectoresEncargado]`. No incluyen `sectoresSuplente`.

**Verificación:** `tsc --noEmit`, `eslint` y `next build` limpios. El deploy de Railway terminó en SUCCESS. No se probó en navegador desde la sesión.

**Datos tocados en prod por el usuario, desde la UI y no por código:**
- Se dio de alta `garfinkel@segingenieria.com` como ADMIN + ENCARGADO con HELIOTEC en "sectores que aprueba". Hasta ahí solo estaba en la copia de mails de HELIOTEC y no tenía usuario.
- Se pidió que en HELIOTEC aprueben gonzalez, Franco Rodríguez y garfinkel.

**Pendiente opcional:** `CorreoService` del backend solo loguea los errores de envío, no a quién se mandó cada mail. En este caso no se pudo confirmar desde los logs de prod a quién habían ido los mails.

---

## Convenciones (heredadas del backend, aplican igual acá)

- **Todo en español**: componentes, hooks, variables, rutas, mensajes — salvo restricciones técnicas de Next.js/React (`layout.tsx`, `page.tsx`, decoradores/convenciones de archivo, nombres de variables de entorno como `NEXT_PUBLIC_API_URL`).
- **Sin comentarios que expliquen el qué** — solo para el porqué cuando no es obvio (ver ejemplo real en `lib/auth/contexto.tsx`, el comentario sobre por qué la hidratación de sesión tiene que ir en un `useEffect`).
- Nombres de archivo: `PascalCase.tsx` para componentes, `kebab-case.ts` para el resto (`lib/http/cliente.ts`, `lib/auth/almacen-token.ts`).
- No agregar abstracciones para casos hipotéticos futuros — construir cada fase con lo que necesita, no de más (ej. no se construyeron los enums `EstadoOC`/`Moneda`/etc. en Fase 0 porque nada los usa todavía).
