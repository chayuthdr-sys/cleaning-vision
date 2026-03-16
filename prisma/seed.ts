import { PrismaClient, Role, ShiftType } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Start seeding ...')

  const departments = ['Production', 'Warehouse', 'Office']

  // 0.1 Create Departments
  for (const dept of departments) {
    await prisma.department.upsert({
      where: { name: dept },
      update: {},
      create: { name: dept, description: `${dept} Department` }
    })
  }

  // 0.2 Create Shifts (Deprecated - Skipped)
  // const shifts = [ ... ]

  // 1. Create Users
  // Using any[] to bypass strict Union type inference issues in seed
  const users: any[] = [
    // QA
    { email: 'qa@factory.com', role: Role.QA, department: 'ALL', name: 'QA User' },
    // Managers
    { email: 'manager.prod@factory.com', role: Role.MANAGER, department: 'Production', name: 'Prod Manager' },
    { email: 'manager.wh@factory.com', role: Role.MANAGER, department: 'Warehouse', name: 'WH Manager' },
    // Leaders
    { email: 'leader.prod@factory.com', role: Role.LEADER, department: 'Production', name: 'Prod Leader' },
    { email: 'leader.wh@factory.com', role: Role.LEADER, department: 'Warehouse', name: 'WH Leader' },
    // Staff -> Converted to LEADER
    { email: 'staff.prod1@factory.com', role: Role.LEADER, department: 'Production', name: 'Prod Staff 1 (Leader)' },
    { email: 'staff.wh1@factory.com', role: Role.LEADER, department: 'Warehouse', name: 'WH Staff 1 (Leader)' },
    { email: 'staff.night@factory.com', role: Role.LEADER, department: 'Production', name: 'Night Staff (Leader)' },

    // DCC User
    { email: 'dcc@factory.com', role: Role.DCC, department: 'Production', name: 'DCC Admin' },
  ]

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        department: u.department, // Enforce department update
      },
      create: {
        email: u.email,
        role: u.role,
        department: u.department,
        name: u.name,
        password: 'password', // Explicitly setting password
      },
    })
  }

  // 2. Create Cleaning Areas
  const areas = [
    { name: 'Production Line 1', department: 'Production' },
    { name: 'Production Line 2', department: 'Production' },
    { name: 'Packaging Zone', department: 'Production' },
    { name: 'Warehouse Zone A', department: 'Warehouse' },
    { name: 'Warehouse Zone B', department: 'Warehouse' },
    { name: 'Office Reception', department: 'Office' },
    { name: 'Meeting Rooms', department: 'Office' },
  ]

  for (const a of areas) {
    const existing = await prisma.cleaningArea.findFirst({
      where: { name: a.name, department: a.department }
    })
    if (!existing) {
      await prisma.cleaningArea.create({ data: a })
    }
  }

  // Find Areas
  const prodLine1 = await prisma.cleaningArea.findFirst({ where: { name: 'Production Line 1' } });
  const prodLine2 = await prisma.cleaningArea.findFirst({ where: { name: 'Production Line 2' } });
  const packZone = await prisma.cleaningArea.findFirst({ where: { name: 'Packaging Zone' } });
  const whZoneA = await prisma.cleaningArea.findFirst({ where: { name: 'Warehouse Zone A' } });
  const whZoneB = await prisma.cleaningArea.findFirst({ where: { name: 'Warehouse Zone B' } });
  const officeRec = await prisma.cleaningArea.findFirst({ where: { name: 'Office Reception' } });

  // 3. Create Standards (Expanded List)
  const standards = [
    // Production Line 1
    { taskId: 'T001', locationName: 'Main Line A - Conveyor', description: 'Clean conveyor belt', department: 'Production', cleaningAreaId: prodLine1?.id, standardImageUrl: 'https://placehold.co/600x400/png' },
    { taskId: 'T002', locationName: 'Main Line A - Floor', description: 'Sweep floor under conveyor', department: 'Production', cleaningAreaId: prodLine1?.id, standardImageUrl: 'https://placehold.co/600x400/png' },
    { taskId: 'T003', locationName: 'Main Line A - Sensors', description: 'Wipe verify sensors', department: 'Production', cleaningAreaId: prodLine1?.id, standardImageUrl: 'https://placehold.co/600x400/png' },

    // Production Line 2
    { taskId: 'T004', locationName: 'Main Line B - Mixer', description: 'Clean mixer blades', department: 'Production', cleaningAreaId: prodLine2?.id, standardImageUrl: 'https://placehold.co/600x400/png' },
    { taskId: 'T005', locationName: 'Main Line B - Control Panel', description: 'Dust removal', department: 'Production', cleaningAreaId: prodLine2?.id, standardImageUrl: 'https://placehold.co/600x400/png' },

    // Packaging
    { taskId: 'T006', locationName: 'Packer 1', description: 'Clear debris', department: 'Production', cleaningAreaId: packZone?.id, standardImageUrl: 'https://placehold.co/600x400/png' },
    { taskId: 'T007', locationName: 'Labeler', description: 'Check alignment marks', department: 'Production', cleaningAreaId: packZone?.id, standardImageUrl: 'https://placehold.co/600x400/png' },

    // Warehouse
    { taskId: 'W001', locationName: 'Rack A1-A5', description: 'Dust removal', department: 'Warehouse', cleaningAreaId: whZoneA?.id, standardImageUrl: 'https://placehold.co/600x400/png' },
    { taskId: 'W002', locationName: 'Forklift Charging Stn', description: 'Check spillages', department: 'Warehouse', cleaningAreaId: whZoneA?.id, standardImageUrl: 'https://placehold.co/600x400/png' },
    { taskId: 'W003', locationName: 'Rack B1-B5', description: 'Dust removal', department: 'Warehouse', cleaningAreaId: whZoneB?.id, standardImageUrl: 'https://placehold.co/600x400/png' },
    { taskId: 'W004', locationName: 'Walking Path', description: 'Sweep walking path', department: 'Warehouse', cleaningAreaId: whZoneB?.id, standardImageUrl: 'https://placehold.co/600x400/png' },

    // Office
    { taskId: 'O001', locationName: 'Front Desk', description: 'Sanitize surface', department: 'Office', cleaningAreaId: officeRec?.id, standardImageUrl: 'https://placehold.co/600x400/png' },
    { taskId: 'O002', locationName: 'Waiting Area', description: 'Arrange magazines', department: 'Office', cleaningAreaId: officeRec?.id, standardImageUrl: 'https://placehold.co/600x400/png' },
  ]

  for (const s of standards) {
    await prisma.standard.upsert({
      where: { taskId_department: { taskId: s.taskId, department: s.department } },
      update: { cleaningAreaId: s.cleaningAreaId || null, standardImageUrl: s.standardImageUrl },
      create: { ...s, cleaningAreaId: s.cleaningAreaId || null },
    })
  }

  // 3. Create Logs (Mocking history)
  // Find IDs
  const leaderProd = await prisma.user.findUnique({ where: { email: 'leader.prod@factory.com' } })
  const staffProd = await prisma.user.findUnique({ where: { email: 'staff.prod1@factory.com' } })

  if (leaderProd && staffProd) {
    // Normal Flow
    await prisma.staffLog.create({
      data: {
        taskId: 'T001',
        staffId: staffProd.id,
        department: 'Production',
        timestamp: new Date()
      }
    })

    await prisma.leaderLog.create({
      data: {
        taskId: 'T001',
        leaderId: leaderProd.id,
        department: 'Production',
        timestamp: new Date(),
        photoUrl: 'https://via.placeholder.com/150',
        status: 'Completed'
      }
    })

    // Missing Staff Log (Leader submitted alone)
    await prisma.leaderLog.create({
      data: {
        taskId: 'T002',
        leaderId: leaderProd.id,
        department: 'Production',
        timestamp: new Date(),
        photoUrl: 'https://via.placeholder.com/150',
        status: 'Completed'
      }
    })
  }

  console.log('Seeding finished.')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
