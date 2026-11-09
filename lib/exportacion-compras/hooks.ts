import { useMutation } from "@tanstack/react-query";
import { descargarExcelCompras } from "@/lib/exportacion-compras/api";

// Baja el Excel y dispara la descarga en el navegador (mismo patrón que la
// descarga de pagos). El nombre del archivo lo define el backend.
export function useDescargarExcelCompras() {
  return useMutation({
    mutationFn: async () => {
      const { blob, nombreArchivo } = await descargarExcelCompras();
      const url = window.URL.createObjectURL(blob);
      const enlace = window.document.createElement("a");
      enlace.href = url;
      enlace.download = nombreArchivo ?? "ordenes-compra.xlsx";
      window.document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.URL.revokeObjectURL(url);
    },
  });
}
