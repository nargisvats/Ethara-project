import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/dashboard", async (req, res) => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const projectFilter =
    req.userRole === "ADMIN"
      ? {}
      : {
          OR: [{ ownerId: req.userId }, { members: { some: { userId: req.userId } } }],
        };

  const tasks = await prisma.task.findMany({
    where: { project: projectFilter },
    include: {
      project: { select: { id: true, name: true } },
      assignee: { select: { id: true, name: true } },
    },
    orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }],
    take: 200,
  });

  const byStatus = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };
  const byPriority = { LOW: 0, MEDIUM: 0, HIGH: 0 };
  let overdue = 0;
  let myOpenAssigned = 0;
  const overdueList = [];

  for (const t of tasks) {
    byStatus[t.status] = (byStatus[t.status] || 0) + 1;
    byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
    if (t.assigneeId === req.userId && t.status !== "DONE") {
      myOpenAssigned += 1;
    }
    if (t.status !== "DONE" && t.dueDate && t.dueDate < startOfToday) {
      overdue += 1;
      if (overdueList.length < 12) overdueList.push(t);
    }
  }

  const projectCount = await prisma.project.count({ where: projectFilter });

  res.json({
    summary: {
      totalTasks: tasks.length,
      byStatus,
      byPriority,
      overdueCount: overdue,
      myOpenAssigned,
      projectCount,
    },
    overdueTasks: overdueList,
    recentTasks: tasks.slice(0, 15),
  });
});

export default router;
