"use client";

import { useAuth } from "@/lib/auth/contexto";
import { tieneRol } from "@/lib/auth/roles";
import { TarjetaConteoOC } from "@/components/dashboard/TarjetaConteoOC";
import { TarjetaConteoOP } from "@/components/dashboard/TarjetaConteoOP";
import { BotonLink } from "@/components/ui/Boton";
import { IconoBillete, IconoCheck, IconoDocumento, IconoReloj } from "@/components/ui/Iconos";

// Ojo con OC vs OP: TarjetaConteoOC cuenta órdenes de compra (estados BORRADOR,
// PENDIENTE, APROBADO, RECHAZADO, ANULADO) y TarjetaConteoOP cuenta órdenes de
// pago (además EN_CONSULTA, PAGO_OBSERVADO, PAGADO).
export default function PaginaDashboard() {
  const { usuario } = useAuth();

  if (!usuario) return null;

  // Unión de sectores donde el usuario puede aprobar — normalmente coincide
  // con sectoresEncargado, pero también contempla el caso legacy donde solo
  // se seteó el sector de perfil.
  const sectoresAprobables = [
    ...new Set([usuario.sectorId, ...usuario.sectoresEncargado].filter((id): id is string => Boolean(id))),
  ].join(",") || undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 animate-[fade-in_200ms_ease-out]">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-gray-900">Hola, {usuario.nombre}</h1>
        <div className="mt-2 h-1 w-16 rounded bg-seg-rojo" />
      </div>

      <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {tieneRol(usuario, "SOLICITANTE") ? (
          <>
            <TarjetaConteoOC
              etiqueta="Mis OC en borrador"
              icono={<IconoDocumento className="h-5 w-5" />}
              filtrosA={{ estado: "BORRADOR", solicitanteId: usuario.id }}
            />
            <TarjetaConteoOC
              etiqueta="Mis OC esperando aprobación"
              icono={<IconoReloj className="h-5 w-5" />}
              filtrosA={{ estado: "PENDIENTE", solicitanteId: usuario.id }}
            />
            <TarjetaConteoOP
              etiqueta="Mis OP pagadas"
              icono={<IconoCheck className="h-5 w-5" />}
              filtrosA={{ estado: "PAGADO", solicitanteId: usuario.id }}
            />
          </>
        ) : null}

        {tieneRol(usuario, "ENCARGADO") ? (
          <>
            <TarjetaConteoOC
              etiqueta="OC pendientes de mi aprobación"
              icono={<IconoReloj className="h-5 w-5" />}
              filtrosA={{ estado: "PENDIENTE", sectorId: sectoresAprobables }}
            />
            <TarjetaConteoOP
              etiqueta="OP pendientes de aprobación"
              icono={<IconoReloj className="h-5 w-5" />}
              filtrosA={{ estado: "PENDIENTE", sectorId: sectoresAprobables }}
            />
            <TarjetaConteoOP
              etiqueta="OP en consulta"
              icono={<IconoDocumento className="h-5 w-5" />}
              filtrosA={{ estado: "EN_CONSULTA", sectorId: sectoresAprobables }}
            />
            <TarjetaConteoOP
              etiqueta="OP aprobadas, esperando pago"
              icono={<IconoCheck className="h-5 w-5" />}
              filtrosA={{ estado: "APROBADO", sectorId: sectoresAprobables }}
            />
          </>
        ) : null}

        {tieneRol(usuario, "PAGOS") ? (
          <>
            <TarjetaConteoOP
              etiqueta="OP para pagar"
              icono={<IconoBillete className="h-5 w-5" />}
              filtrosA={{ estado: "APROBADO" }}
            />
            <TarjetaConteoOP
              etiqueta="OP observadas"
              icono={<IconoReloj className="h-5 w-5" />}
              filtrosA={{ estado: "PAGO_OBSERVADO" }}
            />
            <TarjetaConteoOP
              etiqueta="OP pagadas"
              icono={<IconoCheck className="h-5 w-5" />}
              filtrosA={{ estado: "PAGADO" }}
            />
          </>
        ) : null}

        {tieneRol(usuario, "ADMIN") ? (
          <>
            <TarjetaConteoOC
              etiqueta="OC pendientes de aprobación"
              icono={<IconoReloj className="h-5 w-5" />}
              filtrosA={{ estado: "PENDIENTE" }}
            />
            <TarjetaConteoOP
              etiqueta="OP pendientes / en consulta"
              icono={<IconoDocumento className="h-5 w-5" />}
              filtrosA={{ estado: "PENDIENTE" }}
              filtrosB={{ estado: "EN_CONSULTA" }}
            />
            <TarjetaConteoOP
              etiqueta="OP para pagar"
              icono={<IconoBillete className="h-5 w-5" />}
              filtrosA={{ estado: "APROBADO" }}
            />
          </>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-3">
        <BotonLink variante="outline" tamanio="sm" href="/ordenes-compra">
          Ver Órdenes de Compra
        </BotonLink>
        <BotonLink variante="outline" tamanio="sm" href="/ordenes-pago">
          Ver Órdenes de Pago
        </BotonLink>
        <BotonLink variante="outline" tamanio="sm" href="/proyectos">
          Ver Proyectos
        </BotonLink>
        <BotonLink variante="outline" tamanio="sm" href="/clientes">
          Ver Clientes
        </BotonLink>
        {tieneRol(usuario, "ADMIN") ? (
          <BotonLink variante="outline" tamanio="sm" href="/auditoria">
            Ver Auditoría
          </BotonLink>
        ) : null}
      </div>
    </div>
  );
}
