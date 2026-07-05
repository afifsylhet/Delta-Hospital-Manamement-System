import { prisma, type HospitalSettings } from '@delta-hms/database';
import type { UpdateHospitalSettingsInput, UpdateSystemSettingsInput } from '@delta-hms/shared';
import { AppError } from '../../middleware/error-handler.js';
import { logger } from '../../utils/logger.js';

type UploadedFile = {
  filename: string;
};

const SINGLETON_ID = 'singleton';

async function getOrCreateSettings(): Promise<HospitalSettings> {
  const existing = await prisma.hospitalSettings.findUnique({ where: { id: SINGLETON_ID } });
  if (existing) return existing;

  return prisma.hospitalSettings.create({
    data: { id: SINGLETON_ID, name: 'DELTA Hospital' },
  });
}

function formatHospital(settings: HospitalSettings) {
  return {
    id: settings.id,
    name: settings.name,
    logoUrl: settings.logoUrl,
    address: settings.address,
    phone: settings.phone,
    email: settings.email,
    license: settings.license,
    currency: settings.currency,
    dateFormat: settings.dateFormat,
    taxPercent: Number(settings.taxPercent),
    invoicePrefix: settings.invoicePrefix,
    voucherPrefix: settings.voucherPrefix,
  };
}

function formatSystem(settings: HospitalSettings) {
  return {
    lowStockThreshold: settings.lowStockThreshold,
    expiryWarningDays: settings.expiryWarningDays,
    revisitWindowDays: settings.revisitWindowDays,
    idleTimeoutMinutes: settings.idleTimeoutMinutes,
    themeDefault: settings.themeDefault,
    otpExpiryMinutes: settings.otpExpiryMinutes,
    smtpHost: settings.smtpHost,
    smtpPort: settings.smtpPort,
    smtpUser: settings.smtpUser,
    smtpConfigured: Boolean(settings.smtpHost && settings.smtpUser),
    emailFrom: settings.emailFrom,
    developerFooterWebsite: settings.developerFooterWebsite,
    developerFooterEmail: settings.developerFooterEmail,
    developerFooterLocked: settings.developerFooterLocked,
  };
}

export async function getHospitalSettings() {
  const settings = await getOrCreateSettings();
  return formatHospital(settings);
}

export async function updateHospitalSettings(input: UpdateHospitalSettingsInput) {
  await getOrCreateSettings();

  const updated = await prisma.hospitalSettings.update({
    where: { id: SINGLETON_ID },
    data: {
      name: input.name,
      address: input.address,
      phone: input.phone,
      email: input.email,
      license: input.license,
      currency: input.currency,
      dateFormat: input.dateFormat,
      taxPercent: input.taxPercent,
      invoicePrefix: input.invoicePrefix,
      voucherPrefix: input.voucherPrefix,
    },
  });

  logger.info('Hospital settings updated');
  return formatHospital(updated);
}

export async function getSystemSettings() {
  const settings = await getOrCreateSettings();
  return formatSystem(settings);
}

export async function updateSystemSettings(input: UpdateSystemSettingsInput) {
  const current = await getOrCreateSettings();

  if (current.developerFooterLocked) {
    if (
      input.developerFooterWebsite !== undefined ||
      input.developerFooterEmail !== undefined
    ) {
      throw new AppError(403, 'FOOTER_LOCKED', 'Developer footer is permanently locked');
    }
  }

  const data: Record<string, unknown> = {
    lowStockThreshold: input.lowStockThreshold,
    expiryWarningDays: input.expiryWarningDays,
    revisitWindowDays: input.revisitWindowDays,
    idleTimeoutMinutes: input.idleTimeoutMinutes,
    themeDefault: input.themeDefault,
    otpExpiryMinutes: input.otpExpiryMinutes,
    smtpHost: input.smtpHost,
    smtpPort: input.smtpPort,
    smtpUser: input.smtpUser,
    emailFrom: input.emailFrom,
  };

  if (input.smtpPass !== undefined && input.smtpPass !== null && input.smtpPass !== '') {
    data.smtpPass = input.smtpPass;
  }

  if (!current.developerFooterLocked) {
    if (input.developerFooterWebsite !== undefined) {
      data.developerFooterWebsite = input.developerFooterWebsite;
    }
    if (input.developerFooterEmail !== undefined) {
      data.developerFooterEmail = input.developerFooterEmail;
    }
    if (input.developerFooterWebsite && input.developerFooterEmail) {
      data.developerFooterLocked = true;
    }
  }

  const updated = await prisma.hospitalSettings.update({
    where: { id: SINGLETON_ID },
    data,
  });

  logger.info('System settings updated');
  return formatSystem(updated);
}

export async function updateLogo(logoUrl: string) {
  await getOrCreateSettings();
  const updated = await prisma.hospitalSettings.update({
    where: { id: SINGLETON_ID },
    data: { logoUrl },
  });
  return formatHospital(updated);
}

export async function uploadLogoFromFile(file: UploadedFile | undefined) {
  if (!file) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Logo file is required');
  }
  const logoUrl = `/uploads/logos/${file.filename}`;
  return updateLogo(logoUrl);
}
