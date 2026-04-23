import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListUsuarios,
  useCreateUsuario,
  useDeleteUsuario,
  getListUsuariosQueryKey,
} from "@workspace/api-client-react";

export default function Usuarios() {
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);
  const queryClient = useQueryClient();

  const { data: usuarios = [], isLoading } = useListUsuarios();

  const createMutation = useCreateUsuario({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsuariosQueryKey() });
        setNombre("");
        setApellido("");
        setExito(true);
        setTimeout(() => setExito(false), 3000);
      },
      onError: () => setError("Error al guardar. Intente nuevamente."),
    },
  });

  const deleteMutation = useDeleteUsuario({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsuariosQueryKey() });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!nombre.trim() || !apellido.trim()) {
      setError("Complete nombre y apellido.");
      return;
    }
    createMutation.mutate({ data: { nombre: nombre.trim(), apellido: apellido.trim() } });
  };

  return (
    <div className="space-y-6">
      {/* Formulario agregar */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-700 mb-5">Agregar persona</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">
                Nombre <span className="text-blue-500">*</span>
              </label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Maria"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">
                Apellido <span className="text-blue-500">*</span>
              </label>
              <input
                type="text"
                value={apellido}
                onChange={(e) => setApellido(e.target.value)}
                placeholder="Ej: Garcia"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>
          </div>
          {error && (
            <p className="text-red-500 text-sm">{error}</p>
          )}
          {exito && (
            <p className="text-green-600 text-sm">Persona agregada correctamente.</p>
          )}
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {createMutation.isPending ? "Guardando..." : "Agregar persona"}
          </button>
        </form>
      </div>

      {/* Lista */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-700">
            Personas registradas
            <span className="ml-2 text-sm font-normal text-slate-400">({usuarios.length})</span>
          </h2>
        </div>

        {isLoading ? (
          <div className="text-center py-10 text-slate-400">Cargando...</div>
        ) : usuarios.length === 0 ? (
          <div className="text-center py-10 text-slate-400">No hay personas registradas todavia.</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {usuarios.map((u, idx) => (
              <li key={u.id} className="flex items-center justify-between px-6 py-3.5 hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                    {idx + 1}
                  </div>
                  <span className="text-slate-800 font-medium">
                    {u.nombre} {u.apellido}
                  </span>
                </div>
                <button
                  onClick={() => {
                    if (confirm(`Eliminar a ${u.nombre} ${u.apellido}?`)) {
                      deleteMutation.mutate({ id: u.id });
                    }
                  }}
                  className="text-red-400 hover:text-red-600 transition-colors p-1"
                  title="Eliminar"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
