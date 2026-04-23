import { useQueryClient } from "@tanstack/react-query";
import {
  useDeletePrestamo,
  useUpdatePrestamoEstado,
  getListPrestamosQueryKey,
} from "@workspace/api-client-react";

interface Registro {
  id: number;
  usuarioId: number;
  tabletId: number;
  nombreCompleto: string;
  numeroTablet: number;
  firma: string;
  estado: string;
  fecha: string;
}

interface Props {
  registros: Registro[];
  soloLectura?: boolean;
}

function descargarJSON(registros: Registro[]) {
  const datos = registros.map((r) => ({
    id: r.id,
    nombre: r.nombreCompleto,
    tablet: r.numeroTablet,
    estado: r.estado,
    fecha: r.fecha,
    firma: r.firma,
  }));
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `prestamos_${new Date().toLocaleDateString("es-AR").replace(/\//g, "-")}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

async function descargarPDF(registros: Registro[]) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  doc.setFontSize(16);
  doc.setTextColor(30, 64, 175);
  doc.text("Prestamo de Tablets", 14, 14);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`Generado: ${new Date().toLocaleString("es-AR")}`, 14, 20);

  const ROW_HEIGHT = 20;
  const SIG_COL_WIDTH = 50;

  const rows = registros.map((r) => [
    r.nombreCompleto,
    `Tablet ${r.numeroTablet}`,
    r.estado === "entregado" ? "Entregado" : "Pendiente",
    r.fecha,
    "",
  ]);

  autoTable(doc, {
    startY: 25,
    head: [["Nombre", "Tablet", "Estado", "Fecha/Hora", "Firma"]],
    body: rows,
    headStyles: { fillColor: [30, 64, 175], textColor: 255, fontStyle: "bold", fontSize: 9 },
    bodyStyles: { fontSize: 9, minCellHeight: ROW_HEIGHT },
    columnStyles: { 4: { cellWidth: SIG_COL_WIDTH } },
    didDrawCell: (data) => {
      if (data.section === "body" && data.column.index === 4) {
        const firma = registros[data.row.index]?.firma;
        if (firma) {
          const padding = 2;
          doc.addImage(
            firma, "PNG",
            data.cell.x + padding,
            data.cell.y + padding,
            SIG_COL_WIDTH - padding * 2,
            ROW_HEIGHT - padding * 2
          );
        }
      }
    },
    alternateRowStyles: { fillColor: [241, 245, 249] },
  });

  doc.save(`prestamos_${new Date().toLocaleDateString("es-AR").replace(/\//g, "-")}.pdf`);
}

async function descargarExcel(registros: Registro[]) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Prestamo de Tablets";
  const ws = wb.addWorksheet("Prestamos");

  const ROW_HEIGHT_PX = 60;
  const SIG_COL_WIDTH_PX = 160;
  const SIG_CELL_HEIGHT_PX = 56;

  ws.columns = [
    { header: "Nombre", key: "nombre", width: 28 },
    { header: "Tablet", key: "tablet", width: 10 },
    { header: "Estado", key: "estado", width: 12 },
    { header: "Fecha / Hora", key: "fecha", width: 22 },
    { header: "Firma", key: "firma", width: 22 },
  ];

  const headerRow = ws.getRow(1);
  headerRow.height = 20;
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E40AF" } };
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.alignment = { vertical: "middle", horizontal: "center" };
  });

  for (let i = 0; i < registros.length; i++) {
    const r = registros[i];
    const rowIndex = i + 2;
    const row = ws.addRow({
      nombre: r.nombreCompleto,
      tablet: `Tablet ${r.numeroTablet}`,
      estado: r.estado === "entregado" ? "Entregado" : "Pendiente",
      fecha: r.fecha,
      firma: "",
    });
    row.height = ROW_HEIGHT_PX * 0.75;
    row.eachCell({ includeEmpty: true }, (cell, colNum) => {
      cell.alignment = { vertical: "middle", horizontal: colNum === 5 ? "center" : "left" };
      if (r.estado === "entregado") {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0FDF4" } };
      }
    });

    try {
      const base64 = r.firma.includes(",") ? r.firma.split(",")[1] : r.firma;
      const imageId = wb.addImage({ base64, extension: "png" });
      ws.addImage(imageId, {
        tl: { col: 4, row: rowIndex - 1 },
        ext: { width: SIG_COL_WIDTH_PX, height: SIG_CELL_HEIGHT_PX },
        editAs: "oneCell",
      });
    } catch {
      // firma invalida, se deja vacio
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `prestamos_${new Date().toLocaleDateString("es-AR").replace(/\//g, "-")}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function TablaRegistros({ registros, soloLectura = false }: Props) {
  const queryClient = useQueryClient();

  const deleteMutation = useDeletePrestamo({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPrestamosQueryKey() });
      },
    },
  });

  const estadoMutation = useUpdatePrestamoEstado({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPrestamosQueryKey() });
      },
    },
  });

  const toggleEstado = (id: number, estadoActual: string) => {
    estadoMutation.mutate({ id, data: { estado: estadoActual === "entregado" ? "pendiente" : "entregado" } });
  };

  const totalEntregados = registros.filter((r) => r.estado === "entregado").length;
  const totalPendientes = registros.filter((r) => r.estado === "pendiente").length;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-semibold text-slate-700">Registros del turno</h2>
          <div className="flex gap-3 mt-1">
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
              {totalPendientes} pendiente{totalPendientes !== 1 ? "s" : ""}
            </span>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-100 text-green-700">
              {totalEntregados} entregada{totalEntregados !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => descargarPDF(registros)} className="flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
            PDF
          </button>
          <button onClick={() => descargarExcel(registros)} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            Excel
          </button>
          <button onClick={() => descargarJSON(registros)} className="flex items-center gap-1.5 px-3 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-lg transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
            JSON
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-slate-500 uppercase text-xs tracking-wide">
              <th className="text-left px-5 py-3 font-semibold">#</th>
              <th className="text-left px-5 py-3 font-semibold">Nombre</th>
              <th className="text-left px-5 py-3 font-semibold">Tablet</th>
              <th className="text-left px-5 py-3 font-semibold">Hora</th>
              <th className="text-left px-5 py-3 font-semibold">Estado</th>
              <th className="text-left px-5 py-3 font-semibold">Firma</th>
              {!soloLectura && <th className="px-5 py-3"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {registros.map((r, idx) => (
              <tr key={r.id} className={`transition-colors ${r.estado === "entregado" ? "bg-green-50/50" : "hover:bg-blue-50"}`}>
                <td className="px-5 py-3 text-slate-400 font-medium">{idx + 1}</td>
                <td className="px-5 py-3 text-slate-800 font-medium">{r.nombreCompleto}</td>
                <td className="px-5 py-3">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                    Tablet {r.numeroTablet}
                  </span>
                </td>
                <td className="px-5 py-3 text-slate-500 text-xs">{r.fecha}</td>
                <td className="px-5 py-3">
                  {soloLectura ? (
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${r.estado === "entregado" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                      {r.estado === "entregado" ? "Entregado" : "Pendiente"}
                    </span>
                  ) : (
                    <button
                      onClick={() => toggleEstado(r.id, r.estado)}
                      disabled={estadoMutation.isPending}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${r.estado === "entregado" ? "bg-green-100 text-green-700 border-green-200 hover:bg-green-200" : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"}`}
                    >
                      {r.estado === "entregado" ? (
                        <><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>Entregado</>
                      ) : (
                        <><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>Pendiente</>
                      )}
                    </button>
                  )}
                </td>
                <td className="px-5 py-3">
                  <img src={r.firma} alt="Firma" className="h-10 max-w-[120px] object-contain border border-slate-200 rounded bg-white" />
                </td>
                {!soloLectura && (
                  <td className="px-5 py-3">
                    <button onClick={() => deleteMutation.mutate({ id: r.id })} className="text-red-400 hover:text-red-600 transition-colors" title="Eliminar">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
