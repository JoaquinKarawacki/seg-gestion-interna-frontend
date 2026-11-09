import type { Moneda } from "@/lib/cotizaciones/tipos";
import type { FormaPago } from "@/lib/ordenes-pago/tipos";

export type TipoOrdenCompra = "ARTICULO" | "SERVICIO" | "OTROS";
export type CategoriaOrdenCompra =
  | "PROYECTOS_ESCO"
  | "PRODUCTOS_STOCK"
  | "PRODUCTOS_REPOSICION"
  | "INTERNO_SEG"
  | "OTROS"
  | "SEG_GREENPOWER"
  | "SEG_HELIOTEC";
export type EstadoOC =
  | "BORRADOR"
  | "PENDIENTE"
  | "APROBADO"
  | "RECHAZADO"
  | "ANULADO";

// La "Orden de Compra" (OC) de negocio. En el código/backend es OrdenCompra y
// vive en /ordenes-compra. No confundir con el módulo `ordenes-pago` del front,
// que modela la "Orden de Pago" (OP).
export interface OrdenCompra {
  id: string;
  numero: number;
  categoria: CategoriaOrdenCompra;
  tipo: TipoOrdenCompra;
  fecha: string;
  solicitanteId: string;
  sectorId: string;
  proveedorId: string;
  clienteId: string | null;
  proyectoId: string | null;
  cotizacionId: string;
  moneda: Moneda;
  monto: string;
  concepto: string;
  pagaIva: boolean;
  ivaIncluido: boolean;
  observaciones: string | null;
  archivoPdfRuta: string | null;
  estado: EstadoOC;
  esPagoUnico: boolean;
  pagoUnicoFormaPago: FormaPago | null;
}

// `proyectoId` solo se manda en las categorías con proyecto (PROYECTOS_ESCO).
// El adjunto es obligatorio solo si el monto sin IVA >= 1000 USD (validado en el
// backend); por eso es opcional en el tipo.
export interface CrearOrdenCompraDto {
  categoria: CategoriaOrdenCompra;
  tipo: TipoOrdenCompra;
  sectorId: string;
  proveedorId: string;
  proyectoId?: string;
  moneda: Moneda;
  monto: number;
  concepto: string;
  pagaIva: boolean;
  ivaIncluido: boolean;
  observaciones?: string;
  adjunto?: File;
  // Pago único: al aprobar la OC, el backend genera la OP por el total con esta forma de pago.
  esPagoUnico?: boolean;
  pagoUnicoFormaPago?: FormaPago;
}

// Edición de una OC aprobada (vuelve a PENDIENTE). Categoría, proyecto y sector
// quedan fijos; el adjunto no se edita acá.
export interface ModificarOrdenCompraDto {
  tipo: TipoOrdenCompra;
  proveedorId: string;
  moneda: Moneda;
  monto: number;
  concepto: string;
  pagaIva: boolean;
  ivaIncluido: boolean;
  observaciones?: string;
}

export interface FiltrosOrdenCompra {
  proyectoId?: string;
  estado?: EstadoOC;
  sectorId?: string;
  solicitanteId?: string;
  pagina?: number;
  porPagina?: number;
}

export interface HistorialOrdenCompra {
  id: string;
  estadoAnterior: EstadoOC;
  estadoNuevo: EstadoOC;
  usuarioId: string;
  motivo: string | null;
  creadoEn: string;
}

export const TIPO_ARCHIVO_ADJUNTO_ACEPTADO = "application/pdf";
export const TAMANO_MAXIMO_ARCHIVO_ADJUNTO_BYTES = 10 * 1024 * 1024;
