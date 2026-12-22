import 'dotenv/config';
import { analyzeRequest } from '../llm/analyzer';
import { getLLMProvider, LLMAnalysisError, LLMGenerateOptions, LLMProvider } from '../llm/provider';
import { env } from '../config/env';

const SAMPLE_REQUESTS = [
  'I want a modern website for my business, quickly',
  'Need an app like Uber for local dog walkers with payments',
  'Can you redesign our online store? Checkout is slow and it looks outdated.',
];

class MockDryRunProvider implements LLMProvider {
  readonly name = 'mock-dry-run';

  async generateJson(options: LLMGenerateOptions): Promise<string> {
    if (options.userPrompt.includes('Uber for local dog walkers')) {
      return JSON.stringify({
        projectSummary:
          'Client wants an on-demand mobile/web marketplace connecting dog owners with local dog walkers, including payments.',
        projectType: 'On-Demand Marketplace App',
        confirmed: [
          {
            id: 'conf-1',
            category: 'payments',
            requirement: 'Platform must support payments.',
            sourceQuote: 'with payments',
          },
          {
            id: 'conf-2',
            category: 'pages/features',
            requirement: 'Connects local dog walkers with customers.',
            sourceQuote: 'for local dog walkers',
          },
        ],
        unclear: [
          {
            id: 'unc-1',
            category: 'pages/features',
            requirement: 'References "an app like Uber" without specifying which Uber features are in MVP scope.',
            reason: 'Could mean live GPS tracking, instant dispatch, scheduled bookings, ratings, or chat.',
            sourceQuote: 'an app like Uber',
          },
          {
            id: 'unc-2',
            category: 'tech stack',
            requirement: 'Says "app" without specifying iOS, Android, cross-platform, or web.',
            reason: 'Platform choice heavily impacts build time and cost.',
            sourceQuote: 'Need an app',
          },
        ],
        missing: [
          {
            id: 'miss-1',
            category: 'payments',
            decisionNeeded: 'Which payment provider, payout split, and refund rules are needed?',
            whyItMatters: 'Marketplace payouts require KYC onboarding and escrow/split logic.',
          },
          {
            id: 'miss-2',
            category: 'timeline',
            decisionNeeded: 'What is the target MVP launch date?',
            whyItMatters: 'Drives whether to ship web-first or native mobile apps.',
          },
          {
            id: 'miss-3',
            category: 'budget',
            decisionNeeded: 'What is the available budget range?',
            whyItMatters: 'Determines scope and infrastructure choices.',
          },
        ],
        clarificationQuestions: [
          {
            id: 'q-1',
            question: 'Which platforms do you need for launch: web, iOS, Android, or both?',
            relatedItemId: 'unc-2',
            priority: 'high',
          },
          {
            id: 'q-2',
            question: 'Which Uber-like features are must-haves for v1 (live GPS tracking, booking calendar, walker payouts, reviews)?',
            relatedItemId: 'unc-1',
            priority: 'high',
          },
        ],
        checklist: [
          { id: 'chk-1', task: 'Confirm MVP platform targets (iOS/Android/Web)', category: 'tech stack' },
          { id: 'chk-2', task: 'Design booking and payout state machine', category: 'payments' },
        ],
      });
    }

    if (options.userPrompt.includes('redesign our online store')) {
      return JSON.stringify({
        projectSummary:
          'Client wants a redesign of an existing online store to modernize its appearance and fix slow checkout performance.',
        projectType: 'E-commerce Redesign',
        confirmed: [
          {
            id: 'conf-1',
            category: 'pages/features',
            requirement: 'Project is a redesign of an existing online store.',
            sourceQuote: 'redesign our online store',
          },
        ],
        unclear: [
          {
            id: 'unc-1',
            category: 'payments',
            requirement: 'Checkout is reported as "slow" without metrics or root cause.',
            reason: 'Could be slow API calls, too many steps, third-party gateway lag, or frontend bloat.',
            sourceQuote: 'Checkout is slow',
          },
          {
            id: 'unc-2',
            category: 'design/UI',
            requirement: 'Current store "looks outdated" with no target aesthetic.',
            reason: 'Needs brand references, typography, and mobile UX expectations.',
            sourceQuote: 'looks outdated',
          },
        ],
        missing: [
          {
            id: 'miss-1',
            category: 'tech stack',
            decisionNeeded: 'What platform is the store currently built on (Shopify, WooCommerce, custom)?',
            whyItMatters: 'Determines redesign strategy and migration effort.',
          },
          {
            id: 'miss-2',
            category: 'timeline',
            decisionNeeded: 'When should the redesign launch?',
            whyItMatters: 'Avoids peak sales disruptions and sets QA windows.',
          },
        ],
        clarificationQuestions: [
          {
            id: 'q-1',
            question: 'Which platform powers the store today, and do you want to stay on it?',
            relatedItemId: 'miss-1',
            priority: 'high',
          },
          {
            id: 'q-2',
            question: 'Where does checkout feel slow — page load time, payment processing, or number of steps?',
            relatedItemId: 'unc-1',
            priority: 'high',
          },
        ],
        checklist: [
          { id: 'chk-1', task: 'Audit current checkout funnel latency and drop-off points', category: 'payments' },
          { id: 'chk-2', task: 'Collect brand guidelines and mobile wireframe feedback', category: 'design/UI' },
        ],
      });
    }

    // Default: "I want a modern website for my business, quickly"
    return JSON.stringify({
      projectSummary:
        'Client wants a modern business website delivered quickly, with most functional and project constraints unspecified.',
      projectType: 'Business Website',
      confirmed: [],
      unclear: [
        {
          id: 'unc-1',
          category: 'design/UI',
          requirement: 'Wants a "modern website" without style references.',
          reason: '"Modern" is subjective and needs examples or brand guidelines.',
          sourceQuote: 'modern website',
        },
        {
          id: 'unc-2',
          category: 'timeline',
          requirement: 'Wants delivery "quickly" with no date.',
          reason: 'No concrete launch deadline or urgency driver provided.',
          sourceQuote: 'quickly',
        },
      ],
      missing: [
        {
          id: 'miss-1',
          category: 'pages/features',
          decisionNeeded: 'Which pages and features are needed?',
          whyItMatters: 'Defines the core scope and effort estimate.',
        },
        {
          id: 'miss-2',
          category: 'payments',
          decisionNeeded: 'Are online payments required?',
          whyItMatters: 'Adds payment integration and security compliance work.',
        },
        {
          id: 'miss-3',
          category: 'budget',
          decisionNeeded: 'What is the target budget range?',
          whyItMatters: 'Determines custom vs template/CMS approach.',
        },
      ],
      clarificationQuestions: [
        {
          id: 'q-1',
          question: 'What does your business do, and what pages/features do you need at launch?',
          relatedItemId: 'miss-1',
          priority: 'high',
        },
        {
          id: 'q-2',
          question: 'What specific launch date do you mean by "quickly"?',
          relatedItemId: 'unc-2',
          priority: 'high',
        },
      ],
      checklist: [
        { id: 'chk-1', task: 'Define sitemap and core CTA with client', category: 'pages/features' },
        { id: 'chk-2', task: 'Confirm launch deadline and hosting preference', category: 'timeline' },
      ],
    });
  }
}

class FlakyRepairTestProvider implements LLMProvider {
  readonly name = 'mock-flaky-repair';
  private calls = 0;

  async generateJson(): Promise<string> {
    this.calls += 1;
    if (this.calls === 1) {
      // Bad sourceQuote that does NOT exist in the original text
      return JSON.stringify({
        projectSummary: 'Test summary',
        projectType: 'Website',
        confirmed: [
          {
            id: 'conf-1',
            category: 'pages/features',
            requirement: 'Needs a blog',
            sourceQuote: 'hallucinated quote not in original text',
          },
        ],
        unclear: [],
        missing: [],
        clarificationQuestions: [],
        checklist: [],
      });
    }
    return JSON.stringify({
      projectSummary: 'Repaired summary',
      projectType: 'Business Website',
      confirmed: [],
      unclear: [
        {
          id: 'unc-1',
          category: 'timeline',
          requirement: 'Vague deadline',
          reason: '"quickly" has no concrete date',
          sourceQuote: 'quickly',
        },
      ],
      missing: [
        {
          id: 'miss-1',
          category: 'budget',
          decisionNeeded: 'What is the budget?',
          whyItMatters: 'Determines implementation scope.',
        },
      ],
      clarificationQuestions: [
        {
          id: 'q-1',
          question: 'What is your target budget?',
          relatedItemId: 'miss-1',
          priority: 'high',
        },
      ],
      checklist: [],
    });
  }
}

class AlwaysInvalidProvider implements LLMProvider {
  readonly name = 'mock-always-invalid';
  async generateJson(): Promise<string> {
    return '{ not valid json at all';
  }
}

async function main() {
  const forceMock = process.argv.includes('--mock');
  const hasLiveKey =
    env.LLM_PROVIDER === 'openai' ? Boolean(env.OPENAI_API_KEY) : Boolean(env.GEMINI_API_KEY);

  const provider = !forceMock && hasLiveKey ? getLLMProvider() : new MockDryRunProvider();

  console.log(`\nRunning ZeroGuess Phase 2 LLM tests using provider: ${provider.name}`);
  if (provider.name === 'mock-dry-run') {
    console.log('(No live API key set in backend/.env — running dry-run mock to verify schema, quotes & retry loop.)\n');
  }

  for (let i = 0; i < SAMPLE_REQUESTS.length; i += 1) {
    const reqText = SAMPLE_REQUESTS[i];
    const result = await analyzeRequest(reqText, provider);
    console.log(`--- Sample ${i + 1}: "${reqText}" ---`);
    console.log(
      `Type: ${result.brief.projectType} | Attempts: ${result.attempts} | Repaired: ${result.repaired}`
    );
    console.log(
      `Confirmed: ${result.brief.confirmed.length} | Unclear: ${result.brief.unclear.length} | Missing: ${result.brief.missing.length} | Questions: ${result.brief.clarificationQuestions.length} | Checklist: ${result.brief.checklist.length}\n`
    );
  }

  // Test 1-shot repair retry on hallucinated sourceQuote
  console.log('--- Repair Loop Test (bad sourceQuote -> retry -> valid) ---');
  const repaired = await analyzeRequest(SAMPLE_REQUESTS[0], new FlakyRepairTestProvider());
  if (!repaired.repaired || repaired.attempts !== 2) {
    throw new Error('Expected repair loop to succeed on attempt 2');
  }
  console.log(`PASS: Repaired on attempt ${repaired.attempts}\n`);

  // Test graceful failure after 2 invalid attempts
  console.log('--- Failure Handling Test (invalid JSON x2 -> VALIDATION_FAILED) ---');
  try {
    await analyzeRequest(SAMPLE_REQUESTS[0], new AlwaysInvalidProvider());
    throw new Error('Expected AlwaysInvalidProvider to throw LLMAnalysisError');
  } catch (err) {
    if (err instanceof LLMAnalysisError && err.code === 'VALIDATION_FAILED') {
      console.log(`PASS: Caught ${err.code} cleanly: ${err.message}\n`);
    } else {
      throw err;
    }
  }

  console.log('All Phase 2 LLM tests passed.');
}

main().catch((err) => {
  console.error('Phase 2 LLM test failed:', err);
  process.exit(1);
});
