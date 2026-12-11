import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, BarChart3, Sparkles, Brain, ShieldCheck, Users, Target, TrendingUp } from 'lucide-react';

const features = [
  {
    icon: Brain,
    title: 'AI-Powered Insights',
    description: 'Get personalized feedback and study recommendations powered by advanced AI models.',
  },
  {
    icon: BarChart3,
    title: 'Academic Analytics',
    description: 'Track performance across subjects with detailed visualizations and trend analysis.',
  },
  {
    icon: Target,
    title: 'Intelligent Practice',
    description: 'Generate adaptive practice questions tailored to your weak areas and learning pace.',
  },
  {
    icon: TrendingUp,
    title: 'Progress Tracking',
    description: 'Monitor improvement over time with comprehensive dashboards and milestone tracking.',
  },
];

const stats = [
  { value: '94%', label: 'Student Satisfaction' },
  { value: '3.2x', label: 'Faster Improvement' },
  { value: '10K+', label: 'Questions Generated' },
  { value: '500+', label: 'Active Students' },
];

export default function Landing() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/75 backdrop-blur-lg">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/" className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-glow transition-transform group-hover:scale-105">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              EDU<span className="text-brand-600">VATE</span>
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:text-brand-600">
              Sign in
            </Link>
            <Link to="/register" className="btn-primary">Get started</Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 md:py-28">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand-600/10 via-transparent to-violet-600/10" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="container relative mx-auto px-4">
          <div className="mx-auto max-w-4xl text-center">
            <span className="badge mb-6 gap-1.5 border border-brand-200 bg-brand-50 text-brand-700">
              <Sparkles className="h-3.5 w-3.5" /> AI-powered academic analytics
            </span>
            <h1 className="mb-6 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-6xl">
              AI-Powered Student Performance
              <br />
              <span className="bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-transparent">
                Learning Analytics
              </span>
            </h1>
            <p className="mx-auto mb-10 max-w-2xl text-lg text-slate-600 md:text-xl">
              Transform raw assessment data into actionable insights. EDUVATE helps educators and students
              identify learning gaps, track progress, and accelerate academic growth through intelligent analytics.
            </p>
            <div className="mb-16 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link to="/register" className="btn-primary group px-8 py-4 text-lg">
                Get Started
                <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-8 py-4 text-lg font-semibold text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                Sign In
              </Link>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-slate-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-brand-500" /> Secure platform
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-brand-500" /> For schools &amp; universities
              </span>
              <span className="flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-brand-500" /> Built for education
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-y border-slate-100 bg-white py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((stat, i) => (
              <div key={i} className="text-center">
                <div className="mb-2 bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-3xl font-extrabold text-transparent md:text-4xl">{stat.value}</div>
                <div className="text-slate-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 md:py-28">
        <div className="container mx-auto px-4">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
              Everything You Need for Academic Success
            </h2>
            <p className="mx-auto max-w-2xl text-lg text-slate-600">
              Comprehensive tools designed for modern education — from AI feedback to detailed analytics.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, i) => (
              <Link
                key={i}
                to="/register"
                className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-glow"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-violet-50 text-brand-600 transition-colors group-hover:from-brand-600 group-hover:to-violet-600 group-hover:text-white">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-slate-900">{feature.title}</h3>
                <p className="text-slate-600">{feature.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative overflow-hidden bg-gradient-to-r from-brand-600 via-brand-700 to-violet-700 py-20 md:py-28">
        <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" />
        <div className="container relative mx-auto px-4 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-white md:text-4xl">
            Ready to See Your Data Come Alive?
          </h2>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-brand-100 md:text-xl">
            Join thousands of students and educators using EDUVATE to transform assessment data
            into academic growth.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-8 py-4 text-lg font-semibold text-brand-700 shadow-lg transition-transform hover:scale-[1.02]"
          >
            Get Started
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-white py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex items-center gap-2.5 font-extrabold text-lg text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-violet-600 text-white">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span>EDU<span className="text-brand-600">VATE</span></span>
            </div>
            <div className="flex items-center gap-6 text-sm text-slate-500">
              <span>Learning Analytics Platform</span>
              <span>© 2024 EDUVATE</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
