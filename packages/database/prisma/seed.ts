import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const ADMIN_EMAIL = 'admin@hospital.com';
const ADMIN_PASSWORD = 'Admin123!';

const ROLES = [
  { code: 'ADMIN', name: 'Administrator', description: 'Full system access' },
  { code: 'DOCTOR', name: 'Doctor', description: 'Clinical records' },
  { code: 'RECEPTIONIST', name: 'Receptionist', description: 'Patients and billing' },
  { code: 'ACCOUNTANT', name: 'Accountant', description: 'Finance and reports' },
];

const PERMISSIONS = [
  { code: 'staff.view', module: 'staff', action: 'view' },
  { code: 'staff.create', module: 'staff', action: 'create' },
  { code: 'staff.update', module: 'staff', action: 'update' },
  { code: 'staff.delete', module: 'staff', action: 'delete' },
  { code: 'role.view', module: 'role', action: 'view' },
  { code: 'role.update', module: 'role', action: 'update' },
  { code: 'settings.view', module: 'settings', action: 'view' },
  { code: 'settings.update', module: 'settings', action: 'update' },
  { code: 'department.view', module: 'department', action: 'view' },
  { code: 'department.create', module: 'department', action: 'create' },
  { code: 'department.update', module: 'department', action: 'update' },
  { code: 'department.delete', module: 'department', action: 'delete' },
  { code: 'patient.view', module: 'patient', action: 'view' },
  { code: 'patient.create', module: 'patient', action: 'create' },
  { code: 'patient.update', module: 'patient', action: 'update' },
  { code: 'patient.delete', module: 'patient', action: 'delete' },
  { code: 'patient.print', module: 'patient', action: 'print' },
  { code: 'doctor.view', module: 'doctor', action: 'view' },
  { code: 'doctor.create', module: 'doctor', action: 'create' },
  { code: 'doctor.update', module: 'doctor', action: 'update' },
  { code: 'doctor.delete', module: 'doctor', action: 'delete' },
  { code: 'encounter.view', module: 'encounter', action: 'view' },
  { code: 'encounter.create', module: 'encounter', action: 'create' },
  { code: 'encounter.update', module: 'encounter', action: 'update' },
  { code: 'category.view', module: 'category', action: 'view' },
  { code: 'category.create', module: 'category', action: 'create' },
  { code: 'category.update', module: 'category', action: 'update' },
  { code: 'category.delete', module: 'category', action: 'delete' },
  { code: 'invoice.view', module: 'invoice', action: 'view' },
  { code: 'invoice.create', module: 'invoice', action: 'create' },
  { code: 'invoice.update', module: 'invoice', action: 'update' },
  { code: 'invoice.void', module: 'invoice', action: 'void' },
  { code: 'invoice.print', module: 'invoice', action: 'print' },
  { code: 'payment.view', module: 'payment', action: 'view' },
  { code: 'payment.create', module: 'payment', action: 'create' },
  { code: 'payment.print', module: 'payment', action: 'print' },
  { code: 'refund.create', module: 'refund', action: 'create' },
  { code: 'refund.approve', module: 'refund', action: 'approve' },
  { code: 'expense.view', module: 'expense', action: 'view' },
  { code: 'expense.create', module: 'expense', action: 'create' },
  { code: 'expense.update', module: 'expense', action: 'update' },
  { code: 'expense.delete', module: 'expense', action: 'delete' },
  { code: 'expense.print', module: 'expense', action: 'print' },
  { code: 'income.view', module: 'income', action: 'view' },
  { code: 'income.create', module: 'income', action: 'create' },
  { code: 'accounting.view', module: 'accounting', action: 'view' },
  { code: 'accounting.update', module: 'accounting', action: 'update' },
  { code: 'profit.view', module: 'profit', action: 'view' },
  { code: 'profit.withdraw', module: 'profit', action: 'withdraw' },
  { code: 'profit.disburse', module: 'profit', action: 'disburse' },
  { code: 'audit.view', module: 'audit', action: 'view' },
];

async function main() {
  console.log('Seeding database...');

  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: {},
      create: perm,
    });
  }

  const roleRecords: Record<string, string> = {};
  for (const role of ROLES) {
    const record = await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name, description: role.description },
      create: role,
    });
    roleRecords[role.code] = record.id;
  }

  const allPermissions = await prisma.permission.findMany();
  for (const permission of allPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: roleRecords.ADMIN,
          permissionId: permission.id,
        },
      },
      update: {},
      create: {
        roleId: roleRecords.ADMIN,
        permissionId: permission.id,
      },
    });
  }

  const receptionistPerms = [
    'patient.view',
    'patient.create',
    'patient.update',
    'doctor.view',
    'encounter.view',
    'encounter.create',
    'category.view',
    'invoice.view',
    'invoice.create',
    'invoice.print',
    'payment.view',
    'payment.create',
    'payment.print',
  ];
  for (const code of receptionistPerms) {
    const perm = await prisma.permission.findUnique({ where: { code } });
    if (perm) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleRecords.RECEPTIONIST,
            permissionId: perm.id,
          },
        },
        update: {},
        create: { roleId: roleRecords.RECEPTIONIST, permissionId: perm.id },
      });
    }
  }

  const accountantPerms = [
    'profit.view',
    'profit.withdraw',
    'profit.disburse',
    'audit.view',
    'category.view',
    'category.create',
    'category.update',
    'invoice.view',
    'invoice.print',
    'payment.view',
    'payment.create',
    'refund.create',
    'refund.approve',
    'expense.view',
    'expense.create',
    'expense.update',
    'expense.print',
    'income.view',
    'income.create',
    'accounting.view',
    'accounting.update',
  ];
  for (const code of accountantPerms) {
    const perm = await prisma.permission.findUnique({ where: { code } });
    if (perm) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleRecords.ACCOUNTANT,
            permissionId: perm.id,
          },
        },
        update: {},
        create: { roleId: roleRecords.ACCOUNTANT, permissionId: perm.id },
      });
    }
  }

  await prisma.hospitalSettings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      name: 'DELTA Hospital',
      currency: 'BDT',
    },
  });

  const adminDept = await prisma.department.upsert({
    where: { code: 'ADMIN' },
    update: { name: 'Administration', isActive: true },
    create: {
      name: 'Administration',
      code: 'ADMIN',
      description: 'Hospital administration',
      isActive: true,
    },
  });

  await prisma.department.upsert({
    where: { code: 'RECEPTION' },
    update: { name: 'Reception', isActive: true },
    create: {
      name: 'Reception',
      code: 'RECEPTION',
      description: 'Front desk and patient registration',
      isActive: true,
    },
  });

  const defaultDepartments = [
    { code: 'OPD', name: 'Outpatient (OPD)', description: 'Outpatient consultations' },
    { code: 'LAB', name: 'Laboratory', description: 'Lab tests and diagnostics' },
    { code: 'PHARMACY', name: 'Pharmacy', description: 'Medicine dispensing and inventory' },
    { code: 'RADIOLOGY', name: 'Radiology', description: 'Imaging and radiology services' },
  ];

  for (const d of defaultDepartments) {
    await prisma.department.upsert({
      where: { code: d.code },
      update: { name: d.name, description: d.description, isActive: true },
      create: { ...d, isActive: true },
    });
  }

  const doctorPerms = [
    'patient.view',
    'patient.create',
    'patient.update',
    'doctor.view',
    'encounter.view',
    'encounter.create',
    'encounter.update',
  ];
  for (const code of doctorPerms) {
    const perm = await prisma.permission.findUnique({ where: { code } });
    if (perm) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleRecords.DOCTOR,
            permissionId: perm.id,
          },
        },
        update: {},
        create: { roleId: roleRecords.DOCTOR, permissionId: perm.id },
      });
    }
  }

  const opdDept = await prisma.department.findUnique({ where: { code: 'OPD' } });

  await prisma.doctor.upsert({
    where: { id: 'seed-doctor-general' },
    update: { name: 'Dr. Rahman Khan', isActive: true },
    create: {
      id: 'seed-doctor-general',
      name: 'Dr. Rahman Khan',
      specialty: 'General Medicine',
      qualification: 'MBBS, FCPS',
      registrationNumber: 'BMDC-12345',
      departmentId: opdDept?.id,
      consultationFee: 500,
      isActive: true,
      revisitPolicy: { type: 'FREE', days: 7 },
    },
  });

  const defaultCategories = [
    { type: 'INCOME' as const, code: 'CONSULT', name: 'Consultation', defaultPrice: 500 },
    { type: 'INCOME' as const, code: 'LAB_TEST', name: 'Laboratory Tests', defaultPrice: 0 },
    { type: 'INCOME' as const, code: 'PHARMACY', name: 'Pharmacy Sales', defaultPrice: 0 },
    { type: 'EXPENSE' as const, code: 'SUPPLIES', name: 'Medical Supplies', defaultPrice: 0 },
    { type: 'EXPENSE' as const, code: 'UTILITIES', name: 'Utilities', defaultPrice: 0 },
  ];

  for (const cat of defaultCategories) {
    await prisma.billingCategory.upsert({
      where: { code: cat.code },
      update: { name: cat.name, defaultPrice: cat.defaultPrice },
      create: cat,
    });
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {
      passwordHash,
      firstName: 'System',
      lastName: 'Administrator',
      name: 'System Administrator',
      departmentId: adminDept.id,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      mustChangePassword: false,
    },
    create: {
      email: ADMIN_EMAIL,
      firstName: 'System',
      lastName: 'Administrator',
      name: 'System Administrator',
      departmentId: adminDept.id,
      passwordHash,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      mustChangePassword: false,
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: admin.id,
        roleId: roleRecords.ADMIN,
      },
    },
    update: {},
    create: {
      userId: admin.id,
      roleId: roleRecords.ADMIN,
    },
  });

  console.log('Seed complete.');
  console.log(`  Admin login: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
