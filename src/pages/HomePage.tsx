import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  Camera,
  CheckCircle2,
  FileSearch,
  Lock,
  MapPin,
  Moon,
  Radar,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useFindIt } from '../context/FindItContext';
import { HERO_IMAGE_URL } from '../data/demoData';
import { ItemVisual } from '../components/ItemVisual';

export const HomePage: React.FC = () => {
  const {
    theme,
    toggleTheme,
    setActivePage,
    items,
    matches,
    agents,
    runAiDetectiveDemo,
    geminiAvailable,
  } = useFindIt();

  const recoveredSamples = items
    .filter((i) => i.reportType === 'lost')
    .slice(0, 4);

  const agentIcons = [Camera, FileSearch, MapPin, Radar, Lock, ShieldCheck];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060B18] dark:text-slate-100 detective-grid-bg transition-colors duration-200">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 dark:border-slate-800/80 dark:bg-[#060B18]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => setActivePage('home')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            FindIt AI
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#how-it-works" className="hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#features" className="hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0">
              AI Features
            </a>
            <a href="#six-agents" className="hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0">
              Six Agents
            </a>
            <a href="#recoveries" className="hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0">
              Recoveries
            </a>
            <button
              type="button"
              onClick={() => setActivePage('dashboard')}
              className="hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              Dashboard
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActivePage('ai-detective')}
              className="rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 dark:to-cyan-500 px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
            >
              Explore AI Detective
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/70">
          <div
            className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full opacity-15 dark:opacity-25 blur-3xl"
            style={{ background: 'radial-gradient(circle, #3B82F6 0%, #4C1D95 60%, transparent 100%)' }}
          />
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-6 py-16 lg:grid-cols-12 lg:py-22">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="flex flex-col justify-center lg:col-span-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
                  Lost Something? Let AI Find It. · {geminiAvailable ? 'Live Vision Connected' : 'Interactive Demo Mode'}
                </p>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3.5 w-3.5 text-amber-400" />
                      Light Mode
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 text-blue-600" />
                      Dark Mode
                    </>
                  )}
                </button>
              </div>
              <h1
                className="mt-4 font-display font-bold tracking-tight text-slate-900 dark:text-white"
                style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.75rem)', lineHeight: 1.08, textWrap: 'balance' }}
              >
                Every Lost Item Has a Way Home.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                An intelligent AI detective that finds your lost belongings through image recognition, smart matching, and autonomous AI agents.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActivePage('report-lost')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
                >
                  Report Lost Item
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('report-found')}
                  className="inline-flex items-center gap-2 rounded-lg border border-cyan-300 bg-cyan-50 px-5 py-3 text-sm font-semibold text-cyan-900 transition-colors hover:bg-cyan-100 dark:border-cyan-500/40 dark:bg-cyan-950/30 dark:text-cyan-200 dark:hover:bg-cyan-900/40 whitespace-nowrap shrink-0"
                >
                  Report Found Item
                </button>
                <button
                  type="button"
                  onClick={runAiDetectiveDemo}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:text-white whitespace-nowrap shrink-0"
                >
                  <Bot className="h-4 w-4 text-cyan-700 dark:text-cyan-400" />
                  Run AI Detective Demo
                </button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-2xl dark:border-cyan-500/25">
                <img
                  src={HERO_IMAGE_URL}
                  alt="FindIt AI campus investigation command center"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B18] via-[#060B18]/30 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-[#080F22]/90 px-4 py-3 backdrop-blur-md">
                  <div>
                    <p className="text-xs text-cyan-300">Active Campus Investigation Grid</p>
                    <p className="text-sm font-semibold text-white">
                      {items.length} Indexed Reports · {matches.length} Candidate Matches
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePage('find-item')}
                    className="rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-medium text-cyan-200 transition-colors hover:bg-slate-700"
                  >
                    Inspect Matches
                  </button>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Full-width KPI strip below hero */}
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-6 pb-12 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/50">
              <p className="text-xs text-slate-600 dark:text-slate-400">Indexed Belongings</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{items.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/50">
              <p className="text-xs text-slate-600 dark:text-slate-400">Weighted Signals</p>
              <p className="mt-1 font-mono text-2xl font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">7 Factors</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/50">
              <p className="text-xs text-slate-600 dark:text-slate-400">Autonomous Agents</p>
              <p className="mt-1 font-mono text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">6 Active</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/50">
              <p className="text-xs text-slate-600 dark:text-slate-400">Verification Security</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">Human-Gated</p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">Investigation Workflow</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">How It Works</h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              Every lost or found submission flows through visual feature extraction, spatial proximity scoring, and private ownership verification before any handover occurs.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: '01.',
                title: 'Upload Report & Photo',
                desc: 'Submit a lost or found item with photograph, campus zone, and hidden ownership traits.',
              },
              {
                num: '02.',
                title: 'Visual & Text Intelligence',
                desc: 'Image Detective and Description Analyst extract colours, materials, brand cues, and conflicts.',
              },
              {
                num: '03.',
                title: 'Weighted Confidence Match',
                desc: 'Seven configurable signals rank candidate pairs from 0 to 100 with transparent explanations.',
              },
              {
                num: '04.',
                title: 'Zero-Leak Verification',
                desc: 'Private challenge questions verify true ownership prior to Administrator desk release.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition-colors hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-900/55 dark:hover:border-cyan-500/35"
              >
                <p className="font-mono text-sm font-semibold text-cyan-700 dark:text-cyan-400">{step.num}</p>
                <h3 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* AI-Powered Features */}
        <section id="features" className="border-y border-slate-200 bg-slate-100/75 py-16 dark:border-slate-800/80 dark:bg-[#080F22]/70">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">Core Architecture</p>
                <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">AI-Powered Features</h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('dashboard')}
                className="text-sm font-medium text-cyan-700 hover:text-cyan-800 dark:text-cyan-300 dark:hover:text-cyan-200"
              >
                Open Live Dashboard →
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 lg:col-span-2">
                <div className="flex items-center gap-3 text-cyan-700 dark:text-cyan-400">
                  <Radar className="h-5 w-5" />
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    Explainable 7-Factor Weighted Matching Engine
                  </h3>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  Confidence scores never operate as a black box. Inspect exact percentages across Image Similarity (30%), Description (20%), Category (15%), Colour (10%), Campus Proximity (10%), Date &amp; Time (10%), and Brand/Model (5%).
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ['Image Match', '30%'],
                    ['Description', '20%'],
                    ['Category', '15%'],
                    ['Location + Time', '20%'],
                  ].map(([label, weight]) => (
                    <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                      <p className="text-xs text-slate-600 dark:text-slate-400">{label}</p>
                      <p className="mt-1 font-mono text-base font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">{weight}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center gap-3 text-blue-600 dark:text-blue-400">
                  <Lock className="h-5 w-5" />
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    Protected Ownership Gate
                  </h3>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  High similarity never auto-grants ownership. Secret markings, receipts, and serial suffixes are held privately to generate anti-fraud questions reviewed by Campus Administrators.
                </p>
                <button
                  type="button"
                  onClick={() => setActivePage('campus-map')}
                  className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-cyan-700 hover:text-cyan-800 dark:text-cyan-300 dark:hover:text-cyan-200"
                >
                  Explore Interactive Campus Map →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Meet the Six AI Agents */}
        <section id="six-agents" className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">Collaborative Multi-Agent System</p>
              <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">Meet the Six AI Agents</h2>
            </div>
            <button
              type="button"
              onClick={runAiDetectiveDemo}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <Sparkles className="h-4 w-4" />
              Run AI Detective Demo
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {agents.map((agent, index) => {
              const Icon = agentIcons[index] || Bot;
              return (
                <div
                  key={agent.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-blue-500/40"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-500/25 dark:bg-blue-950/60 dark:text-cyan-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{agent.mode}</span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-white">{agent.name}</h3>
                  <p className="text-xs text-cyan-700 dark:text-cyan-400">{agent.roleTitle}</p>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{agent.latestActivity}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Successful Recoveries */}
        <section id="recoveries" className="border-y border-slate-200 bg-slate-100/75 py-16 dark:border-slate-800/80 dark:bg-[#080F22]/70">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">Campus Case Archive</p>
                <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
                  Recent Investigations &amp; Recoveries
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('recovery-tracking')}
                className="text-sm font-medium text-cyan-700 hover:text-cyan-800 dark:text-cyan-300 dark:hover:text-cyan-200"
              >
                Track All Cases →
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {recoveredSamples.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setActivePage('find-item')}
                  className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-colors hover:border-cyan-400 dark:border-slate-800 dark:bg-slate-900/65 dark:hover:border-cyan-500/40"
                >
                  <ItemVisual
                    imageUrl={item.imageUrl}
                    title={item.title}
                    category={item.category}
                    color={item.color}
                    className="h-44 w-full"
                  />
                  <div className="p-4">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.category} · {item.date}
                    </p>
                    <h3 className="mt-1 truncate font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 truncate text-xs text-cyan-700 dark:text-cyan-300">
                      {item.locationName} · {item.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why FindIt AI? */}
        <section className="mx-auto max-w-7xl px-6 py-16">
          <div className="grid grid-cols-1 gap-8 rounded-2xl border border-blue-200 bg-gradient-to-br from-white via-blue-50/70 to-cyan-50/70 p-8 shadow-sm dark:border-cyan-500/20 dark:from-[#0B1328] dark:via-[#101836] dark:to-[#19123B] lg:grid-cols-12 lg:p-10">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">Why FindIt AI?</p>
              <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
                Built for Real Campus Accountability, Not Just Keyword Search.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Traditional lost-and-found boards leak item details, invite false claims, and bury reports in spreadsheets. FindIt AI separates public discovery from confidential verification while coordinating six specialized agents end to end.
              </p>
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  'Private hidden-detail verification questions',
                  'Server-side Vision & NLP analysis with DEMO fallback',
                  'Geospatial Leaflet campus zone clustering',
                  'Administrator audit queue & handover tracking',
                ].map((point) => (
                  <div key={point} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-400" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-center gap-3 lg:col-span-5 lg:items-end">
              <button
                type="button"
                onClick={() => setActivePage('dashboard')}
                className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 dark:to-cyan-500 px-6 py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 lg:w-auto"
              >
                Launch Command Center
              </button>
              <button
                type="button"
                onClick={() => setActivePage('report-lost')}
                className="w-full rounded-lg border border-slate-300 bg-white px-6 py-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:text-white lg:w-auto"
              >
                Submit a Lost Item Report
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-10 dark:border-slate-800/80 dark:bg-[#050914]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-base font-bold text-slate-900 dark:text-white">FindIt AI</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              The Lost &amp; Found Detective · Northbridge Campus Demonstration Platform
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
            <button type="button" onClick={() => setActivePage('dashboard')} className="hover:text-slate-900 dark:hover:text-white">
              Dashboard
            </button>
            <button type="button" onClick={() => setActivePage('find-item')} className="hover:text-slate-900 dark:hover:text-white">
              Find My Item
            </button>
            <button type="button" onClick={() => setActivePage('campus-map')} className="hover:text-slate-900 dark:hover:text-white">
              Campus Map
            </button>
            <button type="button" onClick={() => setActivePage('admin-panel')} className="hover:text-slate-900 dark:hover:text-white">
              Admin Panel
            </button>
            <button type="button" onClick={toggleTheme} className="hover:text-slate-900 dark:hover:text-white">
              {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
