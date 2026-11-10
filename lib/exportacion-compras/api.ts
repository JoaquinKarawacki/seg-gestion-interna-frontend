import { peticionBinaria } from "@/lib/http/cliente";

// Descarga el Excel con todas las OC vigentes (sin borradores ni anuladas).
// Endpoint disponible para cualquier usuario autenticado.
export function descargarExcelCompras() {
  return peticionBinaria("/exportacion-compras");
}
