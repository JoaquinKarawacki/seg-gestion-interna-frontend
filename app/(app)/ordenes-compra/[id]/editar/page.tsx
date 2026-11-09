"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth/contexto";
import { useOrdenCompra } from "@/lib/ordenes-compra/hooks";
import { puedeEditar } from "@/lib/ordenes-compra/presentacion";
import { FormularioEditarOrdenCompra } from "@/components/ordenes-compra/FormularioEditarOrdenCompra";
import { Cargando } from "@/components/ui/Cargando";
import { EstadoError } from "@/components/ui/EstadoError";

export default function PaginaEditarOrdenCompra() {
  const { id } = useParams<{ id: string }>();
  const { usuario } = useAuth();
  const solicitud = useOrdenCompra(id);

  if (solicitud.isLoading)
    return <Cargando etiqueta="Cargando orden de compra..." />;
  if (solicitud.isError) return <EstadoError error={solicitud.error} />;
  if (!solicitud.data || !usuario) return null;

  const datos = solicitud.data;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10 animate-[fade-in_200ms_ease-out]">
      <div>
        <Link
          href={`/ordenes-compra/${datos.id}`}
          className="text-sm text-gray-500 hover:text-seg-rojo"
        >
          ← Orden de compra #{datos.numero}
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">
          Editar orden de compra #{datos.numero}
        </h1>
      </div>

      {puedeEditar(datos, usuario) ? (
        <FormularioEditarOrdenCompra orden={datos} />
      ) : (
        <p className="text-sm text-gray-500">
          Esta orden de compra no se puede editar: solo las aprobadas, y según tus
          permisos sobre el sector.
        </p>
      )}
    </div>
  );
}
