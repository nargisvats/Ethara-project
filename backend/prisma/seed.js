import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash("Admin123!", 12);
  await prisma.user.upsert({
    where: { email: "admin@demo.local" },
    update: {},
    create: {
      email: "admin@demo.local",
      name: "Demo Admin",
      passwordHash: password,
      role: "ADMIN",
    },
  });
  const memberPass = await bcrypt.hash("Member123!", 12);
  await prisma.user.upsert({
    where: { email: "member@demo.local" },
    update: {},
    create: {
      email: "member@demo.local",
      name: "Demo Member",
      passwordHash: memberPass,
      role: "MEMBER",
    },
  });
  console.log("Seed OK: admin@demo.local / Admin123! , member@demo.local / Member123!");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
