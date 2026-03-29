import { pgTable, text, serial, integer, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export interface PortalEintrag {
  portal: number;
  tuerseite: boolean;
  fensterseite: boolean;
}

export const meldungenTable = pgTable("meldungen", {
  id: serial("id").primaryKey(),
  zugnummer: text("zugnummer").notNull(),
  kategorie: text("kategorie").notNull(),
  portale: json("portale").$type<PortalEintrag[]>().notNull(),
  kommentar: text("kommentar"),
  fotoUrl: text("foto_url"),
  status: text("status").notNull().default("offen"),
  erstelltVonId: integer("erstellt_von_id").notNull().references(() => usersTable.id),
  erstelltAm: timestamp("erstellt_am", { withTimezone: true }).notNull().defaultNow(),
  aktualisiertAm: timestamp("aktualisiert_am", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertMeldungSchema = createInsertSchema(meldungenTable).omit({ id: true, erstelltAm: true, aktualisiertAm: true });
export type InsertMeldung = z.infer<typeof insertMeldungSchema>;
export type Meldung = typeof meldungenTable.$inferSelect;
