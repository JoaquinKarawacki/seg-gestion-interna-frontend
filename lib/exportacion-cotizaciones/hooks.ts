import { useMutation } from "@tanstack/react-query";
import { descargarExcelCotizaciones } from "@/lib/exportacion-cotizaciones/api";

// Baja el Excel y dispara la descarga en el navegador (mismo patrón que la
// descarga de compras). El nombre del archivo lo define el backend.
export function useDescargarExcelCotizaciones() {
  return useMutation({
    mutationFn: async () => {
      const { blob, nombreArchivo } = await descargarExcelCotizaciones();
      const url = window.URL.createObjectURL(blob);
      const enlace = window.document.createElement("a");
      enlace.href = url;
      enlace.download = nombreArchivo ?? "cotizaciones.xlsx";
      window.document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.URL.revokeObjectURL(url);
    },
  });
}
