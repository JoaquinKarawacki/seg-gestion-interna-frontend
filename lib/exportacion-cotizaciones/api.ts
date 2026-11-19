import { peticionBinaria } from "@/lib/http/cliente";

// Descarga el Excel con todas las cotizaciones (con comprometido en OP y saldo).
// Endpoint disponible para cualquier usuario autenticado.
export function descargarExcelCotizaciones() {
  return peticionBinaria("/exportacion-cotizaciones");
}
