import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { db, meldungenTable, usersTable } from "@workspace/db";
import { eq, and, gte, lte, like } from "drizzle-orm";
import {
  ListMeldungenQueryParams,
  ListMeldungenResponse,
  CreateMeldungBody,
  UpdateMeldungParams,
  UpdateMeldungBody,
  UpdateMeldungResponse,
  DeleteMeldungParams,
  UploadFotoResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/authMiddleware";

const router: IRouter = Router();

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Nur Bilddateien erlaubt"));
    }
  },
});

router.use("/uploads", (req, res, next) => {
  const filePath = path.join(uploadDir, path.basename(req.path));
  res.sendFile(filePath, (err) => {
    if (err) next();
  });
});

router.post("/meldungen/upload-foto", requireAuth, upload.single("foto"), async (req, res): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: "Keine Datei hochgeladen" });
    return;
  }
  const url = `/api/uploads/${req.file.filename}`;
  res.json(UploadFotoResponse.parse({ url }));
});

router.get("/meldungen", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListMeldungenQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { zugnummer, kategorie, status, von, bis } = parsed.data;

  const conditions = [];
  if (zugnummer) {
    conditions.push(like(meldungenTable.zugnummer, `%${zugnummer}%`));
  }
  if (kategorie) {
    conditions.push(eq(meldungenTable.kategorie, kategorie));
  }
  if (status) {
    conditions.push(eq(meldungenTable.status, status));
  }
  if (von) {
    conditions.push(gte(meldungenTable.erstelltAm, new Date(von)));
  }
  if (bis) {
    const bisDate = new Date(bis);
    bisDate.setHours(23, 59, 59, 999);
    conditions.push(lte(meldungenTable.erstelltAm, bisDate));
  }

  const rows = await db
    .select({
      id: meldungenTable.id,
      zugnummer: meldungenTable.zugnummer,
      kategorie: meldungenTable.kategorie,
      portale: meldungenTable.portale,
      kommentar: meldungenTable.kommentar,
      fotoUrl: meldungenTable.fotoUrl,
      status: meldungenTable.status,
      erstelltVonId: meldungenTable.erstelltVonId,
      erstelltAm: meldungenTable.erstelltAm,
      aktualisiertAm: meldungenTable.aktualisiertAm,
      erstelltVonName: usersTable.name,
    })
    .from(meldungenTable)
    .leftJoin(usersTable, eq(meldungenTable.erstelltVonId, usersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(meldungenTable.erstelltAm);

  const responseRows = rows.map(row => ({
    ...row,
    erstelltVonName: row.erstelltVonName ?? "Unbekannt",
  }));

  res.json(ListMeldungenResponse.parse(responseRows.reverse()));
});

router.post("/meldungen", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateMeldungBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = req.session.userId!;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "Benutzer nicht gefunden" });
    return;
  }

  const [meldung] = await db.insert(meldungenTable).values({
    zugnummer: parsed.data.zugnummer,
    kategorie: parsed.data.kategorie,
    portale: parsed.data.portale,
    kommentar: parsed.data.kommentar ?? null,
    fotoUrl: parsed.data.fotoUrl ?? null,
    status: "offen",
    erstelltVonId: userId,
  }).returning();

  const responseData = {
    ...meldung,
    erstelltVonName: user.name,
  };

  res.status(201).json(UpdateMeldungResponse.parse(responseData));
});

router.patch("/meldungen/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateMeldungParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateMeldungBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = req.session.userId!;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "Benutzer nicht gefunden" });
    return;
  }

  if (!user.isAdmin) {
    res.status(403).json({ error: "Keine Berechtigung" });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status !== undefined && parsed.data.status !== null) {
    updateData.status = parsed.data.status;
  }
  if (parsed.data.kommentar !== undefined) {
    updateData.kommentar = parsed.data.kommentar;
  }

  const [updated] = await db.update(meldungenTable)
    .set(updateData)
    .where(eq(meldungenTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Meldung nicht gefunden" });
    return;
  }

  const responseData = {
    ...updated,
    erstelltVonName: user.name,
  };

  res.json(UpdateMeldungResponse.parse(responseData));
});

router.delete("/meldungen/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteMeldungParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = req.session.userId!;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "Benutzer nicht gefunden" });
    return;
  }

  if (!user.isAdmin) {
    res.status(403).json({ error: "Keine Berechtigung" });
    return;
  }

  const [deleted] = await db.delete(meldungenTable)
    .where(eq(meldungenTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Meldung nicht gefunden" });
    return;
  }

  res.sendStatus(204);
});

export default router;
