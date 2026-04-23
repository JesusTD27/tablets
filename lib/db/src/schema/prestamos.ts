import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { usuariosTable } from "./usuarios";
import { tabletsTable } from "./tablets";

export const prestamosTable = pgTable("prestamos", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id")
    .notNull()
    .references(() => usuariosTable.id, { onDelete: "restrict" }),
  tabletId: integer("tablet_id")
    .notNull()
    .references(() => tabletsTable.id, { onDelete: "restrict" }),
  firma: text("firma").notNull(),
  estado: text("estado").notNull().default("pendiente"),
  fecha: timestamp("fecha", { withTimezone: true }).notNull().defaultNow(),
});

export type Prestamo = typeof prestamosTable.$inferSelect;
export type InsertPrestamo = typeof prestamosTable.$inferInsert;
