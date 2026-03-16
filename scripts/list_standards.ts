import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const areas = await prisma.cleaningArea.findMany({
    include: {
      standards: true
    }
  });

  for (const area of areas) {
    console.log(`Area: ${area.name} (${area.id}) - Standards: ${area.standards.length}`);
    for (const std of area.standards) {
      console.log(`  - Standard: ${std.locationName} (${std.id})`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
