import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowRight, Leaf } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Latar Farm OS — Manajemen Ternak, Tanaman & Keuangan Kebun" },
      {
        name: "description",
        content:
          "Sistem manajemen terpadu untuk kebun Latar Duren Songgon. Kelola pertanian, peternakan, dan keuangan dalam satu aplikasi.",
      },
      { property: "og:title", content: "Latar Farm OS" },
      {
        property: "og:description",
        content:
          "Manajemen pertanian, peternakan, dan keuangan kebun durian, kelapa, alpukat, dan ternak.",
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navbar */}
      <nav className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10">
                <Leaf className="size-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-tight">Latar Farm OS</p>
                <p className="text-[10px] text-muted-foreground">
                  Latar Duren Songgon
                </p>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
              <Link
                to="/auth"
                className="text-primary-foreground hover:text-primary transition-colors"
                onClick={() => toast.info("Arahkan ke halaman masuk")}
              >
                Masuk
              </Link>
              <Button variant="outline" size="sm" onClick={() => navigate({ to: "/auth" })}>
                Daftar Akun
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <header className="relative px-4 pt-12 sm:pt-20 pb-16 sm:pb-24 lg:pt-28 lg:pb-32 overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[500px] -z-10 bg-green-50 rounded-full blur-[120px] opacity-40 pointer-events-none" />
        <div className="absolute bottom-0 right-1/2 translate-x-1/2 w-[600px] h-[400px] -z-10 bg-primary/5 rounded-full blur-[100px] opacity-30 pointer-events-none" />

        <div className="mx-auto max-w-7xl">
          <div className="text-center lg:max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 mb-6">
              <span className="flex size-1.5 rounded-full bg-green-500 animate-pulse" />
              Sistem Manajemen Terpadu
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold tracking-tight text-foreground mb-6 leading-tight">
              Kelola Tanaman,<br />
              Ternak, dan<br />
              <span className="text-primary">Keuangan Kebun</span>
              dalam Satu Aplikasi
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
              Platform terpadu untuk manajemen kebun Latar Duren Songgon. Dari catatan pohon
              durian dan kelapa, data ternak, hingga pencatatan keuangan keluar masuk — semua
              tercatat terstruktur, terukur, dan mudah diakses dari lapangan.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" className="w-full sm:w-auto" onClick={() => navigate({ to: "/auth" })}>
                <ArrowRight className="mr-2 h-4 w-4" />
                Mulai Mengelola Kebun
              </Button>
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Pelajari Fitur
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Three pillars */}
      <section className="py-20 border-y border-border bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-4">
              Tiga Pilar Manajemen Kebun
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Semua yang diperlukan untuk mengelola kebunmodern: pertanian, peternakan, dan
              keuangan dalam satu platform yang terintegrasi.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <PillarCard
              icon={<PillarFarmIcon />}
              color="bg-green-50 text-green-700 border-green-100"
              title="Manajemen Pertanian"
              items={[
                "Catat blok, pohon, dan tanaman per individu",
                "Durian, kelapa, alpukat, dan tanaman sela",
                "Pencatatan pengamatan kesehatan tanaman",
                "Data produktivitas dan hasil panen",
              ]}
            />
            <PillarCard
              icon={<PillarLivestockIcon />}
              color="bg-amber-50 text-amber-700 border-amber-100"
              title="Manajemen Peternakan"
              items={[
                "Data ternak: domba, ayam, cacing, dll.",
                "Pencatatan pakan dan jadwal pemakanan",
                "Monitoring kesehatan dan reproduksi hewan",
                "Data produksi ternak per periode",
              ]}
            />
            <PillarCard
              icon={<PillarMoneyIcon />}
              color="bg-blue-50 text-blue-700 border-blue-100"
              title="Manajemen Keuangan"
              items={[
                "Pencatatan pengeluaran dan pendapatan kebun",
                "Laporan laba rugi per periode",
                "Pengelolaan biaya operasi dan investasi",
                "Ringkasan keuangan untuk pengambilan keputusan",
              ]}
            />
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="bg-gradient-to-br from-primary to-primary/90 rounded-2xl p-8 sm:p-12 text-primary-foreground shadow-2xl overflow-hidden relative">
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none" />
            <div className="relative z-10 grid md:grid-cols-4 gap-8 text-center">
              <StatItem number="3+" label="Pilar Manajemen" />
              <StatItem number="∞" label="Pohon & Ternak Tercatat" />
              <StatItem number="1" label="Platform Terintegrasi" />
              <StatItem number="24/7" label="Akses dari Lapangan" />
            </div>
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section className="py-20 border-y border-border bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<SproutIcon />}
              title="Data Pohon Individual"
              desc="Setiap pohon diberi kode unik dengan data jenis, varietas, tinggi, lingkar batang, dan status produktif untuk perhitungan per pohon."
            />
            <FeatureCard
              icon={<EyeIcon />}
              title="Pengamatan Kesehatan"
              desc="Catat kondisi tanaman dan ternak dengan gejala serta tingkat keparahan, lalu tandai masalah yang sudah diselesaikan."
            />
            <FeatureCard
              icon={<ClipboardIcon />}
              title="Aktivitas & Tugas"
              desc="Jadwalkan dan catat aktivitas kebun: pemupukan, pemangkasan, panen, perawatan ternak, dan tugas harian."
            />
            <FeatureCard
              icon={<ImagesIcon />}
              title="Dokumentasi Foto"
              desc="Simpan foto dokumentasi lapangan sebagai bukti visual perkembangan tanaman dan kondisi ternak."
            />
            <FeatureCard
              icon={<BuildingIcon />}
              title="Farm, Blok, dan Lokasi"
              desc="Catat luas farm, blok, lokasi, dan koordinat setiap area pertanaman serta peternakan."
            />
            <FeatureCard
              icon={<ChartIcon />}
              title="Laporan Keuangan"
              desc="Pencatatan pendapatan dan pengeluaran kebun dengan ringkasan laba rugi untuk pengambilan keputusan bisnis."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl bg-primary p-10 sm:p-16 text-center text-primary-foreground shadow-xl overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none" />
            <div className="relative z-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-4">
                Siap mengelola kebun anda?
              </h2>
              <p className="text-primary-foreground/90 mb-8 max-w-lg mx-auto text-sm sm:text-base">
                Buat akun dan mulailah mencatat data tanaman, ternak, pengamatan, aktivitas,
                dan keuangan kebun langsung dari lapangan.
              </p>
              <Button
                size="lg"
                className="w-full sm:w-auto bg-white text-primary shadow-lg hover:shadow-xl transition-shadow"
                onClick={() => navigate({ to: "/auth" })}
              >
                <ArrowRight className="mr-2 h-4 w-4" />
                Masuk ke Dashboard
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30 py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl flex flex-col items-center justify-between gap-4 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-2">
            <div className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/10">
              <Leaf className="size-3 text-primary" />
            </div>
            <p className="text-sm font-semibold text-foreground">Latar Farm OS</p>
          </div>
          <p className="text-xs text-muted-foreground">
            Latar Duren Songgon &middot; Pertanian, Peternakan, &amp; Keuangan Terpadu
          </p>
        </div>
      </footer>
    </div>
  );
}

/* =====================================================
   Pillar Card (three main pillars)
   ===================================================== */
function PillarCard({ icon, color, title, items }: { icon: React.ReactNode; color: string; title: string; items: string[] }) {
  return (
    <Card className="p-6 sm:p-8 border border-border rounded-2xl hover:shadow-lg transition-shadow flex flex-col h-full">
      <div className="mb-6">
        <div className={`inline-flex items-center justify-center size-14 rounded-2xl ${color} mb-4`}>
          {icon}
        </div>
        <h3 className="text-lg sm:text-xl font-bold tracking-tight">{title}</h3>
      </div>
      <ul className="space-y-3 flex-1">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-3 text-sm text-muted-foreground leading-relaxed">
            <span className="mt-0.5 shrink-0 text-primary font-bold">✓</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* =====================================================
   Feature card (6 features grid)
   ===================================================== */
function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Card className="p-6 border border-border rounded-xl hover:shadow-md transition-shadow">
      <div className="mb-4">
        <div className="inline-flex items-center justify-center size-10 rounded-xl bg-primary/10 text-primary mb-3">
          {icon}
        </div>
      </div>
      <h3 className="text-sm font-semibold tracking-tight mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
    </Card>
  );
}

/* =====================================================
   Stat item
   ===================================================== */
function StatItem({ number, label }: { number: string | number; label: string }) {
  return (
    <div>
      <div className="text-3xl sm:text-4xl font-bold tracking-tight">{number}</div>
      <div className="text-sm text-primary-foreground/80 mt-1">{label}</div>
    </div>
  );
}

/* =====================================================
   Inline SVG Icons
   ===================================================== */

function PillarFarmIcon() {
  return (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      <path d="M22 8a2 2 0 0 0-2-2h-3a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h3a2 2 0 0 0 2-2z" />
      <path d="M10 8h4" />
      <path d="M10 12h4" />
      <path d="M14 21v-3a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3" />
      <path d="M18 8h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2" />
    </svg>
  );
}

function PillarLivestockIcon() {
  return (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 3a2 2 0 0 0-2 2v1a6 6 0 0 0 6 6m4 0v3a2 2 0 0 0-2 2.5m-2 3.5A2.5 2.5 0 0 1 9 12h6a2.5 2.5 0 0 0 2.5-2.5V11" />
      <path d="M19 3a2 2 0 0 1 2 2v1a6 6 0 0 1-6 6" />
      <circle cx="6" cy="5" r="1" fill="currentColor" />
      <circle cx="18" cy="5" r="1" fill="currentColor" />
    </svg>
  );
}

function PillarMoneyIcon() {
  return (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="6" width="20" height="12" rx="2" ry="2" />
      <path d="M12 2a4 4 0 0 0-4 4v4a4 4 0 0 0 4 4 4 4 0 0 0 4-4V6a4 4 0 0 0-4-4" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}

function SproutIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3" />
      <path d="M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4" />
      <path d="M5 21h14" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function ClipboardIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </svg>
  );
}

function ImagesIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15.344l-1.678-1.678a4 4 0 0 0-5.656 0L16 12.344l-4.172-4.172a4 4 0 0 0-5.656 0L9 10.344l-1.678-1.678a2 2 0 0 1-2.828 0L4 10.344a2 2 0 0 0 2.828 2.828l8 8a2 2 0 0 0 2.828 0l8-8a2 2 0 0 1-2.828-2.828z" />
    </svg>
  );
}

function BuildingIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 12h4" />
      <path d="M10 8h4" />
      <path d="M14 21v-3a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3" />
      <path d="M18 8h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2" />
      <path d="M22 8a2 2 0 0 0-2-2h-3a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h3a2 2 0 0 0 2-2z" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
}
