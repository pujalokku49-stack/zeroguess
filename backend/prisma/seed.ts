import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient, Role, RequestStatus, BriefStatus, QuestionStatus } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

const BCRYPT_ROUNDS = 10;
const employeeBootstrapSchema = z.object({
  email: z.string().trim().email().max(160).transform((email) => email.toLowerCase()),
  password: z.string().min(16).max(128),
});

async function main() {
  if (process.env.NODE_ENV !== 'production') {
    const employeePasswordHash = await bcrypt.hash('Password123!', BCRYPT_ROUNDS);

    await prisma.user.upsert({
      where: { email: 'employee@zeroguess.dev' },
      update: {},
      create: {
        name: 'Alex Morgan (PM)',
        email: 'employee@zeroguess.dev',
        passwordHash: employeePasswordHash,
        role: Role.EMPLOYEE,
      },
    });
  }

  const bootstrapEmail = process.env.BOOTSTRAP_EMPLOYEE_EMAIL?.trim();
  const bootstrapPassword = process.env.BOOTSTRAP_EMPLOYEE_PASSWORD;
  if (Boolean(bootstrapEmail) !== Boolean(bootstrapPassword)) {
    throw new Error('Set both BOOTSTRAP_EMPLOYEE_EMAIL and BOOTSTRAP_EMPLOYEE_PASSWORD.');
  }

  if (bootstrapEmail && bootstrapPassword) {
    const employeeCredentials = employeeBootstrapSchema.safeParse({
      email: bootstrapEmail,
      password: bootstrapPassword,
    });
    if (!employeeCredentials.success) {
      throw new Error('Employee bootstrap email or password is invalid.');
    }

    const existingEmployee = await prisma.user.findUnique({
      where: { email: employeeCredentials.data.email },
    });
    if (existingEmployee && existingEmployee.role !== Role.EMPLOYEE) {
      throw new Error('Bootstrap email is already used by a non-employee account.');
    }

    const passwordHash = await bcrypt.hash(employeeCredentials.data.password, BCRYPT_ROUNDS);
    await prisma.user.upsert({
      where: { email: employeeCredentials.data.email },
      update: { passwordHash },
      create: {
        name: 'Employee / PM',
        email: employeeCredentials.data.email,
        passwordHash,
        role: Role.EMPLOYEE,
      },
    });
    console.log('Private employee account provisioned.');
  }

  const demoEmployeeEmail = process.env.DEMO_EMPLOYEE_EMAIL?.trim();
  const demoEmployeePassword = process.env.DEMO_EMPLOYEE_PASSWORD;
  if (Boolean(demoEmployeeEmail) !== Boolean(demoEmployeePassword)) {
    throw new Error('Set both DEMO_EMPLOYEE_EMAIL and DEMO_EMPLOYEE_PASSWORD.');
  }

  if (demoEmployeeEmail && demoEmployeePassword) {
    const demoCredentials = employeeBootstrapSchema.safeParse({
      email: demoEmployeeEmail,
      password: demoEmployeePassword,
    });
    if (!demoCredentials.success) {
      throw new Error('Demo employee email or password is invalid.');
    }

    const existingDemoUser = await prisma.user.findUnique({
      where: { email: demoCredentials.data.email },
    });
    if (existingDemoUser && existingDemoUser.role !== Role.DEMO_EMPLOYEE) {
      throw new Error('Demo employee email is already used by another account.');
    }

    const passwordHash = await bcrypt.hash(demoCredentials.data.password, BCRYPT_ROUNDS);
    await prisma.user.upsert({
      where: { email: demoCredentials.data.email },
      update: { passwordHash },
      create: {
        name: 'Judge Demo Employee',
        email: demoCredentials.data.email,
        passwordHash,
        role: Role.DEMO_EMPLOYEE,
      },
    });
    console.log('Fictional-data demo employee provisioned.');
  }

  const clientPasswordHash = await bcrypt.hash('Password123!', BCRYPT_ROUNDS);

  const client = await prisma.user.upsert({
    where: { email: 'client@zeroguess.dev' },
    update: {
      role: process.env.NODE_ENV === 'production' ? Role.DEMO_CLIENT : Role.CLIENT,
    },
    create: {
      name: 'Jordan Lee',
      email: 'client@zeroguess.dev',
      passwordHash: clientPasswordHash,
      role: process.env.NODE_ENV === 'production' ? Role.DEMO_CLIENT : Role.CLIENT,
    },
  });

  const sampleTitle = 'Modern business website';
  const sampleOriginalText = 'I want a modern website for my business, quickly';
  const existingRequest = await prisma.projectRequest.findFirst({
    where: {
      clientId: client.id,
      title: sampleTitle,
      originalText: sampleOriginalText,
    },
  });

  if (existingRequest) {
    if (!existingRequest.isDemo) {
      await prisma.projectRequest.update({
        where: { id: existingRequest.id },
        data: { isDemo: true },
      });
    }
  } else {
    const request = await prisma.projectRequest.create({
      data: {
        clientId: client.id,
        title: sampleTitle,
        originalText: sampleOriginalText,
        status: RequestStatus.ANALYZED,
        isDemo: true,
      },
    });

    const briefContent = {
      projectSummary:
        'Client wants a modern business website delivered quickly, but core functional, design, budget, and timeline details are unspecified.',
      projectType: 'Business Website',
      confirmed: [
        {
          id: 'conf-1',
          category: 'pages/features',
          requirement: 'Website is intended for a business.',
          sourceQuote: 'website for my business',
        },
      ],
      unclear: [
        {
          id: 'unc-1',
          category: 'design/UI',
          requirement: 'Client wants a "modern" visual style without concrete references or brand guidelines.',
          reason: '"Modern" is subjective and needs target aesthetics, colors, or reference sites.',
          sourceQuote: 'modern website',
        },
        {
          id: 'unc-2',
          category: 'timeline',
          requirement: 'Client expects delivery "quickly" with no target launch date.',
          reason: '"Quickly" could mean 1 week or 6 weeks depending on scope.',
          sourceQuote: 'quickly',
        },
      ],
      missing: [
        {
          id: 'miss-1',
          category: 'pages/features',
          decisionNeeded: 'Which specific pages and interactive features (e.g., contact form, booking, blog) are required?',
          whyItMatters: 'Page count and interactive workflows drive 60%+ of development effort.',
        },
        {
          id: 'miss-2',
          category: 'payments',
          decisionNeeded: 'Does the site need online payments or e-commerce checkout?',
          whyItMatters: 'Payment gateways require compliance, cart logic, and webhook handling.',
        },
        {
          id: 'miss-3',
          category: 'budget',
          decisionNeeded: 'What is the target budget range?',
          whyItMatters: 'Determines whether a custom build, CMS, or template-based solution fits.',
        },
      ],
      clarificationQuestions: [
        {
          id: 'q-1',
          question: 'What kind of business is this, and what specific pages or actions do visitors need (e.g. contact form, booking, online store)?',
          relatedItemId: 'miss-1',
          priority: 'high',
        },
        {
          id: 'q-2',
          question: 'Do you have an exact target launch date or deadline in mind?',
          relatedItemId: 'unc-2',
          priority: 'high',
        },
        {
          id: 'q-3',
          question: 'Can you share 2-3 reference websites whose "modern" look and feel you like, along with any existing logo/brand colors?',
          relatedItemId: 'unc-1',
          priority: 'medium',
        },
      ],
      checklist: [
        {
          id: 'chk-1',
          task: 'Confirm business domain, sitemap, and primary call-to-action with client',
          category: 'pages/features',
        },
        {
          id: 'chk-2',
          task: 'Lock target launch date and milestone schedule',
          category: 'timeline',
        },
      ],
    };

    const brief = await prisma.brief.create({
      data: {
        requestId: request.id,
        version: 1,
        content: briefContent,
        status: BriefStatus.DRAFT,
      },
    });

    await prisma.clarificationQuestion.createMany({
      data: briefContent.clarificationQuestions.map((q) => ({
        briefId: brief.id,
        question: q.question,
        relatedItemId: q.relatedItemId,
        status: QuestionStatus.PENDING,
        askedById: null,
      })),
    });
  }

  console.log('Seed completed:', {
    client: { id: client.id, email: client.email, role: client.role },
  });
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
