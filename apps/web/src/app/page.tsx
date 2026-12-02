
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleCheck,
  FileSearch,
  Fingerprint,
  Radar,
  ShieldCheck,
  Sparkles,
  Target,
  Workflow,
  Zap,
} from "lucide-react";

import { Brand } from "@/components/brand";

const features = [
  {
    number: "01",
    icon: Radar,
    title: "Discover opportunities",
    description:
      "Find opportunities from supported job sources without spending hours moving between job boards.",
  },
  {
    number: "02",
    icon: Target,
    title: "Understand your fit",
    description:
      "Evaluate opportunities against your skills, experience, preferred roles and career direction.",
  },
  {
    number: "03",
    icon: ShieldCheck,
    title: "Make informed decisions",
    description:
      "Review job sources and application links before deciding where to invest your time.",
  },
  {
    number: "04",
    icon: Workflow,
    title: "Manage your applications",
    description:
      "Keep track of opportunities and application progress in one organised workspace.",
  },
];

const steps = [
  {
    number: "01",
    title: "Build your profile",
    description:
      "Tell JobPilot about your experience, skills, target roles and preferred locations.",
  },
  {
    number: "02",
    title: "Discover your matches",
    description:
      "Let the platform identify opportunities that align with your career profile.",
  },
  {
    number: "03",
    title: "Take control",
    description:
      "Review opportunities, prepare your applications and track your progress.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#080D19] text-white">
      <header className="relative z-20 border-b border-white/[0.08]">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Brand />

          <nav className="hidden items-center gap-9 md:flex">
            <a href="#how-it-works" className="text-sm text-slate-400 transition hover:text-white">
              How it works
            </a>
            <a href="#features" className="text-sm text-slate-400 transition hover:text-white">
              Features
            </a>
            <a href="#about" className="text-sm text-slate-400 transition hover:text-white">
              About
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden px-3 py-2 text-sm font-medium text-slate-300 transition hover:text-white sm:block"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-400"
            >
              Get started
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-48 -top-48 h-[600px] w-[600px] rounded-full bg-blue-600/[0.13] blur-[130px]" />
          <div className="absolute -left-48 top-72 h-[500px] w-[500px] rounded-full bg-indigo-600/[0.10] blur-[130px]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 pb-24 pt-24 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-32 lg:pt-32">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/[0.08] px-3.5 py-2 text-xs font-medium tracking-wide text-blue-300">
              <Sparkles size={14} />
              YOUR CAREER, INTELLIGENTLY ORGANISED
            </div>

            <h1 className="mt-8 max-w-2xl text-5xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-6xl lg:text-[68px]">
              Stop searching.
              <span className="mt-2 block bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
                Start moving forward.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              Your career deserves more than endless job-board scrolling.
              JobPilot brings job discovery, intelligent matching and
              application tracking into one focused workspace.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-3 rounded-xl bg-blue-500 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-400"
              >
                Build your career profile
                <ArrowRight size={17} />
              </Link>

              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] px-6 py-4 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08]"
              >
                Sign in to JobPilot
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-slate-500">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400" />
                One organised workspace
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400" />
                Profile-based matching
              </span>
            </div>
          </div>

          {/* Illustrative product preview */}
          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="absolute -inset-8 rounded-full bg-blue-500/[0.12] blur-[90px]" />

            <div className="relative rounded-2xl border border-white/10 bg-[#101827] p-3 shadow-2xl shadow-black/40 sm:p-5">
              <div className="flex items-center justify-between border-b border-white/[0.08] px-2 pb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
                    <BriefcaseBusiness size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Your workspace</p>
                    <p className="text-[10px] text-slate-500">JOBPILOT DASHBOARD PREVIEW</p>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.08] px-2.5 py-1 text-[10px] font-medium text-emerald-300">
                  Preview
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 py-5">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <p className="text-xs text-slate-500">Career profile</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Fingerprint size={17} className="text-blue-400" />
                    <span className="text-sm font-semibold text-white">Your profile</span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">Skills and experience</p>
                </div>

                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <p className="text-xs text-slate-500">Job discovery</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Radar size={17} className="text-indigo-400" />
                    <span className="text-sm font-semibold text-white">Opportunity feed</span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">Supported job sources</p>
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-[#0B1220] p-4">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">Opportunity overview</p>
                    <p className="mt-1 text-xs text-slate-500">Illustrative interface</p>
                  </div>
                  <FileSearch size={19} className="text-blue-400" />
                </div>

                <div className="space-y-3">
                  {[
                    ["Software Engineer", "Technology", "Review opportunity"],
                    ["Data Engineer", "Data & Analytics", "Review opportunity"],
                    ["AI Product Engineer", "Artificial Intelligence", "Review opportunity"],
                  ].map(([role, category, action]) => (
                    <div key={role} className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.025] p-3">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-200">{role}</p>
                        <p className="mt-1 text-[10px] text-slate-500">{category}</p>
                      </div>
                      <span className="shrink-0 text-[10px] text-blue-300">{action}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 px-1 text-[10px] text-slate-500">
                <Zap size={13} className="text-blue-400" />
                An organised view of your career search
              </div>
            </div>

            <div className="absolute -bottom-6 -left-5 hidden items-center gap-3 rounded-xl border border-white/10 bg-[#172235] px-4 py-3 shadow-xl sm:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400">
                <Check size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">Stay organised</p>
                <p className="mt-1 text-[10px] text-slate-400">Your search in one place</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-y border-white/[0.07] bg-[#0C1422]">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">
              The JobPilot advantage
            </p>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Everything your job search needs. In one place.
            </h2>
            <p className="mt-5 text-base leading-7 text-slate-400">
              Less switching between platforms. More clarity about the
              opportunities worth your attention.
            </p>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.number} className="group rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 transition hover:-translate-y-1 hover:border-blue-400/30 hover:bg-white/[0.045]">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                      <Icon size={21} />
                    </div>
                    <span className="text-xs font-medium text-slate-600">{feature.number}</span>
                  </div>
                  <h3 className="mt-7 text-base font-semibold text-white">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-400">{feature.description}</p>
                  <div className="mt-6 flex items-center gap-2 text-xs font-medium text-blue-400 opacity-80 transition group-hover:opacity-100">
                    Built into your workflow
                    <ChevronRight size={14} />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Process */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">
            A smarter workflow
          </p>
          <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Your next move starts here.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
            A straightforward process that gives you more control over your
            job search.
          </p>
        </div>

        <div className="mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map((step) => (
            <div key={step.number} className="relative text-center md:text-left">
              <span className="text-sm font-semibold tracking-widest text-blue-400">{step.number}</span>
              <div className="my-5 h-px w-full bg-gradient-to-r from-blue-400/60 to-white/[0.06]" />
              <h3 className="text-lg font-semibold text-white">{step.title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-400">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About / CTA */}
      <section id="about" className="px-5 pb-24 sm:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border border-blue-400/20 bg-gradient-to-br from-[#142746] via-[#101D34] to-[#101827] px-7 py-16 text-center sm:px-14 sm:py-20">
          <div className="pointer-events-none absolute -right-20 -top-40 h-96 w-96 rounded-full bg-blue-500/20 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-indigo-500/10 blur-[90px]" />

          <div className="relative">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-300/20 bg-blue-400/10 text-blue-300">
              <Sparkles size={23} />
            </div>
            <h2 className="mx-auto mt-7 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Make your next career move count.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
              Build your profile, organise your opportunities and take a more
              intentional approach to your career.
            </p>
            <Link href="/register" className="mt-9 inline-flex items-center gap-3 rounded-xl bg-blue-500 px-6 py-4 text-sm font-semibold text-white transition hover:bg-blue-400">
              Get started with JobPilot
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.08]">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Brand />
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} JobPilot. Built to make career progress more intentional.
          </p>
          <div className="flex items-center gap-5 text-xs text-slate-400">
            <Link href="/login" className="transition hover:text-white">Sign in</Link>
            <Link href="/register" className="transition hover:text-white">Create account</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
