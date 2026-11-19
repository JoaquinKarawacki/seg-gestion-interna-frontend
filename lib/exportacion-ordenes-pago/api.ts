import { peticionBinaria } from "@/lib/http/cliente";

// Descarga el Excel con todas las OP vigentes (sin borradores ni anuladas).
// Endpoint disponible para cualquier usuario autenticado. Distinto del Excel de
// pagos a ejecutar (lib/exportacion-pagos, solo rol PAGOS).
export function descargarExcelOrdenesPago() {
  return peticionBinaria("/exportacion-ordenes-pago");
}
