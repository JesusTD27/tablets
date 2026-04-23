import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const tabletsTable = pgTable("tablets", {
  id: serial("id").primaryKey(),
  numero: integer("numero").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Tablet = typeof tabletsTable.$inferSelect;
export type InsertTablet = typeof tabletsTable.$inferInsert;
