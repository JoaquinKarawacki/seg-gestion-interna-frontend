import type { TonoInsignia } from "@/components/ui/Insignia";
import type { Usuario } from "@/lib/auth/tipos";
import { tieneRol } from "@/lib/auth/roles";
import type {
  CategoriaOrdenCompra,
  EstadoOC,
  OrdenCompra,
  TipoOrdenCompra,
} from "@/lib/ordenes-compra/tipos";

export { formatearMonto, MONEDAS } from "@/lib/cotizaciones/presentacion";

export const ETIQUETAS_TIPO_OC: Record<TipoOrdenCompra, string> = {
  ARTICULO: "Artículo",
  SERVICIO: "Servicio",
  OTROS: "Otros",
};

export const ETIQUETAS_CATEGORIA: Record<CategoriaOrdenCompra, string> = {
  PROYECTOS_ESCO: "Proyectos ESCO",
  PRODUCTOS_STOCK: "Productos - Stock",
  PRODUCTOS_REPOSICION: "Productos - Reposición",
  INTERNO_SEG: "Interno SEG",
  OTROS: "Otros",
  SEG_GREENPOWER: "SEG Greenpower",
  SEG_HELIOTEC: "SEG Heliotec",
};

// Orden de las categorías en el <Select> del formulario.
export const CATEGORIAS_ORDEN_COMPRA: CategoriaOrdenCompra[] = [
  "PROYECTOS_ESCO",
  "PRODUCTOS_STOCK",
  "PRODUCTOS_REPOSICION",
  "INTERNO_SEG",
  "OTROS",
  "SEG_GREENPOWER",
  "SEG_HELIOTEC",
];

// Categorías que tienen proyecto + cliente (hoy solo ESCO). Debe coincidir con
// CATEGORIAS_CON_PROYECTO del backend.
const CATEGORIAS_CON_PROYECTO: CategoriaOrdenCompra[] = ["PROYECTOS_ESCO"];

export function categoriaRequiereProyecto(
  categoria: CategoriaOrdenCompra,
): boolean {
  return CATEGORIAS_CON_PROYECTO.includes(categoria);
}

// A partir de este monto neto (sin IVA) en USD, el PDF adjunto es obligatorio.
export const UMBRAL_PDF_USD = 1000;

export const ETIQUETAS_ESTADO_OC: Record<EstadoOC, string> = {
  BORRADOR: "Borrador",
  PENDIENTE: "Pendiente",
  APROBADO: "Aprobado",
  RECHAZADO: "Rechazado",
  ANULADO: "Anulado",
};

export const TONO_ESTADO_OC: Record<EstadoOC, TonoInsignia> = {
  BORRADOR: "gris",
  PENDIENTE: "rojo-outline",
  APROBADO: "negro",
  RECHAZADO: "rojo",
  ANULADO: "apagado",
};

// Reglas de permiso centralizadas — reflejan la máquina de estados y los roles
// que exige el backend para la OC. La aprueba el ENCARGADO del sector.

function esEncargadoDelSector(solicitud: OrdenCompra, usuario: Usuario): boolean {
  return usuario.sectoresEncargado.includes(solicitud.sectorId);
}

// Suplente del sector: puede aprobar como respaldo (sin recibir notificaciones).
// Guarda contra sesiones viejas en las que el token no traía sectoresSuplente.
function esSuplenteDelSector(solicitud: OrdenCompra, usuario: Usuario): boolean {
  return (usuario.sectoresSuplente ?? []).includes(solicitud.sectorId);
}

function esDeLaSolicitud(solicitud: OrdenCompra, usuario: Usuario): boolean {
  return (
    usuario.id === solicitud.solicitanteId ||
    esEncargadoDelSector(solicitud, usuario) ||
    tieneRol(usuario, "ADMIN")
  );
}

export function puedeEnviar(solicitud: OrdenCompra, usuario: Usuario): boolean {
  return solicitud.estado === "BORRADOR" && esDeLaSolicitud(solicitud, usuario);
}

export function puedeAprobarORechazar(solicitud: OrdenCompra, usuario: Usuario): boolean {
  if (solicitud.estado !== "PENDIENTE") return false;
  const comoEncargado =
    tieneRol(usuario, "ENCARGADO") && esEncargadoDelSector(solicitud, usuario);
  return comoEncargado || esSuplenteDelSector(solicitud, usuario);
}

const ESTADOS_ANULABLES: EstadoOC[] = ["BORRADOR", "PENDIENTE", "APROBADO"];

export function puedeAnular(solicitud: OrdenCompra, usuario: Usuario): boolean {
  if (!ESTADOS_ANULABLES.includes(solicitud.estado)) return false;
  if (tieneRol(usuario, "ADMIN")) return true;
  if (tieneRol(usuario, "ENCARGADO")) return esEncargadoDelSector(solicitud, usuario);
  return false;
}

export function puedeEliminar(solicitud: OrdenCompra, usuario: Usuario): boolean {
  return solicitud.estado === "BORRADOR" && esDeLaSolicitud(solicitud, usuario);
}

// Editar una OC aprobada (la reenvía a aprobación). El backend además bloquea si
// ya tiene órdenes de pago asociadas; eso se refleja con el error al guardar.
export function puedeEditar(solicitud: OrdenCompra, usuario: Usuario): boolean {
  return solicitud.estado === "APROBADO" && esDeLaSolicitud(solicitud, usuario);
}

// De una OC aprobada se derivan las Órdenes de Pago (Fase 2). Crear una OP no está
// restringido por rol en el backend, así que el gate acá es el estado de la OC.
// En una OC de pago único la OP se genera sola al aprobar, así que no se ofrece el
// alta manual (evita una OP duplicada que excedería el monto).
export function puedeCrearOrdenPago(solicitud: OrdenCompra): boolean {
  return solicitud.estado === "APROBADO" && !solicitud.esPagoUnico;
}
