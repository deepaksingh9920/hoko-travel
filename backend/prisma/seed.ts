import { randomBytes, scryptSync } from 'node:crypto';
import {
  DocumentSeries,
  GstTreatment,
  InvoiceDocType,
  MembershipRole,
  PaxType,
  PaymentMode,
  PrismaClient,
  ServiceScope,
  ServiceType,
  SubscriptionStatus,
} from '@prisma/client';

const prisma = new PrismaClient();

function hashDevPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed script in production');
  }

  const demoOwnerEmail = 'owner@hoko-demo.local';
  const existingOwner = await prisma.user.findUnique({
    where: { email: demoOwnerEmail },
  });

  if (existingOwner) {
    console.log('Development seed data already present; skipping.');
    return;
  }

  const now = new Date();
  const trialEndsAt = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
  const travelStart = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
  const travelEnd = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
  const dueDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const owner = await prisma.user.create({
    data: {
      name: 'Aarav Sharma',
      email: demoOwnerEmail,
      phone: '+919876543210',
      passwordHash: hashDevPassword('DemoPass@123'),
      emailVerifiedAt: now,
    },
  });

  const staff = await prisma.user.create({
    data: {
      name: 'Priya Nair',
      email: 'staff@hoko-demo.local',
      phone: '+919876543211',
      passwordHash: hashDevPassword('DemoPass@123'),
      emailVerifiedAt: now,
    },
  });

  const business = await prisma.business.create({
    data: {
      name: 'Hoko Demo Holidays Pvt Ltd',
      gstin: '27AABCU9603R1ZM',
      stateCode: '27',
      address: '402 Linking Road, Bandra West, Mumbai 400050',
      phone: '+912226401234',
      email: 'billing@hoko-demo.local',
      upiId: 'hokodemo@upi',
      invoicePrefix: 'INV',
      proformaPrefix: 'PI',
      receiptPrefix: 'RCP',
      terms: '50% advance on confirmation, balance 7 days before departure.',
      defaultDueDays: 7,
      roundOff: true,
    },
  });

  await prisma.membership.createMany({
    data: [
      {
        businessId: business.id,
        userId: owner.id,
        role: MembershipRole.OWNER,
      },
      {
        businessId: business.id,
        userId: staff.id,
        role: MembershipRole.STAFF,
        invitedBy: owner.id,
      },
    ],
  });

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_business_id', ${business.id}, true)`;

    await tx.subscription.create({
      data: {
        businessId: business.id,
        status: SubscriptionStatus.TRIALING,
        trialStartedAt: now,
        trialEndsAt,
        planCode: 'TRIAL_15D',
      },
    });

    const client = await tx.client.create({
      data: {
        businessId: business.id,
        name: 'Rohan Mehta',
        phone: '+919820012345',
        email: 'rohan.mehta@example.com',
        stateCode: '27',
        address: 'Powai, Mumbai, Maharashtra',
      },
    });

    const booking = await tx.booking.create({
      data: {
        businessId: business.id,
        clientId: client.id,
        title: 'Dubai Family Holiday',
        destination: 'Dubai, UAE',
        travelStart,
        travelEnd,
        notes: '4N/5D family package with visa assistance',
      },
    });

    await tx.traveller.create({
      data: {
        businessId: business.id,
        bookingId: booking.id,
        name: 'Rohan Mehta',
        paxType: PaxType.ADULT,
      },
    });

    const service = await tx.bookingService.create({
      data: {
        businessId: business.id,
        bookingId: booking.id,
        serviceType: ServiceType.PACKAGE,
        scope: ServiceScope.INTERNATIONAL,
        description: 'Dubai 4N/5D Land Package Service Fee',
        details: {
          packageName: 'Dubai Highlights 4N/5D',
          nights: 4,
          inclusions: ['Hotel', 'Airport Transfers', 'Desert Safari'],
        },
        position: 1,
      },
    });

    await tx.numberCounter.createMany({
      data: [
        {
          businessId: business.id,
          series: DocumentSeries.INV,
          financialYear: '2026-27',
          lastNumber: 1,
        },
        {
          businessId: business.id,
          series: DocumentSeries.RCP,
          financialYear: '2026-27',
          lastNumber: 1,
        },
      ],
    });

    const invoice = await tx.invoice.create({
      data: {
        businessId: business.id,
        bookingId: booking.id,
        clientId: client.id,
        docType: InvoiceDocType.TAX_INVOICE,
        number: 'INV/2026-27/0001',
        invoiceDate: now,
        dueDate,
        placeOfSupply: '27',
        currency: 'INR',
        subtotal: 5000000,
        passThroughTotal: 0,
        discountTotal: 0,
        cgst: 450000,
        sgst: 450000,
        igst: 0,
        tcs: 0,
        roundOff: 0,
        total: 5900000,
        notes: 'Demo tax invoice (amounts in integer paise)',
        lines: {
          create: [
            {
              businessId: business.id,
              serviceId: service.id,
              position: 1,
              description: 'Dubai 4N/5D Package Service Charge',
              hsnSac: '998552',
              quantity: 1,
              rate: 5000000,
              discount: 0,
              gstTreatment: GstTreatment.TAXABLE,
              gstRate: 1800,
              taxableValue: 5000000,
              taxAmount: 900000,
            },
          ],
        },
        paymentSchedules: {
          create: [
            {
              businessId: business.id,
              label: 'Advance',
              dueDate: now,
              amount: 2500000,
            },
            {
              businessId: business.id,
              label: 'Balance',
              dueDate,
              amount: 3400000,
            },
          ],
        },
      },
    });

    await tx.payment.create({
      data: {
        businessId: business.id,
        invoiceId: invoice.id,
        paymentDate: now,
        amount: 2500000,
        mode: PaymentMode.UPI,
        currency: 'INR',
        reference: 'UPI-DEMO-0001',
        note: 'Advance payment received',
        receiptNumber: 'RCP/2026-27/0001',
      },
    });

    await tx.auditLog.create({
      data: {
        businessId: business.id,
        userId: owner.id,
        action: 'SEED_INITIALIZED',
        entity: 'Business',
        entityId: business.id,
        details: {
          environment: 'development',
        },
      },
    });
  });

  console.log('Seeded Hoko Travel development data successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
