import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { resolveProjectAccess } from "../services/projectAccess.js";

const router = Router();
router.use(requireAuth);

const taskStatuses = z.enum(["TODO", "IN_PROGRESS", "DONE"]);
const taskPriorities = z.enum(["LOW", "MEDIUM", "HIGH"]);

const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional().nullable(),
  status: taskStatuses.optional(),
  priority: taskPriorities.optional(),
  dueDate: z.coerce.date().optional().nullable(),
  assigneeId: z.string().cuid().optional().nullable(),
});

router.get("/projects/:projectId/tasks", async (req, res) => {
  const { canRead, project } = await resolveProjectAccess(req.params.projectId, req.userId, req.userRole);
  if (!project || !canRead) return res.status(404).json({ error: "Project not found" });

  const tasks = await prisma.task.findMany({
    where: { projectId: project.id },
    orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }],
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });
  res.json({ tasks });
});

router.post("/projects/:projectId/tasks", async (req, res) => {
  const { canTaskWrite, project } = await resolveProjectAccess(req.params.projectId, req.userId, req.userRole);
  if (!project || !canTaskWrite) return res.status(403).json({ error: "Cannot create tasks in this project" });

  const parsed = createTaskSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  if (parsed.data.assigneeId) {
    const member = await prisma.projectMember.findFirst({
      where: { projectId: project.id, userId: parsed.data.assigneeId },
    });
    const isAssigneeOwner = project.ownerId === parsed.data.assigneeId;
    if (!member && !isAssigneeOwner) {
      return res.status(400).json({ error: "Assignee must be a project member" });
    }
  }

  const task = await prisma.task.create({
    data: {
      title: parsed.data.title.trim(),
      description: parsed.data.description?.trim() || null,
      status: parsed.data.status ?? "TODO",
      priority: parsed.data.priority ?? "MEDIUM",
      dueDate: parsed.data.dueDate ?? null,
      assigneeId: parsed.data.assigneeId ?? null,
      projectId: project.id,
      createdById: req.userId,
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });
  res.status(201).json({ task });
});

const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional().nullable(),
  status: taskStatuses.optional(),
  priority: taskPriorities.optional(),
  dueDate: z.coerce.date().optional().nullable(),
  assigneeId: z.string().cuid().optional().nullable(),
});

router.get("/tasks", async (req, res) => {
  const projectFilter =
    req.userRole === "ADMIN"
      ? {}
      : {
          OR: [
            { ownerId: req.userId },
            { members: { some: { userId: req.userId } } },
          ],
        };

  const tasks = await prisma.task.findMany({
    where: { project: projectFilter },
    orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }],
    include: {
      project: { select: { id: true, name: true, ownerId: true } },
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });

  res.json({ tasks });
});

router.get("/tasks/:taskId", async (req, res) => {
  const task = await prisma.task.findUnique({
    where: { id: req.params.taskId },
    include: {
      project: { select: { id: true, name: true, ownerId: true } },
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });
  if (!task) return res.status(404).json({ error: "Task not found" });

  const { canRead } = await resolveProjectAccess(task.projectId, req.userId, req.userRole);
  if (!canRead) return res.status(403).json({ error: "Access denied" });

  res.json({ task });
});

router.patch("/tasks/:taskId", async (req, res) => {
  const task = await prisma.task.findUnique({ where: { id: req.params.taskId } });
  if (!task) return res.status(404).json({ error: "Task not found" });

  const { canTaskWrite, project } = await resolveProjectAccess(task.projectId, req.userId, req.userRole);
  if (!project || !canTaskWrite) return res.status(403).json({ error: "Cannot update this task" });

  const parsed = updateTaskSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  if (parsed.data.assigneeId !== undefined && parsed.data.assigneeId) {
    const member = await prisma.projectMember.findFirst({
      where: { projectId: project.id, userId: parsed.data.assigneeId },
    });
    const isAssigneeOwner = project.ownerId === parsed.data.assigneeId;
    if (!member && !isAssigneeOwner) {
      return res.status(400).json({ error: "Assignee must be a project member" });
    }
  }

  const data = {};
  if (parsed.data.title !== undefined) data.title = parsed.data.title.trim();
  if (parsed.data.description !== undefined) data.description = parsed.data.description?.trim() || null;
  if (parsed.data.status !== undefined) data.status = parsed.data.status;
  if (parsed.data.priority !== undefined) data.priority = parsed.data.priority;
  if (parsed.data.dueDate !== undefined) data.dueDate = parsed.data.dueDate;
  if (parsed.data.assigneeId !== undefined) data.assigneeId = parsed.data.assigneeId;

  const updated = await prisma.task.update({
    where: { id: task.id },
    data,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });
  res.json({ task: updated });
});

router.delete("/tasks/:taskId", async (req, res) => {
  const task = await prisma.task.findUnique({ where: { id: req.params.taskId } });
  if (!task) return res.status(404).json({ error: "Task not found" });

  const { canManage, canTaskWrite, project } = await resolveProjectAccess(
    task.projectId,
    req.userId,
    req.userRole
  );
  if (!project) return res.status(404).json({ error: "Project not found" });

  const isCreator = task.createdById === req.userId;
  if (!canManage && !(canTaskWrite && isCreator)) {
    return res.status(403).json({ error: "Only project managers or the task creator can delete" });
  }

  await prisma.task.delete({ where: { id: task.id } });
  res.status(204).send();
});

export default router;
