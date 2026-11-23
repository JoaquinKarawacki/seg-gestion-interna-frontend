"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { useAuth } from "@/lib/auth/contexto";
import { useSectores } from "@/lib/sectores/hooks";
import { useMapaClientes } from "@/lib/clientes/hooks";
import { useProveedores } from "@/lib/proveedores/hooks";
import { useProyectos, useProyecto } from "@/lib/proyectos/hooks";
import { useMapaTiposCambio } from "@/lib/tipos-cambio/hooks";
import { formatearMonto, MONEDAS } from "@/lib/cotizaciones/presentacion";
import { calcularMontoConIva } from "@/lib/iva";
import { useCrearOrdenCompra } from "@/lib/ordenes-compra/hooks";
import {
  CATEGORIAS_ORDEN_COMPRA,
  categoriaRequiereProyecto,
  ETIQUETAS_CATEGORIA,
  ETIQUETAS_TIPO_OC,
  UMBRAL_PDF_USD,
} from "@/lib/ordenes-compra/presentacion";
import { ETIQUETAS_FORMA_PAGO } from "@/lib/ordenes-pago/presentacion";
import type { FormaPago } from "@/lib/ordenes-pago/tipos";
import {
  TAMANO_MAXIMO_ARCHIVO_ADJUNTO_BYTES,
  TIPO_ARCHIVO_ADJUNTO_ACEPTADO,
} from "@/lib/ordenes-compra/tipos";
import type {
  CategoriaOrdenCompra,
  TipoOrdenCompra,
} from "@/lib/ordenes-compra/tipos";
import type { Moneda } from "@/lib/cotizaciones/tipos";
import type { TipoCambio } from "@/lib/tipos-cambio/tipos";
import { Campo } from "@/components/ui/Campo";
import { Select } from "@/components/ui/Select";
import { TextArea } from "@/components/ui/TextArea";
import { Boton } from "@/components/ui/Boton";
import { Cargando } from "@/components/ui/Cargando";
import { EstadoError } from "@/components/ui/EstadoError";

interface DatosFormulario {
  categoria: CategoriaOrdenCompra;
  tipo: TipoOrdenCompra;
  sectorId: string;
  proveedorId: string;
  moneda: Moneda;
  monto: string;
  concepto: string;
  pagaIva: boolean;
  observaciones: string;
  adjunto?: FileList;
  esPagoUnico: boolean;
  pagoUnicoFormaPago?: FormaPago;
}

// Monto neto (sin IVA) convertido a USD. Devuelve null si no se puede calcular
// (monto inválido o falta el tipo de cambio) — en ese caso no se exige el PDF en
// el cliente y la validación dura queda del lado del backend.
function calcularMontoNetoUsd(
  montoNeto: number,
  moneda: Moneda,
  tiposCambio: Map<Moneda, TipoCambio>,
): number | null {
  if (!Number.isFinite(montoNeto) || montoNeto <= 0) return null;
  if (moneda === "USD") return montoNeto;
  const valorMoneda =
    moneda === "UYU" ? 1 : Number(tiposCambio.get(moneda)?.valorEnUyu);
  const valorUsd = Number(tiposCambio.get("USD")?.valorEnUyu);
  if (!valorMoneda || !valorUsd) return null;
  return (montoNeto * valorMoneda) / valorUsd;
}

export function FormularioOrdenCompra() {
  const router = useRouter();
  const { usuario } = useAuth();
  const sectores = useSectores();
  const proveedores = useProveedores();
  const proyectos = useProyectos();
  const mapaClientes = useMapaClientes();
  const mapaTiposCambio = useMapaTiposCambio();

  const [proyectoId, setProyectoId] = useState("");
  const [errorProyecto, setErrorProyecto] = useState<string | undefined>();

  const proyectoSeleccionado = useProyecto(proyectoId || undefined);
  const clienteNombre = proyectoSeleccionado.data
    ? mapaClientes.get(proyectoSeleccionado.data.clienteId)?.nombre ?? "—"
    : "";

  const crear = useCrearOrdenCompra();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DatosFormulario>({
    defaultValues: {
      categoria: "PROYECTOS_ESCO",
      tipo: "ARTICULO",
      sectorId: usuario?.sectorId ?? "",
      proveedorId: "",
      moneda: "UYU",
      monto: "",
      concepto: "",
      pagaIva: false,
      observaciones: "",
      esPagoUnico: false,
    },
  });

  const categoria = useWatch({ control, name: "categoria" });
  const esPagoUnico = useWatch({ control, name: "esPagoUnico" });
  const pagaIva = useWatch({ control, name: "pagaIva" });
  const monto = useWatch({ control, name: "monto" });
  const moneda = useWatch({ control, name: "moneda" });
  const montoNumero = Number(monto);
  const mostrarMontoConIva = pagaIva && Number.isFinite(montoNumero) && montoNumero > 0;

  const requiereProyecto = categoriaRequiereProyecto(categoria);
  const montoNetoUsd = calcularMontoNetoUsd(montoNumero, moneda, mapaTiposCambio);
  const pdfObligatorio = montoNetoUsd !== null && montoNetoUsd >= UMBRAL_PDF_USD;

  async function alEnviar(datos: DatosFormulario) {
    if (requiereProyecto && !proyectoId) {
      setErrorProyecto("Requerido");
      return;
    }
    setErrorProyecto(undefined);

    const nueva = await crear.mutateAsync({
      categoria: datos.categoria,
      tipo: datos.tipo,
      sectorId: datos.sectorId,
      proveedorId: datos.proveedorId,
      proyectoId: requiereProyecto ? proyectoId : undefined,
      moneda: datos.moneda,
      monto: Number(datos.monto),
      concepto: datos.concepto,
      pagaIva: datos.pagaIva,
      ivaIncluido: false,
      observaciones: datos.observaciones || undefined,
      esPagoUnico: datos.esPagoUnico,
      pagoUnicoFormaPago: datos.esPagoUnico ? datos.pagoUnicoFormaPago : undefined,
      adjunto: datos.adjunto?.[0],
    });
    router.push(`/ordenes-compra/${nueva.id}`);
  }

  if (sectores.isLoading || proveedores.isLoading || proyectos.isLoading) {
    return <Cargando etiqueta="Cargando formulario..." />;
  }
  if (sectores.isError) return <EstadoError error={sectores.error} />;
  if (proveedores.isError) return <EstadoError error={proveedores.error} />;
  if (proyectos.isError) return <EstadoError error={proyectos.error} />;

  return (
    <form onSubmit={handleSubmit(alEnviar)} className="flex flex-col gap-5">
      {crear.error ? <EstadoError error={crear.error} /> : null}

      <Select etiqueta="Categoría" error={errors.categoria?.message} {...register("categoria")}>
        {CATEGORIAS_ORDEN_COMPRA.map((valor) => (
          <option key={valor} value={valor}>
            {ETIQUETAS_CATEGORIA[valor]}
          </option>
        ))}
      </Select>

      {requiereProyecto ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            etiqueta="Proyecto"
            value={proyectoId}
            error={errorProyecto}
            onChange={(evento) => setProyectoId(evento.target.value)}
          >
            <option value="">— Seleccionar —</option>
            {proyectos.data?.map((proyecto) => {
              const cliente = mapaClientes.get(proyecto.clienteId)?.nombre ?? "—";
              return (
                <option key={proyecto.id} value={proyecto.id}>
                  {proyecto.codigoInversion} - {proyecto.nombre} - {cliente}
                </option>
              );
            })}
          </Select>
          <Campo etiqueta="Cliente" value={clienteNombre} disabled readOnly />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          etiqueta="Proveedor"
          error={errors.proveedorId?.message}
          {...register("proveedorId", { required: "Requerido" })}
        >
          <option value="">— Seleccionar —</option>
          {proveedores.data?.map((proveedor) => (
            <option key={proveedor.id} value={proveedor.id}>
              {proveedor.nombre}
            </option>
          ))}
        </Select>
        <Select etiqueta="Tipo" error={errors.tipo?.message} {...register("tipo")}>
          {Object.entries(ETIQUETAS_TIPO_OC).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          etiqueta="Sector"
          error={errors.sectorId?.message}
          {...register("sectorId", { required: "Requerido" })}
        >
          <option value="">— Seleccionar —</option>
          {sectores.data?.map((sector) => (
            <option key={sector.id} value={sector.id}>
              {sector.nombre}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Select etiqueta="Moneda" error={errors.moneda?.message} {...register("moneda")}>
          {MONEDAS.map((moneda) => (
            <option key={moneda} value={moneda}>
              {moneda}
            </option>
          ))}
        </Select>
        <div className="sm:col-span-2">
          <Campo
            etiqueta="Monto (sin IVA)"
            type="number"
            step="0.01"
            error={errors.monto?.message}
            {...register("monto", {
              required: "Requerido",
              min: { value: 0.01, message: "Debe ser mayor a cero" },
            })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" className="h-4 w-4 accent-seg-rojo" {...register("pagaIva")} />
          ¿Paga IVA?
        </label>
        {mostrarMontoConIva ? (
          <div className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 px-4 py-3 text-sm">
            <span className="text-gray-500">Monto con IVA (22%)</span>
            <span className="font-medium text-gray-800">
              {formatearMonto(String(calcularMontoConIva(montoNumero)), moneda)}
            </span>
          </div>
        ) : null}
      </div>

      <TextArea
        etiqueta="Concepto"
        error={errors.concepto?.message}
        {...register("concepto", { required: "Requerido" })}
      />

      <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <input type="checkbox" className="h-4 w-4 accent-seg-rojo" {...register("esPagoUnico")} />
          Pago único — al aprobar, se genera la orden de pago ya aprobada
        </label>
        {esPagoUnico ? (
          <div className="mt-4">
            <Select
              etiqueta="Forma de pago"
              error={errors.pagoUnicoFormaPago?.message}
              {...register("pagoUnicoFormaPago", {
                validate: (valor) => !esPagoUnico || Boolean(valor) || "Requerido",
              })}
            >
              <option value="">— Seleccionar —</option>
              {Object.entries(ETIQUETAS_FORMA_PAGO).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </Select>
            <p className="mt-2 text-xs text-gray-500">
              Al aprobar esta orden de compra se creará automáticamente una orden de pago por el
              monto total, con esta forma de pago.
            </p>
          </div>
        ) : null}
      </div>

      <TextArea etiqueta="Observaciones (opcional)" {...register("observaciones")} />

      <Campo
        etiqueta={`Adjunto PDF ${pdfObligatorio ? "(obligatorio)" : "(opcional)"}`}
        type="file"
        accept={TIPO_ARCHIVO_ADJUNTO_ACEPTADO}
        error={errors.adjunto?.message}
        {...register("adjunto", {
          validate: (lista) => {
            const archivo = lista?.[0];
            if (!archivo) {
              return pdfObligatorio
                ? `El adjunto es obligatorio para ${UMBRAL_PDF_USD} USD o más (sin IVA)`
                : true;
            }
            if (archivo.type !== TIPO_ARCHIVO_ADJUNTO_ACEPTADO) return "El archivo debe ser un PDF";
            if (archivo.size > TAMANO_MAXIMO_ARCHIVO_ADJUNTO_BYTES)
              return "El PDF no puede superar los 10MB";
            return true;
          },
        })}
      />

      <Boton type="submit" disabled={isSubmitting} className="self-start">
        Crear orden de compra
      </Boton>
    </form>
  );
}
