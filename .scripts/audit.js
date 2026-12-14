#!/usr/bin/env node

// Dependency audit that works on this machine and in CI.
//
// `npm audit` reads the registry configured in `.npmrc` / `~/.npmrc`. That
// registry here is a mirror which does not implement the advisories API
// (`NOT_IMPLEMENTED /-/npm/v1/security/*`), so a plain `npm audit` fails with
// an error instead of a verdict, and "no vulnerabilities" can never be
// observed locally. This script pins the public registry and then separates
// the two questions that matter for a published library:
//
//   1. Production dependencies ship to consumers, so they must be clean.
//      Any advisory there fails the build.
//   2. devDependencies never reach a consumer's node_modules. Advisories there
//      are reported, with the chain that causes them, but do not fail: the
//      remaining ones all trace to enzyme, which has no drop-in replacement.
//      Gating them would turn CI red for a risk consumers cannot be exposed
//      to, and a red build that everyone ignores is worse than a warning.
//
// A registry failure exits non-zero: "could not check" must never read as
// "clean".

const { execFileSync } = require('child_process');
const path = require('path');

const root = path.join(__dirname, '..');
const registry = 'https://registry.npmjs.org';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const audit = (extraArgs) => {
  const args = ['audit', '--json', `--registry=${registry}`, ...extraArgs];
  let stdout;
  let stderr = '';
  try {
    stdout = execFileSync(npm, args, { cwd: root, encoding: 'utf8' });
  } catch (error) {
    // npm exits 1 when it found vulnerabilities, and also when the endpoint
    // itself failed; both put JSON on stdout, so the report decides which.
    stdout = error.stdout || '';
    stderr = (error.stderr || '').trim();
    if (!stdout.trim().startsWith('{')) {
      return { ok: false, error: stderr || error.message || '' };
    }
  }

  let report;
  try {
    report = JSON.parse(stdout);
  } catch {
    return { ok: false, error: stdout.trim() || 'npm audit returned no output' };
  }

  // A registry that does not implement the advisories API answers with
  // `{ "error": { ... } }` instead of a report. Never read that as "clean".
  if (!report || !report.metadata || !report.metadata.vulnerabilities) {
    const reported = report && report.error ? [report.error.summary, report.error.detail] : [];
    const message = [...reported, stderr].filter(Boolean).join('\n');
    return { ok: false, error: message || 'npm audit returned an unexpected response' };
  }

  return { ok: true, report };
};

// "1 advisory" / "6 advisories"
const plural = (count, singular, pluralForm) =>
  `${count} ${count === 1 ? singular : pluralForm}`;

const counts = (report) => report.metadata.vulnerabilities;

// A dependency that has no advisory of its own carries the chain in `via`
// (the packages that pull it in); the one that does carries the advisory
// titles and the range of versions the advisory covers.
const describe = (report, names) =>
  Object.entries(report.vulnerabilities || {})
    .filter(([name]) => !names || names.has(name))
    .map(([name, vuln]) => {
      const range = vuln.range ? `, ${vuln.range}` : '';
      const chain = vuln.via.filter((via) => typeof via === 'string');
      const advisories = vuln.via
        .filter((via) => typeof via === 'object')
        .map((via) => `\n     ${via.title}`);
      const via = chain.length ? `\n     via ${chain.join(', ')}` : '';
      return `   - ${name} (${vuln.severity}${range})${advisories.join('')}${via}`;
    })
    .join('\n');

console.log(`=> Auditing dependencies against ${registry}`);

const production = audit(['--omit=dev']);
if (!production.ok) {
  console.error('error: could not audit production dependencies');
  console.error(production.error);
  process.exit(1);
}

const prodCounts = counts(production.report);
console.log(`   production: ${plural(prodCounts.total, 'vulnerability', 'vulnerabilities')}`);

const all = audit([]);
if (!all.ok) {
  console.error('error: could not audit dev dependencies');
  console.error(all.error);
  process.exit(1);
}

const allCounts = counts(all.report);
const devOnly = Math.max(allCounts.total - prodCounts.total, 0);

if (devOnly > 0) {
  // Name only the advisories the production audit did not report, so a
  // production vulnerability is never listed as a dev-only one.
  const prodNames = new Set(Object.keys(production.report.vulnerabilities || {}));
  const devNames = new Set(
    Object.keys(all.report.vulnerabilities || {}).filter((name) => !prodNames.has(name))
  );
  console.warn(`warn: ${plural(devOnly, 'dev-only advisory', 'dev-only advisories')}`);
  const details = describe(all.report, devNames);
  if (details) console.warn(details);
  console.warn('   These are devDependencies: they are not installed by consumers.');
}

if (prodCounts.total > 0) {
  console.error(`error: ${plural(prodCounts.total, 'production vulnerability', 'production vulnerabilities')}`);
  console.error(describe(production.report));
  process.exit(1);
}

console.log('=> production dependencies are clean');
