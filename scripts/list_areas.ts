import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const areas = await prisma.cleaningArea.findMany({
    select: {
      id: true,
      name: true,
      department: true,
    }
  });

  console.log('--- Cleaning Areas in Database ---');
  console.log(JSON.stringify(areas, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
