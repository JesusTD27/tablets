import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListTablets,
  useCreateTablet,
  useDeleteTablet,
  getListTabletsQueryKey,
} from "@workspace/api-client-react";

export default function Tablets() {
  const [numero, setNumero] = useState("");
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);
  const queryClient = useQueryClient();

  const { data: tablets = [], isLoading } = useListTablets();

  const createMutation = useCreateTablet({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTabletsQueryKey() });
        setNumero("");
        setExito(true);
        setTimeout(() => setExito(false), 3000);
      },
      onError: () => setError("Error: ese numero de tablet ya existe o es invalido."),
    },
  });

  const deleteMutation = useDeleteTablet({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTabletsQueryKey() });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const n = parseInt(numero, 10);
    if (isNaN(n) || n < 1) {
      setError("Ingrese un numero valido mayor a 0.");
      return;
    }
    createMutation.mutate({ data: { numero: n } });
  };

  return (
    <div className="space-y-6">
      {/* Formulario agregar */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-700 mb-5">Agregar tablet</h2>
        <form onSubmit={handleSubmit} className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-600 mb-1.5">
              Numero de tablet <span className="text-blue-500">*</span>
            </label>
            <input
              type="number"
              min={1}
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              placeholder="Ej: 11"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
            />
          </div>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {createMutation.isPending ? "..." : "Agregar"}
          </button>
        </form>
        {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
        {exito && <p className="text-green-600 text-sm mt-3">Tablet agregada correctamente.</p>}
      </div>

      {/* Lista */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-700">
            Tablets registradas
            <span className="ml-2 text-sm font-normal text-slate-400">({tablets.length})</span>
          </h2>
        </div>

        {isLoading ? (
          <div className="text-center py-10 text-slate-400">Cargando...</div>
        ) : tablets.length === 0 ? (
          <div className="text-center py-10 text-slate-400">No hay tablets registradas.</div>
        ) : (
          <div className="p-6">
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-3">
              {tablets.map((t) => (
                <div
                  key={t.id}
                  className="relative group flex flex-col items-center justify-center aspect-square rounded-xl bg-blue-50 border-2 border-blue-200 text-blue-700 font-bold text-lg"
                >
                  {t.numero}
                  <button
                    onClick={() => {
                      if (confirm(`Eliminar tablet ${t.numero}?`)) {
                        deleteMutation.mutate({ id: t.id });
                      }
                    }}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow"
                    title="Eliminar"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
