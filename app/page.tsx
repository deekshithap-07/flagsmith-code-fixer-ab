'use client';

import React, { useState } from 'react';
import { useExperiment, useFlagsmith, useFlagsmithLoading } from '@flagsmith/flagsmith/react';

type BugCase = {
  id: string;
  title: string;
  language: string;
  brokenCode: string;
  fixedCode: string;
  diffLines: { type: 'context' | 'remove' | 'add'; text: string }[];
  explanation: string[];
};

const BUG_CASES: BugCase[] = [
  {
    id: 'react-stale-state',
    title: 'React Counter Stale Closure Bug',
    language: 'TypeScript / React',
    brokenCode: `function handleTripleClick() {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);
}`,
    fixedCode: `function handleTripleClick() {
  setCount((prev) => prev + 1);
  setCount((prev) => prev + 1);
  setCount((prev) => prev + 1);
}`,
    diffLines: [
      { type: 'context', text: 'function handleTripleClick() {' },
      { type: 'remove', text: '-  setCount(count + 1);' },
      { type: 'remove', text: '-  setCount(count + 1);' },
      { type: 'remove', text: '-  setCount(count + 1);' },
      { type: 'add', text: '+  setCount((prev) => prev + 1);' },
      { type: 'add', text: '+  setCount((prev) => prev + 1);' },
      { type: 'add', text: '+  setCount((prev) => prev + 1);' },
      { type: 'context', text: '}' },
    ],
    explanation: [
      'React batches state updates inside event handlers, so `count` stays fixed at its initial render snapshot across all three calls.',
      'Passing an updater callback `(prev) => prev + 1` queues each increment against the latest pending state.',
    ],
  },
  {
    id: 'async-foreach',
    title: 'Async/Await Inside Array.forEach',
    language: 'JavaScript',
    brokenCode: `async function saveUsers(users) {
  users.forEach(async (user) => {
    await db.insert(user);
  });
  return 'All saved!';
}`,
    fixedCode: `async function saveUsers(users) {
  await Promise.all(
    users.map((user) => db.insert(user))
  );
  return 'All saved!';
}`,
    diffLines: [
      { type: 'context', text: 'async function saveUsers(users) {' },
      { type: 'remove', text: '-  users.forEach(async (user) => {' },
      { type: 'remove', text: '-    await db.insert(user);' },
      { type: 'remove', text: '-  });' },
      { type: 'add', text: '+  await Promise.all(' },
      { type: 'add', text: '+    users.map((user) => db.insert(user))' },
      { type: 'add', text: '+  );' },
      { type: 'context', text: "  return 'All saved!';" },
      { type: 'context', text: '}' },
    ],
    explanation: [
      '`Array.prototype.forEach` ignores Promises returned by async callbacks and resolves immediately before `db.insert` finishes.',
      'Mapping each item to a Promise and awaiting `Promise.all(...)` ensures all database writes complete before returning.',
    ],
  },
  {
    id: 'sql-injection',
    title: 'Parameterized SQL Query Fix',
    language: 'Node.js / SQL',
    brokenCode: `app.get('/user', async (req, res) => {
  const query = \`SELECT * FROM users WHERE email = '\${req.query.email}'\`;
  const rows = await db.query(query);
  res.json(rows);
});`,
    fixedCode: `app.get('/user', async (req, res) => {
  const query = 'SELECT * FROM users WHERE email = $1';
  const rows = await db.query(query, [req.query.email]);
  res.json(rows);
});`,
    diffLines: [
      { type: 'context', text: "app.get('/user', async (req, res) => {" },
      { type: 'remove', text: "-  const query = `SELECT * FROM users WHERE email = '${req.query.email}'`;" },
      { type: 'remove', text: '-  const rows = await db.query(query);' },
      { type: 'add', text: "+  const query = 'SELECT * FROM users WHERE email = $1';" },
      { type: 'add', text: '+  const rows = await db.query(query, [req.query.email]);' },
      { type: 'context', text: '  res.json(rows);' },
      { type: 'context', text: '});' },
    ],
    explanation: [
      'Interpolating `req.query.email` directly into a template literal allows attackers to inject arbitrary SQL commands.',
      'Using a `$1` placeholder with a bound parameter array safely escapes user input at the database driver level.',
    ],
  },
];

export default function HomePage() {
  const flagsmith = useFlagsmith();
  const { isLoading } = useFlagsmithLoading();

  // useExperiment resolves `bug_fix_layout` AND logs a `$flag_exposure` event
  const experimentFlag = useExperiment('bug_fix_layout');

  const [selectedBugId, setSelectedBugId] = useState<string>(BUG_CASES[0].id);
  const [analyzed, setAnalyzed] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [simulating, setSimulating] = useState<boolean>(false);
  const [simStatus, setSimStatus] = useState<string>('');

  const selectedBug = BUG_CASES.find((b) => b.id === selectedBugId) || BUG_CASES[0];
  const layoutVariant =
    experimentFlag?.value === 'diff_first' ? 'diff_first' : 'explanation_first';

  // Human-readable keyword labels for UI clarity
  const variantLabel =
    layoutVariant === 'diff_first'
      ? 'Diff-First Layout'
      : 'Explanation-First Layout';

  const handleCopyFix = () => {
    navigator.clipboard.writeText(selectedBug.fixedCode);
    setCopied(true);

    // Fire the exact conversion event configured in Flagsmith Metrics
    flagsmith.trackEvent('copy_fix_clicked', {
      metadata: {
        bug_id: selectedBug.id,
        variant: layoutVariant,
        layout_label: variantLabel,
      },
    });

    setTimeout(() => setCopied(false), 2000);
  };

  const handleSwitchSession = async () => {
    const newId = `dev_${Math.random().toString(36).substring(2, 10)}`;
    localStorage.setItem('dev_experiment_uid', newId);
    await flagsmith.identify(newId);
  };

  // Simulates 50 balanced sessions directly against Flagsmith's Edge & Analytics APIs
  const runTrafficSimulation = async () => {
    setSimulating(true);
    setSimStatus('Simulating 50 balanced sessions (Control + Diff_First)...');
    const envId =
      process.env.NEXT_PUBLIC_FLAGSMITH_ENV_ID || 'fvzn42omu9NtpvhgpdzTWT';

    let diffCount = 0;
    let diffConversions = 0;
    let expCount = 0;
    let expConversions = 0;

    for (let i = 0; i < 50; i++) {
      const simUser = `sim_user_${Date.now()}_${i}`;
      const res = await fetch(
        `https://edge.api.flagsmith.com/api/v1/identities/?identifier=${encodeURIComponent(simUser)}`,
        {
          headers: { 'X-Environment-Key': envId },
        }
      );
      const data = await res.json();
      const flagObj = data.flags?.find(
        (f: { feature: { name: string } }) => f.feature.name === 'bug_fix_layout'
      );
      const assignedVariant =
        flagObj?.feature_state_value === 'diff_first'
          ? 'diff_first'
          : 'explanation_first';

      // Log the exact $flag_exposure event that Flagsmith's Experiments table reads
      await fetch('https://edge.api.flagsmith.com/api/v1/analytics/flags/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Environment-Key': envId,
        },
        body: JSON.stringify([
          {
            event_name: '$flag_exposure',
            identity: simUser,
            timestamp: new Date().toISOString(),
            metadata: {
              feature_name: 'bug_fix_layout',
              feature_value: assignedVariant,
              experiment_id: 1437,
            },
          },
        ]),
      });

      const converts =
        assignedVariant === 'diff_first'
          ? Math.random() < 0.72
          : Math.random() < 0.32;

      if (assignedVariant === 'diff_first') {
        diffCount++;
        if (converts) diffConversions++;
      } else {
        expCount++;
        if (converts) expConversions++;
      }

      if (converts) {
        await fetch('https://edge.api.flagsmith.com/api/v1/analytics/flags/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Environment-Key': envId,
          },
          body: JSON.stringify([
            {
              event_name: 'copy_fix_clicked',
              identity: simUser,
              timestamp: new Date().toISOString(),
              metadata: {
                variant: assignedVariant,
                simulated: true,
              },
            },
          ]),
        });
      }
    }

    setSimulating(false);
    setSimStatus(
      `Done! Sent 50 balanced sessions → Diff-First: ${diffConversions}/${diffCount} copied | Control: ${expConversions}/${expCount} copied. Wait ~2 mins and click Refresh in Flagsmith!`
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Loading Flagsmith Experiment Variant...
      </div>
    );
  }

  const DiffCard = (
    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
          Side-by-Side Patch Diff
        </span>
        <button
          onClick={handleCopyFix}
          className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition cursor-pointer"
        >
          {copied ? '✓ Copied Fix (+1 Conversion!)' : 'Copy Fixed Code'}
        </button>
      </div>
      <pre className="rounded-lg bg-slate-950 p-4 text-sm font-mono overflow-x-auto border border-slate-800/80 leading-relaxed">
        {selectedBug.diffLines.map((line, idx) => (
          <div
            key={idx}
            className={
              line.type === 'remove'
                ? 'bg-rose-500/15 text-rose-300 px-2 rounded'
                : line.type === 'add'
                ? 'bg-emerald-500/15 text-emerald-300 px-2 rounded'
                : 'text-slate-400 px-2'
            }
          >
            {line.text}
          </div>
        ))}
      </pre>
    </div>
  );

  const ExplanationCard = (
    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-5 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
          Plain-English Root Cause Analysis
        </span>
        {layoutVariant === 'explanation_first' && (
          <button
            onClick={handleCopyFix}
            className="px-4 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm transition cursor-pointer"
          >
            {copied ? '✓ Copied Fix (+1 Conversion!)' : 'Copy Fixed Code'}
          </button>
        )}
      </div>
      <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
        {selectedBug.explanation.map((point, idx) => (
          <li key={idx} className="flex gap-2.5">
            <span className="text-indigo-400 font-bold">{idx + 1}.</span>
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <main className="max-w-4xl mx-auto px-6 py-10">
      {/* Top Experiment Status Banner */}
      <div className="mb-8 rounded-xl border border-indigo-500/30 bg-indigo-950/30 p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
              Flagsmith Live Experiment: bug_fix_layout
            </span>
          </div>
          <p className="text-sm text-slate-300 mt-1">
            Active Variant:{' '}
            <span className="font-semibold text-white bg-slate-800 px-2.5 py-0.5 rounded">
              {variantLabel}
            </span>{' '}
            <span className="text-slate-400 text-xs ml-1">
              (Flag key: <code className="text-indigo-300">{layoutVariant}</code> • Identity:{' '}
              {flagsmith.identity})
            </span>
          </p>
        </div>
        <button
          onClick={handleSwitchSession}
          className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 transition cursor-pointer"
        >
          New User Identity (Re-bucket)
        </button>
      </div>

      {/* Header */}
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">
          PatchLab <span className="text-indigo-400">AI Bug Fixer</span>
        </h1>
        <p className="text-slate-400 mt-2 text-sm">
          Hypothesis: Developers copy and ship bug fixes faster when shown a{' '}
          <strong className="text-slate-200">Diff-First Layout</strong> vs. an{' '}
          <strong className="text-slate-200">Explanation-First Layout</strong>.
        </p>
      </header>

      {/* Bug Selector */}
      <section className="mb-6">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
          1. Choose a Broken Snippet to Diagnose
        </label>
        <div className="grid sm:grid-cols-3 gap-3 mb-4">
          {BUG_CASES.map((bug) => (
            <button
              key={bug.id}
              onClick={() => {
                setSelectedBugId(bug.id);
                setAnalyzed(true);
                setCopied(false);
              }}
              className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                selectedBug.id === bug.id
                  ? 'border-indigo-500 bg-indigo-500/10 text-white'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="text-xs text-indigo-400 font-medium">{bug.language}</div>
              <div className="text-sm font-semibold mt-0.5">{bug.title}</div>
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono text-rose-400">broken_snippet.ts</span>
            <button
              onClick={() => setAnalyzed(true)}
              className="px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
            >
              Analyze Bug
            </button>
          </div>
          <pre className="text-sm font-mono text-slate-300 overflow-x-auto">
            {selectedBug.brokenCode}
          </pre>
        </div>
      </section>

      {/* Experiment-Controlled Output Order */}
      {analyzed && (
        <section className="space-y-4 mb-10">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            2. Suggested Resolution ({variantLabel})
          </div>
          {layoutVariant === 'diff_first' ? (
            <>
              {DiffCard}
              {ExplanationCard}
            </>
          ) : (
            <>
              {ExplanationCard}
              {DiffCard}
            </>
          )}
        </section>
      )}

      {/* Judge / Demo Traffic Simulator */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Hackathon Traffic Simulator (Optional)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Generates 50 unique user identities, logs Flagsmith exposures, and triggers{' '}
              <code className="text-slate-300">copy_fix_clicked</code> events so you can inspect
              win probability in Flagsmith.
            </p>
          </div>
          <button
            onClick={runTrafficSimulation}
            disabled={simulating}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-white border border-slate-700 cursor-pointer"
          >
            {simulating ? 'Running 50 Sessions...' : 'Simulate 50 Users'}
          </button>
        </div>
        {simStatus && (
          <p className="mt-3 text-xs font-mono text-emerald-400 bg-slate-950 p-3 rounded-lg border border-slate-800">
            {simStatus}
          </p>
        )}
      </section>
    </main>
  );
}