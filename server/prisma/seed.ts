import dotenv from 'dotenv';
import { PrismaClient, EquipmentStatus, ActivityAction, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

dotenv.config();

const prisma = new PrismaClient();

const DEMO_USERS = [
  {
    email: 'admin@eyerov.io',
    name: 'Dr. Aarav Menon',
    password: 'AbyssPassword!2026',
    role: UserRole.ADMIN,
  },
  {
    email: 'operator@eyerov.io',
    name: 'Meera Nair',
    password: 'AbyssPassword!2026',
    role: UserRole.OPERATOR,
  },
  {
    email: 'engineer@eyerov.io',
    name: 'Rohan Kulkarni',
    password: 'AbyssPassword!2026',
    role: UserRole.ENGINEER,
  },
];

const DEMO_EQUIPMENT = [
  {
    name: 'EyeROV Tuna MK-IV',
    code: 'ROV-001',
    type: 'Underwater ROV',
    status: EquipmentStatus.OPERATIONAL,
    location: 'Kochi Test Basin — Bay A',
    description:
      'Primary inspection-class remotely operated vehicle rated to 300m depth with 6-DOF vectored propulsion and HD optical payload.',
    lastMaintenanceDate: new Date('2026-12-10T09:00:00Z'),
  },
  {
    name: 'EyeROV Pelican Deep',
    code: 'ROV-002',
    type: 'Underwater ROV',
    status: EquipmentStatus.STANDBY,
    location: 'Kochi Dry Hangar 2',
    description:
      'Heavy-duty offshore survey ROV configured for pipeline corridor inspection and auxiliary manipulator deployment.',
    lastMaintenanceDate: new Date('2026-12-05T14:30:00Z'),
  },
  {
    name: 'EyeROV Scout Micro',
    code: 'ROV-003',
    type: 'Underwater ROV',
    status: EquipmentStatus.UNDER_MAINTENANCE,
    location: 'Robotics Workshop — Bench 3',
    description:
      'Compact portable ROV undergoing O-ring replacement and pressure housing leak verification following hull survey.',
    lastMaintenanceDate: new Date('2026-11-18T11:00:00Z'),
  },
  {
    name: 'T200 Vectored Thruster Pod A',
    code: 'THR-101',
    type: 'Thruster System',
    status: EquipmentStatus.OPERATIONAL,
    location: 'Kochi Test Basin — Bay A',
    description:
      'Brushless ducted thruster assembly mounted on port lateral axis. Hall-effect telemetry verified within nominal range.',
    lastMaintenanceDate: new Date('2026-12-14T08:00:00Z'),
  },
  {
    name: 'T500 Heavy Lift Thruster Pair',
    code: 'THR-102',
    type: 'Thruster System',
    status: EquipmentStatus.UNDER_MAINTENANCE,
    location: 'Propulsion Lab — Tank 1',
    description:
      'Dual vertical heave thrusters pulled for bearing lubrication and ESC firmware recalibration.',
    lastMaintenanceDate: new Date('2026-10-29T16:15:00Z'),
  },
  {
    name: 'BlueView M900 Multibeam Sonar',
    code: 'SON-201',
    type: 'Sonar System',
    status: EquipmentStatus.OPERATIONAL,
    location: 'Kochi Test Basin — Bay A',
    description:
      '900 kHz forward-looking multibeam imaging sonar providing real-time obstacle avoidance in turbid harbor waters.',
    lastMaintenanceDate: new Date('2026-12-12T10:20:00Z'),
  },
  {
    name: 'Side-Scan Survey Sonar SS-450',
    code: 'SON-202',
    type: 'Sonar System',
    status: EquipmentStatus.OFFLINE,
    location: 'Equipment Vault — Shelf C4',
    description:
      'High-resolution dual-frequency side-scan array awaiting replacement of wet-mateable bulkhead connector.',
    lastMaintenanceDate: new Date('2026-09-22T12:00:00Z'),
  },
  {
    name: '4K Low-Light Optical Dome Cam',
    code: 'CAM-301',
    type: 'Camera System',
    status: EquipmentStatus.OPERATIONAL,
    location: 'Kochi Test Basin — Bay A',
    description:
      'Sapphire-dome ultra-low-light camera with optical image stabilization and synchronized dual-beam LED floodlights.',
    lastMaintenanceDate: new Date('2026-12-16T07:45:00Z'),
  },
  {
    name: 'Macro Inspection Camera Pod',
    code: 'CAM-302',
    type: 'Camera System',
    status: EquipmentStatus.STANDBY,
    location: 'Optics Clean Room',
    description:
      'Close-range weld and corrosion inspection camera calibrated for turbid subsea dam structures.',
    lastMaintenanceDate: new Date('2026-12-01T15:00:00Z'),
  },
  {
    name: 'Fiber-Optic Tether Winch TMS-300',
    code: 'TMS-401',
    type: 'Tether Management System',
    status: EquipmentStatus.OPERATIONAL,
    location: 'Survey Vessel — Deck Aft',
    description:
      'Automated 300m neutrally buoyant fiber-optic tether management drum with slip-ring telemetry monitoring.',
    lastMaintenanceDate: new Date('2026-12-08T13:10:00Z'),
  },
  {
    name: 'Backup Copper Tether Spool 150m',
    code: 'TMS-402',
    type: 'Tether Management System',
    status: EquipmentStatus.STANDBY,
    location: 'Kochi Dry Hangar 2',
    description:
      'Spared twisted-pair tether drum certified for shallow-water reservoir inspections up to 150m.',
    lastMaintenanceDate: new Date('2026-11-28T09:30:00Z'),
  },
  {
    name: 'DVL-500 Doppler Velocity Log',
    code: 'NAV-501',
    type: 'Navigation Sensor',
    status: EquipmentStatus.OPERATIONAL,
    location: 'Kochi Test Basin — Bay A',
    description:
      'Four-beam bottom-lock Doppler velocity log fused with IMU for autonomous station-keeping accuracy.',
    lastMaintenanceDate: new Date('2026-12-15T11:45:00Z'),
  },
  {
    name: 'USBL Acoustic Positioning Beacon',
    code: 'NAV-502',
    type: 'Navigation Sensor',
    status: EquipmentStatus.OFFLINE,
    location: 'Calibration Bay — Rack B',
    description:
      'Ultra-short baseline transponder offline due to battery pack cell imbalance; awaiting replacement module.',
    lastMaintenanceDate: new Date('2026-10-04T10:00:00Z'),
  },
  {
    name: 'Subsea Acoustic Modem AM-250',
    code: 'COM-601',
    type: 'Communication Module',
    status: EquipmentStatus.OPERATIONAL,
    location: 'Survey Vessel — Bridge Rack',
    description:
      'Bidirectional acoustic telemetry transceiver supporting emergency surface command fallback up to 2 km.',
    lastMaintenanceDate: new Date('2026-12-11T16:00:00Z'),
  },
  {
    name: 'Surface RF Telemetry Bridge',
    code: 'COM-602',
    type: 'Communication Module',
    status: EquipmentStatus.STANDBY,
    location: 'Mobile Command Case #1',
    description:
      '5 GHz high-gain shore-to-vessel telemetry link for real-time topside mission dashboard relay.',
    lastMaintenanceDate: new Date('2026-12-03T12:15:00Z'),
  },
];

async function seed() {
  console.log('Seeding ABYSS Command database...');

  const users = [];
  for (const userData of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(userData.password, 10);
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        name: userData.name,
        role: userData.role,
      },
      create: {
        email: userData.email,
        name: userData.name,
        passwordHash,
        role: userData.role,
      },
    });
    users.push(user);
  }

  const admin = users[0];
  const operator = users[1];
  const engineer = users[2];

  for (let i = 0; i < DEMO_EQUIPMENT.length; i++) {
    const item = DEMO_EQUIPMENT[i];
    const owner = i % 3 === 0 ? admin : i % 3 === 1 ? operator : engineer;

    const existing = await prisma.equipment.findUnique({ where: { code: item.code } });
    if (existing) {
      continue;
    }

    const created = await prisma.equipment.create({
      data: {
        ...item,
        createdById: owner.id,
        updatedById: owner.id,
      },
    });

    const timestamp = new Date(Date.now() - (DEMO_EQUIPMENT.length - i) * 3600 * 1000 * 4);

    await prisma.equipmentStatusHistory.create({
      data: {
        equipmentId: created.id,
        previousStatus: null,
        newStatus: created.status,
        note: 'Initial fleet commissioning record',
        changedByName: owner.name,
        changedById: owner.id,
        createdAt: timestamp,
      },
    });

    await prisma.activityLog.create({
      data: {
        action: ActivityAction.CREATED,
        equipmentId: created.id,
        equipmentCode: created.code,
        equipmentName: created.name,
        summary: `Registered ${created.code} (${created.name}) as ${created.status.replace(/_/g, ' ')}`,
        details: {
          type: created.type,
          location: created.location,
          status: created.status,
        },
        userId: owner.id,
        userName: owner.name,
        createdAt: timestamp,
      },
    });
  }

  console.log(`Seed complete. Users: ${DEMO_USERS.length}, Equipment catalog ensured: ${DEMO_EQUIPMENT.length}`);
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
