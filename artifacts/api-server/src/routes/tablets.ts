import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, tabletsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/tablets", async (_req, res): Promise<void> => {
  const rows = await db.select().from(tabletsTable).orderBy(tabletsTable.numero);
  res.json(rows.map((r) => ({ id: r.id, numero: r.numero })));
});

router.post("/tablets", async (req, res): Promise<void> => {
  const numero = parseInt(req.body.numero, 10);
  if (isNaN(numero) || numero < 1) {
    res.status(400).json({ error: "Numero de tablet invalido" });
    return;
  }
  try {
    const [row] = await db.insert(tabletsTable).values({ numero }).returning();
    res.status(201).json({ id: row.id, numero: row.numero });
  } catch {
    res.status(400).json({ error: "El numero de tablet ya existe" });
  }
});

router.delete("/tablets/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "ID invalido" });
    return;
  }
  const [deleted] = await db
    .delete(tabletsTable)
    .where(eq(tabletsTable.id, id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Tablet no encontrada" });
    return;
  }
  res.sendStatus(204);
});

export default router;
