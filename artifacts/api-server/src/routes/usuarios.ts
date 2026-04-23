import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usuariosTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/usuarios", async (_req, res): Promise<void> => {
  const rows = await db.select().from(usuariosTable).orderBy(usuariosTable.apellido);
  res.json(rows.map((r) => ({ id: r.id, nombre: r.nombre, apellido: r.apellido })));
});

router.post("/usuarios", async (req, res): Promise<void> => {
  const { nombre, apellido } = req.body;
  if (!nombre?.trim() || !apellido?.trim()) {
    res.status(400).json({ error: "Nombre y apellido son requeridos" });
    return;
  }
  const [row] = await db
    .insert(usuariosTable)
    .values({ nombre: nombre.trim(), apellido: apellido.trim() })
    .returning();
  res.status(201).json({ id: row.id, nombre: row.nombre, apellido: row.apellido });
});

router.delete("/usuarios/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "ID invalido" });
    return;
  }
  const [deleted] = await db
    .delete(usuariosTable)
    .where(eq(usuariosTable.id, id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Usuario no encontrado" });
    return;
  }
  res.sendStatus(204);
});

export default router;
