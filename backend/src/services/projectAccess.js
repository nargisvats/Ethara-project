import { prisma } from "../lib/prisma.js";

/**
 * @returns {{ project: import("@prisma/client").Project & { members: { userId: string }[] } | null, canRead: boolean, canManage: boolean, canTaskWrite: boolean }}
 */
export async function resolveProjectAccess(projectId, userId, userRole) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: { select: { userId: true } },
    },
  });
  if (!project) {
    return { project: null, canRead: false, canManage: false, canTaskWrite: false };
  }

  const isGlobalAdmin = userRole === "ADMIN";
  const isOwner = project.ownerId === userId;
  const isMember = project.members.some((m) => m.userId === userId);

  const canRead = isGlobalAdmin || isOwner || isMember;
  const canManage = isGlobalAdmin || isOwner;
  const canTaskWrite = isGlobalAdmin || isOwner || isMember;

  return { project, canRead, canManage, canTaskWrite };
}
