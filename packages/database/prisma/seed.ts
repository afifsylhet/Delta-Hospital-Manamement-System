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
  { code: 'HR_MANAGER', name: 'HR Manager', description: 'Staff scheduling and leave' },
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
  { code: 'prescription.view', module: 'prescription', action: 'view' },
  { code: 'prescription.create', module: 'prescription', action: 'create' },
  { code: 'prescription.update', module: 'prescription', action: 'update' },
  { code: 'prescription.print', module: 'prescription', action: 'print' },
  { code: 'lab.view', module: 'lab', action: 'view' },
  { code: 'lab.create', module: 'lab', action: 'create' },
  { code: 'lab.update', module: 'lab', action: 'update' },
  { code: 'lab.print', module: 'lab', action: 'print' },
  { code: 'radiology.view', module: 'radiology', action: 'view' },
  { code: 'radiology.create', module: 'radiology', action: 'create' },
  { code: 'radiology.update', module: 'radiology', action: 'update' },
  { code: 'radiology.print', module: 'radiology', action: 'print' },
  { code: 'pharmacy.view', module: 'pharmacy', action: 'view' },
  { code: 'pharmacy.create', module: 'pharmacy', action: 'create' },
  { code: 'pharmacy.update', module: 'pharmacy', action: 'update' },
  { code: 'admission.view', module: 'admission', action: 'view' },
  { code: 'admission.create', module: 'admission', action: 'create' },
  { code: 'admission.update', module: 'admission', action: 'update' },
  { code: 'insurance.view', module: 'insurance', action: 'view' },
  { code: 'insurance.create', module: 'insurance', action: 'create' },
  { code: 'insurance.update', module: 'insurance', action: 'update' },
  { code: 'schedule.view', module: 'schedule', action: 'view' },
  { code: 'schedule.create', module: 'schedule', action: 'create' },
  { code: 'schedule.update', module: 'schedule', action: 'update' },
  { code: 'schedule.delete', module: 'schedule', action: 'delete' },
  { code: 'leave.view', module: 'leave', action: 'view' },
  { code: 'leave.create', module: 'leave', action: 'create' },
  { code: 'leave.approve', module: 'leave', action: 'approve' },
  { code: 'report.view', module: 'report', action: 'view' },
  { code: 'report.print', module: 'report', action: 'print' },
  { code: 'file.view', module: 'file', action: 'view' },
  { code: 'file.upload', module: 'file', action: 'upload' },
  { code: 'file.delete', module: 'file', action: 'delete' },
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
    'prescription.view',
    'prescription.update',
    'pharmacy.view',
    'lab.view',
    'lab.create',
    'radiology.view',
    'radiology.create',
    'admission.view',
    'admission.create',
    'insurance.view',
    'insurance.create',
    'insurance.update',
    'file.view',
    'file.upload',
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
    'insurance.view',
    'report.view',
    'report.print',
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
    { code: 'IPD', name: 'Inpatient (IPD)', description: 'Inpatient wards and admissions' },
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
    'prescription.view',
    'prescription.create',
    'prescription.update',
    'prescription.print',
    'lab.view',
    'lab.create',
    'radiology.view',
    'radiology.create',
    'admission.view',
    'leave.view',
    'leave.create',
  ];

  const hrManagerPerms = [
    'staff.view',
    'department.view',
    'schedule.view',
    'schedule.create',
    'schedule.update',
    'schedule.delete',
    'leave.view',
    'leave.create',
    'leave.approve',
  ];
  for (const code of hrManagerPerms) {
    const perm = await prisma.permission.findUnique({ where: { code } });
    if (perm) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleRecords.HR_MANAGER,
            permissionId: perm.id,
          },
        },
        update: {},
        create: { roleId: roleRecords.HR_MANAGER, permissionId: perm.id },
      });
    }
  }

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

  const supplier = await prisma.supplier.upsert({
    where: { id: 'seed-supplier-1' },
    update: { name: 'MedSupply Ltd' },
    create: { id: 'seed-supplier-1', name: 'MedSupply Ltd', phone: '+880-1711-000000' },
  });

  const medicines = [
    { name: 'Paracetamol', genericName: 'Acetaminophen', strength: '500mg', form: 'Tablet' },
    { name: 'Amoxicillin', genericName: 'Amoxicillin', strength: '250mg', form: 'Capsule' },
    { name: 'Omeprazole', genericName: 'Omeprazole', strength: '20mg', form: 'Capsule' },
  ];

  for (const med of medicines) {
    const medicine = await prisma.medicine.upsert({
      where: { id: `seed-med-${med.name.toLowerCase()}` },
      update: { ...med, isActive: true },
      create: { id: `seed-med-${med.name.toLowerCase()}`, ...med, isActive: true },
    });
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 1);
    await prisma.medicineBatch.upsert({
      where: { medicineId_batchNumber: { medicineId: medicine.id, batchNumber: 'BATCH-001' } },
      update: { quantity: 100 },
      create: {
        medicineId: medicine.id,
        batchNumber: 'BATCH-001',
        expiryDate: expiry,
        quantity: 100,
        purchasePrice: 2,
        salePrice: 5,
        supplierId: supplier.id,
      },
    });
  }

  const cbcTest = await prisma.labTest.upsert({
    where: { code: 'CBC' },
    update: { name: 'Complete Blood Count', category: 'Hematology', price: 350, isActive: true },
    create: {
      code: 'CBC',
      name: 'Complete Blood Count',
      category: 'Hematology',
      price: 350,
      isActive: true,
      parameters: {
        create: [
          { name: 'Hemoglobin', unit: 'g/dL', referenceMin: 12, referenceMax: 17 },
          { name: 'WBC', unit: '10^3/uL', referenceMin: 4, referenceMax: 11 },
          { name: 'Platelets', unit: '10^3/uL', referenceMin: 150, referenceMax: 400 },
        ],
      },
    },
    include: { parameters: true },
  });

  await prisma.labTest.upsert({
    where: { code: 'FBS' },
    update: { name: 'Fasting Blood Sugar', category: 'Biochemistry', price: 150, isActive: true },
    create: {
      code: 'FBS',
      name: 'Fasting Blood Sugar',
      category: 'Biochemistry',
      price: 150,
      isActive: true,
      parameters: {
        create: [{ name: 'Glucose', unit: 'mg/dL', referenceMin: 70, referenceMax: 100 }],
      },
    },
  });

  await prisma.imagingStudy.upsert({
    where: { code: 'CXR' },
    update: { name: 'Chest X-Ray', modality: 'X-Ray', price: 500, isActive: true },
    create: { code: 'CXR', name: 'Chest X-Ray', modality: 'X-Ray', price: 500, isActive: true },
  });

  await prisma.imagingStudy.upsert({
    where: { code: 'USG_ABD' },
    update: { name: 'Ultrasound Abdomen', modality: 'Ultrasound', price: 1200, isActive: true },
    create: { code: 'USG_ABD', name: 'Ultrasound Abdomen', modality: 'Ultrasound', price: 1200, isActive: true },
  });

  console.log(`  Lab tests seeded: ${cbcTest.code}, FBS`);
  console.log('  Imaging studies seeded: CXR, USG_ABD');
  console.log('  Medicines seeded: Paracetamol, Amoxicillin, Omeprazole');

  const ipdDept = await prisma.department.findUnique({ where: { code: 'IPD' } });

  const generalWard = await prisma.ward.upsert({
    where: { id: 'seed-ward-general' },
    update: { name: 'General Ward', isActive: true, departmentId: ipdDept?.id },
    create: { id: 'seed-ward-general', name: 'General Ward', departmentId: ipdDept?.id, isActive: true },
  });

  const icuWard = await prisma.ward.upsert({
    where: { id: 'seed-ward-icu' },
    update: { name: 'ICU', isActive: true, departmentId: ipdDept?.id },
    create: { id: 'seed-ward-icu', name: 'ICU', departmentId: ipdDept?.id, isActive: true },
  });

  const bedSeeds = [
    { id: 'seed-bed-g1', wardId: generalWard.id, bedNumber: 'G-01', type: 'General', dailyRate: 1500 },
    { id: 'seed-bed-g2', wardId: generalWard.id, bedNumber: 'G-02', type: 'General', dailyRate: 1500 },
    { id: 'seed-bed-g3', wardId: generalWard.id, bedNumber: 'G-03', type: 'General', dailyRate: 1500 },
    { id: 'seed-bed-icu1', wardId: icuWard.id, bedNumber: 'ICU-01', type: 'ICU', dailyRate: 5000 },
    { id: 'seed-bed-icu2', wardId: icuWard.id, bedNumber: 'ICU-02', type: 'ICU', dailyRate: 5000 },
  ];

  for (const bed of bedSeeds) {
    await prisma.bed.upsert({
      where: { id: bed.id },
      update: { status: 'AVAILABLE', dailyRate: bed.dailyRate },
      create: { ...bed, status: 'AVAILABLE' },
    });
  }

  await prisma.insuranceProvider.upsert({
    where: { code: 'GREEN_DELTA' },
    update: { name: 'Green Delta Insurance', isActive: true },
    create: {
      code: 'GREEN_DELTA',
      name: 'Green Delta Insurance',
      phone: '+880-1711-100000',
      contactPerson: 'Claims Desk',
      isActive: true,
    },
  });

  await prisma.insuranceProvider.upsert({
    where: { code: 'MEDISURE' },
    update: { name: 'Medisure Health', isActive: true },
    create: {
      code: 'MEDISURE',
      name: 'Medisure Health',
      phone: '+880-1711-200000',
      contactPerson: 'TPA Support',
      isActive: true,
    },
  });

  console.log('  Wards seeded: General Ward (3 beds), ICU (2 beds)');
  console.log('  Insurance providers seeded: Green Delta, Medisure');

  const shiftTemplates = [
    { code: 'MORNING', name: 'Morning', startTime: '08:00', endTime: '14:00' },
    { code: 'EVENING', name: 'Evening', startTime: '14:00', endTime: '20:00' },
    { code: 'NIGHT', name: 'Night', startTime: '20:00', endTime: '08:00' },
    { code: 'OFF', name: 'Off', startTime: '00:00', endTime: '00:00' },
  ];
  for (const t of shiftTemplates) {
    await prisma.shiftTemplate.upsert({
      where: { code: t.code },
      update: { name: t.name, startTime: t.startTime, endTime: t.endTime },
      create: t,
    });
  }
  console.log('  Shift templates seeded: Morning, Evening, Night, Off');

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

  const year = new Date().getFullYear();
  for (const type of ['ANNUAL', 'SICK', 'EMERGENCY'] as const) {
    const totals = { ANNUAL: 20, SICK: 10, EMERGENCY: 5 };
    await prisma.leaveBalance.upsert({
      where: { userId_year_type: { userId: admin.id, year, type } },
      update: {},
      create: { userId: admin.id, year, type, total: totals[type], used: 0 },
    });
  }

  await prisma.notification.upsert({
    where: { id: 'seed-welcome-notification' },
    update: { title: 'Welcome to DELTA HMS', body: 'Phase 6 operations modules are now available.' },
    create: {
      id: 'seed-welcome-notification',
      userId: admin.id,
      category: 'HR',
      title: 'Welcome to DELTA HMS',
      body: 'Phase 6 operations modules are now available: Scheduling, Leave, Notifications, and Audit.',
      actionUrl: '/dashboard',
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
