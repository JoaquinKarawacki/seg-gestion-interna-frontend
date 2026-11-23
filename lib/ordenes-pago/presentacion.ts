import type { TonoInsignia } from "@/components/ui/Insignia";
import type { Usuario } from "@/lib/auth/tipos";
import { tieneRol } from "@/lib/auth/roles";
import type { Cotizacion } from "@/lib/cotizaciones/tipos";
import type { EstadoOP, FormaPago, OrdenPago, TipoOC } from "@/lib/ordenes-pago/tipos";

export const ETIQUETAS_TIPO_OP: Record<TipoOC, string> = {
  ARTICULO: "Artículo",
  SERVICIO: "Servicio",
  OTROS: "Otros",
};

export const ETIQUETAS_FORMA_PAGO: Record<FormaPago, string> = {
  CONTADO_CONTRA_ENTREGA: "Contado contra entrega",
  TARJETA_CREDITO: "Tarjeta de crédito",
  DIFERIDO: "Diferido",
  GIRO_RED_COBRANZA: "Giro / red de cobranza",
  TRANSFERENCIA_BANCARIA: "Transferencia bancaria",
};

export const ETIQUETAS_ESTADO_OP: Record<EstadoOP, string> = {
  BORRADOR: "Borrador",
  PENDIENTE: "Pendiente",
  EN_CONSULTA: "En consulta",
  APROBADO: "Aprobado",
  RECHAZADO: "Rechazado",
  PAGO_OBSERVADO: "Pago observado",
  PAGADO: "Pagado",
  ANULADO: "Anulado",
};

export const TONO_ESTADO_OP: Record<EstadoOP, TonoInsignia> = {
  BORRADOR: "gris",
  PENDIENTE: "rojo-outline",
  EN_CONSULTA: "apagado",
  APROBADO: "negro",
  RECHAZADO: "rojo",
  PAGO_OBSERVADO: "rojo-outline",
  PAGADO: "negro",
  ANULADO: "apagado",
};

// Reglas de permiso centralizadas — reflejan la máquina de estados y los roles
// exactos que exige el backend. "Enviar" es más restrictivo en el front que en el
// backend a propósito (el backend no chequea pertenencia ahí, decisión tomada con
// el usuario de igualar el criterio de editar/eliminar).

function esEncargadoDelSector(orden: OrdenPago, usuario: Usuario): boolean {
  return usuario.sectoresEncargado.includes(orden.sectorId);
}

// Suplente del sector: puede aprobar como respaldo (sin recibir notificaciones).
// Guarda contra sesiones viejas en las que el token no traía sectoresSuplente.
function esSuplenteDelSector(orden: OrdenPago, usuario: Usuario): boolean {
  return (usuario.sectoresSuplente ?? []).includes(orden.sectorId);
}

function esDeLaOrden(orden: OrdenPago, usuario: Usuario): boolean {
  return (
    usuario.id === orden.solicitanteId ||
    esEncargadoDelSector(orden, usuario) ||
    tieneRol(usuario, "ADMIN")
  );
}

export function puedeEditar(orden: OrdenPago, usuario: Usuario): boolean {
  return orden.estado === "BORRADOR" && esDeLaOrden(orden, usuario);
}

// Editar una OP APROBADA y reenviarla a aprobación (vuelve a PENDIENTE). Distinto
// de `puedeEditar`, que es la edición libre del borrador antes de enviarlo.
export function puedeModificarAprobada(orden: OrdenPago, usuario: Usuario): boolean {
  return orden.estado === "APROBADO" && esDeLaOrden(orden, usuario);
}

export const puedeEliminar = puedeEditar;

// Uruguay es UTC-3: toISOString() corre a UTC y adelanta el día entre las
// 21:00 y las 23:59 hora local. Se arma el string a mano con los getters
// locales de Date, nunca pasando por UTC.
export function obtenerFechaLocalDeHoy(): string {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

export function puedeEnviar(orden: OrdenPago, usuario: Usuario): boolean {
  return orden.estado === "BORRADOR" && esDeLaOrden(orden, usuario);
}

// Aprueba quien aprobó la OC de origen (aprobadorAsignadoId) o un suplente del
// sector. Sin aprobador asignado (OP histórica, o quien aprobó la OC ya no está en
// el sector), cualquier encargado del sector. Misma regla que el backend
// (AprobadorOrdenPagoService).
export function puedeAprobarORechazar(orden: OrdenPago, usuario: Usuario): boolean {
  if (orden.estado !== "PENDIENTE") return false;
  if (esSuplenteDelSector(orden, usuario)) return true;
  if (orden.aprobadorAsignadoId) return usuario.id === orden.aprobadorAsignadoId;
  return tieneRol(usuario, "ENCARGADO") && esEncargadoDelSector(orden, usuario);
}

export function puedeObservarPago(orden: OrdenPago, usuario: Usuario): boolean {
  return orden.estado === "APROBADO" && tieneRol(usuario, "PAGOS");
}

export function puedeConfirmarPago(orden: OrdenPago, usuario: Usuario): boolean {
  return orden.estado === "APROBADO" && tieneRol(usuario, "PAGOS");
}

export function puedeResolverObservacion(orden: OrdenPago, usuario: Usuario): boolean {
  return orden.estado === "PAGO_OBSERVADO" && tieneRol(usuario, "PAGOS");
}

const ESTADOS_ANULABLES: EstadoOP[] = ["BORRADOR", "PENDIENTE", "EN_CONSULTA", "APROBADO", "PAGO_OBSERVADO"];

export function puedeAnular(orden: OrdenPago, usuario: Usuario): boolean {
  if (!ESTADOS_ANULABLES.includes(orden.estado)) return false;
  if (tieneRol(usuario, "ADMIN")) return true;
  if (tieneRol(usuario, "ENCARGADO")) return esEncargadoDelSector(orden, usuario);
  return false;
}

export function calcularSaldoDisponible(cotizacion: Cotizacion, ordenes: OrdenPago[]): number {
  const comprometido = ordenes
    .filter((orden) => orden.cotizacionId === cotizacion.id && orden.estado !== "ANULADO")
    .reduce((acc, orden) => acc + Number(orden.monto), 0);
  return Number(cotizacion.montoTotal) - comprometido;
}
