import { Router, type IRouter } from "express";
import { eq, gte } from "drizzle-orm";
import { db, prestamosTable, usuariosTable, tabletsTable } from "@workspace/db";

const router: IRouter = Router();

function formatPrestamo(row: {
  id: number;
  usuarioId: number;
  tabletId: number;
  firma: string;
  estado: string;
  fecha: Date;
  nombreCompleto: string;
  numeroTablet: number;
}) {
  return {
    id: row.id,
    usuarioId: row.usuarioId,
    tabletId: row.tabletId,
    nombreCompleto: row.nombreCompleto,
    numeroTablet: row.numeroTablet,
    firma: row.firma,
    estado: row.estado,
    fecha: row.fecha.toLocaleString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

function getTurnoRange(fechaParam?: string): { desde: Date; hasta: Date } {
  const ARS_OFFSET_HOURS = -3;

  if (fechaParam) {
    const [year, month, day] = fechaParam.split("-").map(Number);
    const desde = new Date(
      Date.UTC(year, month - 1, day, 2 - ARS_OFFSET_HOURS, 0, 0, 0)
    );
    const hasta = new Date(desde.getTime() + 24 * 60 * 60 * 1000);
    return { desde, hasta };
  }

  const nowUtc = Date.now();
  const arsNow = new Date(nowUtc + ARS_OFFSET_HOURS * 60 * 60 * 1000);
  const arsHour = arsNow.getUTCHours();

  let turnoStartArs: Date;
  if (arsHour >= 2) {
    turnoStartArs = new Date(
      Date.UTC(arsNow.getUTCFullYear(), arsNow.getUTCMonth(), arsNow.getUTCDate(), 2, 0, 0, 0)
    );
  } else {
    const yesterday = new Date(arsNow.getTime() - 24 * 60 * 60 * 1000);
    turnoStartArs = new Date(
      Date.UTC(yesterday.getUTCFullYear(), yesterday.getUTCMonth(), yesterday.getUTCDate(), 2, 0, 0, 0)
    );
  }

  const desde = new Date(turnoStartArs.getTime() - ARS_OFFSET_HOURS * 60 * 60 * 1000);
  const hasta = new Date(desde.getTime() + 24 * 60 * 60 * 1000);
  return { desde, hasta };
}

async function getPrestamosWithJoin(desde: Date, hasta: Date) {
  const rows = await db
    .select({
      id: prestamosTable.id,
      usuarioId: prestamosTable.usuarioId,
      tabletId: prestamosTable.tabletId,
      firma: prestamosTable.firma,
      estado: prestamosTable.estado,
      fecha: prestamosTable.fecha,
      nombre: usuariosTable.nombre,
      apellido: usuariosTable.apellido,
      numeroTablet: tabletsTable.numero,
    })
    .from(prestamosTable)
    .innerJoin(usuariosTable, eq(prestamosTable.usuarioId, usuariosTable.id))
    .innerJoin(tabletsTable, eq(prestamosTable.tabletId, tabletsTable.id))
    .where(gte(prestamosTable.fecha, desde));

  return rows
    .filter((r) => r.fecha < hasta)
    .map((r) =>
      formatPrestamo({
        ...r,
        nombreCompleto: `${r.nombre} ${r.apellido}`,
      })
    );
}

// GET /prestamos?fecha=YYYY-MM-DD
router.get("/prestamos", async (req, res): Promise<void> => {
  const fechaParam = typeof req.query.fecha === "string" ? req.query.fecha : undefined;
  const { desde, hasta } = getTurnoRange(fechaParam);
  const result = await getPrestamosWithJoin(desde, hasta);
  res.json(result);
});

// GET /prestamos/fechas
router.get("/prestamos/fechas", async (_req, res): Promise<void> => {
  const rows = await db.select({ fecha: prestamosTable.fecha }).from(prestamosTable);

  const ARS_OFFSET_HOURS = -3;
  const fechasSet = new Set<string>();

  for (const row of rows) {
    const arsTime = new Date(row.fecha.getTime() + ARS_OFFSET_HOURS * 60 * 60 * 1000);
    const arsHour = arsTime.getUTCHours();
    const turnoDate = arsHour < 2
      ? new Date(arsTime.getTime() - 24 * 60 * 60 * 1000)
      : arsTime;

    const yyyy = turnoDate.getUTCFullYear();
    const mm = String(turnoDate.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(turnoDate.getUTCDate()).padStart(2, "0");
    fechasSet.add(`${yyyy}-${mm}-${dd}`);
  }

  const fechas = Array.from(fechasSet).sort((a, b) => b.localeCompare(a));
  res.json(fechas);
});

// POST /prestamos
router.post("/prestamos", async (req, res): Promise<void> => {
  const { usuarioId, tabletId, firma } = req.body;
  if (!usuarioId || !tabletId || !firma) {
    res.status(400).json({ error: "usuarioId, tabletId y firma son requeridos" });
    return;
  }

  const [row] = await db
    .insert(prestamosTable)
    .values({
      usuarioId: Number(usuarioId),
      tabletId: Number(tabletId),
      firma,
    })
    .returning();

  const [joined] = await db
    .select({
      id: prestamosTable.id,
      usuarioId: prestamosTable.usuarioId,
      tabletId: prestamosTable.tabletId,
      firma: prestamosTable.firma,
      estado: prestamosTable.estado,
      fecha: prestamosTable.fecha,
      nombre: usuariosTable.nombre,
      apellido: usuariosTable.apellido,
      numeroTablet: tabletsTable.numero,
    })
    .from(prestamosTable)
    .innerJoin(usuariosTable, eq(prestamosTable.usuarioId, usuariosTable.id))
    .innerJoin(tabletsTable, eq(prestamosTable.tabletId, tabletsTable.id))
    .where(eq(prestamosTable.id, row.id));

  res.status(201).json(
    formatPrestamo({ ...joined, nombreCompleto: `${joined.nombre} ${joined.apellido}` })
  );
});

// PATCH /prestamos/:id/estado
router.patch("/prestamos/:id/estado", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const { estado } = req.body;

  if (isNaN(id) || !estado) {
    res.status(400).json({ error: "Datos invalidos" });
    return;
  }

  const [updated] = await db
    .update(prestamosTable)
    .set({ estado })
    .where(eq(prestamosTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Prestamo no encontrado" });
    return;
  }

  const [joined] = await db
    .select({
      id: prestamosTable.id,
      usuarioId: prestamosTable.usuarioId,
      tabletId: prestamosTable.tabletId,
      firma: prestamosTable.firma,
      estado: prestamosTable.estado,
      fecha: prestamosTable.fecha,
      nombre: usuariosTable.nombre,
      apellido: usuariosTable.apellido,
      numeroTablet: tabletsTable.numero,
    })
    .from(prestamosTable)
    .innerJoin(usuariosTable, eq(prestamosTable.usuarioId, usuariosTable.id))
    .innerJoin(tabletsTable, eq(prestamosTable.tabletId, tabletsTable.id))
    .where(eq(prestamosTable.id, id));

  res.json(
    formatPrestamo({ ...joined, nombreCompleto: `${joined.nombre} ${joined.apellido}` })
  );
});

// DELETE /prestamos/:id
router.delete("/prestamos/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "ID invalido" });
    return;
  }

  const [deleted] = await db
    .delete(prestamosTable)
    .where(eq(prestamosTable.id, id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Prestamo no encontrado" });
    return;
  }

  res.sendStatus(204);
});

export default router;
