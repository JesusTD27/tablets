import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListPrestamos,
  useCreatePrestamo,
  useListUsuarios,
  useListTablets,
  getListPrestamosQueryKey,
} from "@workspace/api-client-react";
import FirmaCanvas, { FirmaCanvasRef } from "@/components/FirmaCanvas";
import TablaRegistros from "@/components/TablaRegistros";

export default function FormularioPrestamo() {
  const [usuarioId, setUsuarioId] = useState<number | "">("");
  const [tabletId, setTabletId] = useState<number | "">("");
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);
  const firmaRef = useRef<FirmaCanvasRef>(null);
  const queryClient = useQueryClient();

  const { data: usuarios = [] } = useListUsuarios();
  const { data: tablets = [] } = useListTablets();
  const { data: registros = [], isLoading } = useListPrestamos();

  const createMutation = useCreatePrestamo({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPrestamosQueryKey() });
        setUsuarioId("");
        setTabletId("");
        firmaRef.current?.limpiar();
        setExito(true);
        setTimeout(() => setExito(false), 3000);
      },
      onError: () => {
        setError("Error al guardar el prestamo. Intente nuevamente.");
      },
    },
  });

  // Solo ocupadas las que tienen estado "pendiente" (las entregadas quedan libres)
  const tabletsOcupadas = new Set(
    registros.filter((r) => r.estado === "pendiente").map((r) => r.tabletId)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!usuarioId) {
      setError("Por favor seleccione una persona.");
      return;
    }
    if (!tabletId) {
      setError("Por favor seleccione una tablet.");
      return;
    }
    if (firmaRef.current?.estaVacio()) {
      setError("Por favor agregue la firma digital.");
      return;
    }
    createMutation.mutate({
      data: {
        usuarioId: Number(usuarioId),
        tabletId: Number(tabletId),
        firma: firmaRef.current?.getDataURL() ?? "",
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8">
        <h2 className="text-lg font-semibold text-slate-700 mb-6">Nuevo prestamo</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Persona */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">
              Persona <span className="text-blue-500">*</span>
            </label>
            <select
              value={usuarioId}
              onChange={(e) => setUsuarioId(e.target.value ? Number(e.target.value) : "")}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
            >
              <option value="">-- Seleccione una persona --</option>
              {usuarios.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre} {u.apellido}
                </option>
              ))}
            </select>
          </div>

          {/* Tablet */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">
              Numero de Tablet <span className="text-blue-500">*</span>
            </label>
            <div className="grid grid-cols-5 gap-2">
              {tablets.map((t) => {
                const ocupada = tabletsOcupadas.has(t.id);
                const seleccionada = tabletId === t.id;
                return (
                  <button
                    type="button"
                    key={t.id}
                    disabled={ocupada}
                    onClick={() => setTabletId(seleccionada ? "" : t.id)}
                    className={`py-3 rounded-xl text-sm font-bold border-2 transition-all ${
                      ocupada
                        ? "bg-red-50 border-red-200 text-red-400 cursor-not-allowed"
                        : seleccionada
                        ? "bg-blue-600 border-blue-600 text-white shadow-md"
                        : "bg-white border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-600"
                    }`}
                    title={ocupada ? "Tablet en uso" : `Tablet ${t.numero}`}
                  >
                    {t.numero}
                    {ocupada && (
                      <div className="text-[9px] font-normal leading-tight mt-0.5">en uso</div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Firma */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-slate-600">
                Firma Digital <span className="text-blue-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => firmaRef.current?.limpiar()}
                className="text-xs text-blue-500 hover:text-blue-700 transition font-medium"
              >
                Limpiar firma
              </button>
            </div>
            <div className="rounded-lg overflow-hidden border border-slate-200">
              <FirmaCanvas ref={firmaRef} width={800} height={150} />
            </div>
            <p className="text-xs text-slate-400 mt-1.5">
              Dibuje su firma con el dedo o el mouse en el area de arriba
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-1-9v4a1 1 0 102 0V9a1 1 0 10-2 0zm0-4a1 1 0 112 0 1 1 0 01-2 0z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          )}
          {exito && (
            <div className="flex items-center gap-2 px-4 py-3 bg-green-50 border border-green-200 rounded-lg text-green-600 text-sm">
              <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Prestamo registrado correctamente.
            </div>
          )}

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-300 text-white font-semibold rounded-lg shadow-sm transition-colors duration-150"
          >
            {createMutation.isPending ? "Guardando..." : "Registrar Prestamo"}
          </button>
        </form>
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-slate-400">Cargando registros...</div>
      ) : (
        registros.length > 0 && <TablaRegistros registros={registros} />
      )}
    </div>
  );
}
