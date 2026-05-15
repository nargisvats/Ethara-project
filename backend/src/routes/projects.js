import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { resolveProjectAccess } from "../services/projectAccess.js";

const router = Router();

router.use(requireAuth);

router.get("/", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const nameSearch = q ? { name: { contains: q, mode: "insensitive" } } : null;

  const memberScope = {
    OR: [{ ownerId: req.userId }, { members: { some: { userId: req.userId } } }],
  };

  const where =
    req.userRole === "ADMIN"
      ? nameSearch
        ? nameSearch
        : {}
      : nameSearch
        ? { AND: [memberScope, nameSearch] }
        : memberScope;

  const projects = await prisma.project.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      _count: { select: { tasks: true, members: true } },
    },
  });
  res.json({ projects });
});

const createSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional().nullable(),
});

router.post("/", async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const project = await prisma.project.create({
    data: {
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim() || null,
      ownerId: req.userId,
      members: { create: { userId: req.userId } },
    },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      _count: { select: { tasks: true, members: true } },
    },
  });
  res.status(201).json({ project });
});

router.get("/:projectId", async (req, res) => {
  const { canRead, project } = await resolveProjectAccess(req.params.projectId, req.userId, req.userRole);
  if (!canRead || !project) return res.status(404).json({ error: "Project not found" });

  const full = await prisma.project.findUnique({
    where: { id: project.id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      members: {
        include: { user: { select: { id: true, name: true, email: true, role: true } } },
      },
      tasks: {
        orderBy: { dueDate: "asc" },
        include: {
          assignee: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true } },
        },
      },
    },
  });
  res.json({ project: full });
});

const updateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(2000).optional().nullable(),
});

router.patch("/:projectId", async (req, res) => {
  const { canManage, project } = await resolveProjectAccess(req.params.projectId, req.userId, req.userRole);
  if (!project || !canManage) return res.status(403).json({ error: "Not allowed to update this project" });

  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const data = {};
  if (parsed.data.name !== undefined) data.name = parsed.data.name.trim();
  if (parsed.data.description !== undefined) data.description = parsed.data.description?.trim() || null;

  const updated = await prisma.project.update({
    where: { id: project.id },
    data,
    include: {
      owner: { select: { id: true, name: true, email: true } },
      _count: { select: { tasks: true, members: true } },
    },
  });
  res.json({ project: updated });
});

router.delete("/:projectId", async (req, res) => {
  const { canManage, project } = await resolveProjectAccess(req.params.projectId, req.userId, req.userRole);
  if (!project || !canManage) return res.status(403).json({ error: "Not allowed to delete this project" });

  await prisma.project.delete({ where: { id: project.id } });
  res.status(204).send();
});

const addMemberSchema = z.object({ email: z.string().email() });

router.post("/:projectId/members", async (req, res) => {
  const { canManage, project } = await resolveProjectAccess(req.params.projectId, req.userId, req.userRole);
  if (!project || !canManage) return res.status(403).json({ error: "Not allowed to manage members" });

  const parsed = addMemberSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user) return res.status(404).json({ error: "No user with that email" });
  if (user.id === project.ownerId) {
    return res.status(409).json({ error: "Owner is already part of the project" });
  }

  try {
    const member = await prisma.projectMember.create({
      data: { projectId: project.id, userId: user.id },
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
    });
    res.status(201).json({ member });
  } catch (e) {
    if (e.code === "P2002") return res.status(409).json({ error: "User is already a member" });
    throw e;
  }
});

router.delete("/:projectId/members/:userId", async (req, res) => {
  const { canManage, project } = await resolveProjectAccess(req.params.projectId, req.userId, req.userRole);
  if (!project || !canManage) return res.status(403).json({ error: "Not allowed to manage members" });

  const targetId = req.params.userId;
  if (targetId === project.ownerId) {
    return res.status(400).json({ error: "Cannot remove the project owner" });
  }

  await prisma.projectMember.deleteMany({
    where: { projectId: project.id, userId: targetId },
  });
  res.status(204).send();
});

export default router;
