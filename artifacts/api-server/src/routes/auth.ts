import { Router, type IRouter } from "express";
import bcrypt from "bcrypt";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { RegisterBody, LoginBody, LoginResponse, LogoutResponse, GetMeResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, passwort, name } = parsed.data;

  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing.length > 0) {
    res.status(409).json({ error: "E-Mail bereits vergeben" });
    return;
  }

  const passwortHash = await bcrypt.hash(passwort, 10);
  const [user] = await db.insert(usersTable).values({ email, name, passwortHash }).returning();

  req.session.userId = user.id;

  const responseData = LoginResponse.parse({
    id: user.id,
    email: user.email,
    name: user.name,
    isAdmin: user.isAdmin,
  });
  res.status(201).json(responseData);
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, passwort } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (!user) {
    res.status(401).json({ error: "Ungültige Anmeldedaten" });
    return;
  }

  const valid = await bcrypt.compare(passwort, user.passwortHash);
  if (!valid) {
    res.status(401).json({ error: "Ungültige Anmeldedaten" });
    return;
  }

  req.session.userId = user.id;

  const responseData = LoginResponse.parse({
    id: user.id,
    email: user.email,
    name: user.name,
    isAdmin: user.isAdmin,
  });
  res.json(responseData);
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  req.session.destroy(() => {
    res.json(LogoutResponse.parse({ message: "Erfolgreich abgemeldet" }));
  });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Nicht angemeldet" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId));
  if (!user) {
    res.status(401).json({ error: "Benutzer nicht gefunden" });
    return;
  }

  res.json(GetMeResponse.parse({
    id: user.id,
    email: user.email,
    name: user.name,
    isAdmin: user.isAdmin,
  }));
});

export default router;
