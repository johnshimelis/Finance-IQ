#!/usr/bin/env node
/**
 * CLI entry for the API smoke runner.
 */

const fs = require('fs');
const path = require('path');

// Load environment variables
const envPaths = ['.env', '.env.local'];
for (const envPath of envPaths) {
  if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath, override: true });
  }
}

const { runApiSmoke, writeReport } = require('./api-smoke-runner');
const endpoints = require('../tests/api-endpoints.config.js');

const BASE_URL =
  process.env.BASE_URL ||
  process.env.NEXT_PUBLIC_BASE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  'http://localhost:3000';

const cookieHeader =
  process.env.SB_COOKIE_HEADER ||
  process.env.COOKIE_HEADER ||
  process.env.COOKIE;

(async () => {
  console.log(`\n🚀 API smoke starting against ${BASE_URL}`);
  if (cookieHeader) {
    console.log('   Using provided Cookie header');
  } else {
    console.log('   No authentication cookies supplied (expect 401 for protected routes)');
  }

  const { results, summary } = await runApiSmoke({
    baseUrl: BASE_URL,
    endpoints,
    cookieHeader,
    onEach: (result) => {
      if (result.skipped) {
        console.log(`- ⏭️  Skipping ${result.name}`);
        return;
      }
      const statusLabel = result.ok ? '✅' : '❌';
      console.log(
        `- ${statusLabel} ${result.method.padEnd(6)} ${result.url.replace(BASE_URL, '')} → ${result.status} (${result.ms}ms)`
      );
      if (!result.ok) {
        console.log(
          `    Expected: ${result.expected.join(', ')} | Body sample: ${result.bodySample}`
        );
      }
    },
  });

  console.log('\n📊 Summary');
  console.log(`   Passed : ${summary.passed}`);
  console.log(`   Failed : ${summary.failed}`);
  console.log(`   Skipped: ${summary.skipped}`);

  const reportPath = path.join(process.cwd(), 'test-results', 'api-smoke-results.json');
  writeReport({ baseUrl: BASE_URL, results, summary, outputPath: reportPath });
  console.log(`\n📝 Detailed report saved to test-results/api-smoke-results.json`);

  if (summary.failed > 0) {
    process.exitCode = 1;
  }
})();
