import { useState } from "react";
import {
  useListPrestamos,
  useListFechasDisponibles,
} from "@workspace/api-client-react";
import TablaRegistros from "@/components/TablaRegistros";

export default function Historial() {
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string>("");

  const { data: fechas = [], isLoading: loadingFechas } = useListFechasDisponibles();

  const { data: registros = [], isLoading: loadingRegistros } = useListPrestamos(
    fechaSeleccionada ? { fecha: fechaSeleccionada } : {},
    {
      query: {
        enabled: !!fechaSeleccionada,
      },
    }
  );

  const formatFechaLabel = (fecha: string) => {
    const [year, month, day] = fecha.split("-");
    return `${day}/${month}/${year}`;
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-700 mb-4">Consultar por fecha</h2>

        {loadingFechas ? (
          <p className="text-slate-400 text-sm">Cargando fechas...</p>
        ) : fechas.length === 0 ? (
          <p className="text-slate-400 text-sm">No hay registros historicos todavia.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {fechas.map((fecha) => (
              <button
                key={fecha}
                onClick={() => setFechaSeleccionada(fecha === fechaSeleccionada ? "" : fecha)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  fechaSeleccionada === fecha
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-600 border-slate-200 hover:border-blue-400 hover:text-blue-600"
                }`}
              >
                {formatFechaLabel(fecha)}
              </button>
            ))}
          </div>
        )}
      </div>

      {fechaSeleccionada && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-sm text-slate-500 font-medium">
              Turno del {formatFechaLabel(fechaSeleccionada)} (02:00 AM — 02:00 AM del dia siguiente)
            </span>
          </div>

          {loadingRegistros ? (
            <div className="text-center py-8 text-slate-400">Cargando registros...</div>
          ) : registros.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400">
              No hay registros para esta fecha.
            </div>
          ) : (
            <TablaRegistros registros={registros} soloLectura />
          )}
        </div>
      )}

      {!fechaSeleccionada && fechas.length > 0 && (
        <div className="text-center py-8 text-slate-400 text-sm">
          Selecciona una fecha para ver los prestamos de ese dia.
        </div>
      )}
    </div>
  );
}
