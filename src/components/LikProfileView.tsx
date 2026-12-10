import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe,
  GraduationCap,
  Instagram,
  Layers,
  Lightbulb,
  MapPin,
  Rocket,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  LIK_ABOUT_DATA,
  LIK_CONTACT_DATA,
  LIK_HERO_DATA,
  LIK_SERVICES,
  LIK_TENANT_FLOW,
  LIK_VISION_DATA,
} from '../data/likProfileData';

interface LikProfileSectionsProps {
  onRegisterIncubation?: () => void;
  onExploreCendekiaHub?: () => void;
}

const SERVICE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  incubator: Rocket,
  grant: Award,
  mbkm: GraduationCap,
  umkm: Briefcase,
};

const GOAL_ICONS = [TrendingUp, Users, Globe, Building2];

export const LikProfileSections: React.FC<LikProfileSectionsProps> = ({
  onRegisterIncubation,
  onExploreCendekiaHub,
}) => {
  return (
    <>
      {/* Tentang Kami & Statistik */}
      <section id="profil-lik" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-[#084C61] text-xs font-extrabold uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5 text-[#0FA3B1]" />
              <span>{LIK_ABOUT_DATA.subtitle}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {LIK_ABOUT_DATA.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {LIK_ABOUT_DATA.description}
            </p>
            {(onRegisterIncubation || onExploreCendekiaHub) && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {onRegisterIncubation && (
                  <button
                    type="button"
                    onClick={onRegisterIncubation}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-5 py-2.5 text-xs font-bold text-white hover:brightness-105 transition-all shadow-sm"
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    Daftar Inkubasi Bisnis
                  </button>
                )}
                {onExploreCendekiaHub && (
                  <button
                    type="button"
                    onClick={onExploreCendekiaHub}
                    className="inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-5 py-2.5 text-xs font-bold text-[#084C61] hover:bg-cyan-100 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#0FA3B1]" />
                    Akses LIK Academy (By HIPMI PT ITG)
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 gap-3.5">
            {LIK_ABOUT_DATA.stats.map((stat, idx) => (
              <div
                key={stat.label}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex items-start gap-4 hover:border-indigo-200 transition-colors"
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 font-extrabold text-sm ${
                    idx === 0
                      ? 'bg-indigo-50 text-[#1e3078] border border-indigo-100'
                      : idx === 1
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        : 'bg-slate-100 text-slate-800 border border-slate-200'
                  }`}
                >
                  {idx === 2 ? <Users className="w-5 h-5" /> : stat.value}
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-slate-900 leading-snug">
                    {idx === 2 ? `${stat.value}` : `${stat.value} ${stat.label}`}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">{stat.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Visi & Sasaran Strategis */}
      <section id="visi-sasaran" className="bg-white border-y border-teal-100">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 space-y-8">
          <div className="rounded-3xl bg-gradient-to-br from-[#064E63] via-[#0B7285] to-[#0FA3B1] text-white p-6 sm:p-8 lg:p-10 shadow-md relative overflow-hidden">
            <div className="max-w-4xl space-y-3 relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE066] text-[#064E63] text-xs font-extrabold">
                <Compass className="w-3.5 h-3.5" />
                <span>{LIK_VISION_DATA.visionLabel}</span>
              </div>
              <blockquote className="text-lg sm:text-xl lg:text-2xl font-bold leading-relaxed tracking-tight text-white">
                &ldquo;{LIK_VISION_DATA.visionQuote}&rdquo;
              </blockquote>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B7285]">
                  Arah Pengembangan
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  {LIK_VISION_DATA.goalsTitle}
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {LIK_VISION_DATA.goals.map((goal, idx) => {
                const Icon = GOAL_ICONS[idx % GOAL_ICONS.length];
                return (
                  <article
                    key={goal.num}
                    className="bg-[#F3FAFB] border border-teal-100 rounded-3xl p-5 space-y-3 hover:bg-white hover:shadow-md hover:border-[#0FA3B1] transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-extrabold text-[#084C61] bg-white border border-cyan-200 px-2.5 py-0.5 rounded-full">
                        {goal.num}
                      </span>
                      <Icon className="w-4 h-4 text-[#0FA3B1]" />
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-900 leading-snug">{goal.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{goal.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Layanan & Program Unggulan */}
      <section id="layanan-program" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Layanan &amp; Program Unggulan
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Ekosistem Pembinaan Inovasi &amp; Wirausaha Terpadu
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Program pendampingan terstruktur untuk mahasiswa, dosen, dan pelaku UMKM di Garut dari tahap ide hingga komersialisasi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {LIK_SERVICES.map((svc) => {
            const Icon = SERVICE_ICONS[svc.id] || Sparkles;
            return (
              <article
                key={svc.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3.5 hover:border-emerald-300 hover:shadow-xs transition-all"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#1e3078] border border-indigo-100 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                    {svc.badge}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">{svc.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{svc.desc}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Alur Pendaftaran Tenant / Program */}
      <section id="alur-pendaftaran" className="bg-white border-y border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1e3078]">
                Alur Pendaftaran Tenant
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                4 Tahap Inkubasi Menuju Bisnis Rintisan Mandiri
              </h2>
            </div>
            {onRegisterIncubation && (
              <button
                type="button"
                onClick={onRegisterIncubation}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-xs whitespace-nowrap shrink-0"
              >
                Ajukan Pendaftaran Tenant
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {LIK_TENANT_FLOW.map((item) => (
              <div
                key={item.step}
                className="relative bg-slate-50/70 border border-slate-200 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-lg bg-[#1e3078] text-white font-mono text-xs font-bold flex items-center justify-center">
                    {item.step}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

interface LikProfileViewProps {
  onOpenCendekiaCourses: () => void;
  onPreviewPublicWeb?: () => void;
}

export const LikProfileView: React.FC<LikProfileViewProps> = ({
  onOpenCendekiaCourses,
  onPreviewPublicWeb,
}) => {
  return (
    <div className="space-y-6">
      {/* Top Institutional Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <img
              src="/assets/logo-lik-itg.png"
              alt="Logo Lembaga Inovasi dan Kewirausahaan Institut Teknologi Garut"
              className="h-11 sm:h-12 w-auto object-contain"
            />
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-[#1e3078] text-xs font-semibold">
              <Lightbulb className="w-3.5 h-3.5 text-emerald-600" />
              <span>Profil Resmi &amp; Kolaborasi LIK Academy by HIPMI PT ITG</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              {LIK_HERO_DATA.headline}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">{LIK_HERO_DATA.subheadline}</p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenCendekiaCourses}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-xs whitespace-nowrap"
            >
              <Layers className="w-4 h-4" />
              Masuk Kelas LIK Academy
            </button>
            {onPreviewPublicWeb && (
              <button
                type="button"
                onClick={onPreviewPublicWeb}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Globe className="w-4 h-4 text-[#1e3078]" />
                Lihat Beranda Publik LIK ITG
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Reused LIK Profile Sections wrapped cleanly */}
      <div className="-mx-4 sm:-mx-8 bg-slate-50/50 rounded-2xl overflow-hidden border border-slate-200/60">
        <LikProfileSections
          onRegisterIncubation={onOpenCendekiaCourses}
          onExploreCendekiaHub={onOpenCendekiaCourses}
        />
      </div>

      {/* Kontak Resmi Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#1e3078]">Kontak Resmi</p>
          <h2 className="text-lg font-bold text-slate-900">{LIK_CONTACT_DATA.institutionName}</h2>
          <p className="text-xs sm:text-sm text-slate-600 flex items-start gap-2 leading-relaxed">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{LIK_CONTACT_DATA.address}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3 md:justify-end">
          <a
            href={LIK_CONTACT_DATA.likWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-white hover:border-indigo-300 transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-[#1e3078]" />
            {LIK_CONTACT_DATA.likWebsiteLabel}
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
          <a
            href={LIK_CONTACT_DATA.campusWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-white hover:border-indigo-300 transition-colors"
          >
            <Target className="w-3.5 h-3.5 text-emerald-600" />
            {LIK_CONTACT_DATA.campusWebsiteLabel}
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
          <a
            href={LIK_CONTACT_DATA.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-white hover:border-pink-300 transition-colors"
          >
            <Instagram className="w-3.5 h-3.5 text-pink-600" />
            {LIK_CONTACT_DATA.instagramHandle}
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
        </div>
      </div>
    </div>
  );
};
