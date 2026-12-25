import { Router } from "express";
import { asc, desc, eq, and, sql, getTableColumns } from "drizzle-orm";
import { db } from "../db/db.ts";
import { accounts, discussions as d, discussionReplies as r } from "../models/schema.ts";
import VerifySession from "../controllers/auth/verifySession/verifySession.ts";

const router = Router();
const TOPICS = ["general", "help", "code", "showcase"];
const author = { username: accounts.username, displayName: accounts.displayName, avatarUrl: accounts.avatarUrl };
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const replyCount = sql<number>`(select count(*)::int from discussion_replies x where x.discussion_id = "discussions"."id")`;
const select = () => db.select({ ...getTableColumns(d), ...author, replyCount }).from(d).innerJoin(accounts, eq(accounts.id, d.authorId));

router.param("id", (_req, res, next, id) => {
    if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(id))) return next();
    res.status(404).json({ message: "Discussion not found." });
});

router.get("/", async (req, res) => {
    const topic = String(req.query.topic ?? "");
    const page = Math.max(0, Math.floor(Number(req.query.page) || 0));
    const items = await select()
        .where(TOPICS.includes(topic) ? eq(d.topic, topic) : undefined)
        .orderBy(desc(d.activeAt)).limit(20).offset(page * 20);
    res.json({ items });
});

router.get("/:id", async (req, res) => {
    const id = String(req.params.id);
    const [item] = await select().where(eq(d.id, id));
    if (!item) return res.status(404).json({ message: "Discussion not found." });
    const replies = await db.select({ id: r.id, body: r.body, createdAt: r.createdAt, authorId: r.authorId, ...author })
        .from(r).innerJoin(accounts, eq(accounts.id, r.authorId))
        .where(eq(r.discussionId, id)).orderBy(asc(r.createdAt)).limit(500);
    res.json({ item, replies });
});

router.post("/", VerifySession, async (req, res) => {
    const title = clean(req.body?.title, 150), body = clean(req.body?.body, 5000);
    const topic = TOPICS.includes(req.body?.topic) ? req.body.topic : "general";
    if (!title || !body) return res.status(400).json({ message: "Title and details are required." });
    const [item] = await db.insert(d).values({ title, body, topic, authorId: (req as any).account.id }).returning();
    res.status(201).json({ item });
});

router.post("/:id/replies", VerifySession, async (req, res) => {
    const id = String(req.params.id), body = clean(req.body?.body, 3000);
    if (!body) return res.status(400).json({ message: "Write a reply first." });
    const [found] = await db.update(d).set({ activeAt: new Date() }).where(eq(d.id, id)).returning({ id: d.id });
    if (!found) return res.status(404).json({ message: "Discussion not found." });
    await db.insert(r).values({ discussionId: id, body, authorId: (req as any).account.id });
    res.status(201).json({ ok: true });
});

router.delete("/:id", VerifySession, async (req, res) => {
    const gone = await db.delete(d).where(and(eq(d.id, String(req.params.id)), eq(d.authorId, (req as any).account.id))).returning({ id: d.id });
    if (!gone.length) return res.status(403).json({ message: "You can delete only your own discussion." });
    res.json({ ok: true });
});

export default router;
