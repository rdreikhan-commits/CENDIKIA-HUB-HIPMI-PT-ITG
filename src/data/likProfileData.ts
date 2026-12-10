export interface LikStatItem {
  value: string;
  label: string;
  detail: string;
}

export interface LikGoalItem {
  num: string;
  title: string;
  desc: string;
}

export interface LikServiceItem {
  id: string;
  badge: string;
  title: string;
  desc: string;
}

export interface LikFlowStep {
  step: string;
  title: string;
  desc: string;
}

export const LIK_HERO_DATA = {
  badge: 'Lembaga Inovasi dan Kewirausahaan · Institut Teknologi Garut',
  headline: 'Mencetak Inovator dan Wirausaha Muda Berdaya Saing Global',
  subheadline:
    'Lembaga Inovasi dan Kewirausahaan (LIK) Institut Teknologi Garut hadir sebagai pusat inkubasi bisnis, pengembangan teknologi, dan hilirisasi inovasi berbasis kearifan lokal.',
  primaryCta: 'Daftar Inkubasi Bisnis',
  secondaryCta: 'Jelajahi Program',
};

export const LIK_ABOUT_DATA = {
  title: 'Mengenal LIK ITG',
  subtitle: 'Tentang Kami',
  description:
    'Lembaga Inovasi dan Kewirausahaan (LIK) merupakan unit strategis di bawah naungan Institut Teknologi Garut (ITG) yang berfokus pada pengembangan ekosistem kewirausahaan dan komersialisasi inovasi. Kami menjembatani ide-ide kreatif mahasiswa, dosen, dan sivitas akademika agar mampu bertransformasi menjadi bisnis rintisan (startup) yang mandiri, inovatif, dan berdampak nyata bagi perekonomian Kabupaten Garut maupun nasional.',
  stats: [
    {
      value: '6+',
      label: 'Program Studi Terintegrasi',
      detail:
        'S1 Teknik Informatika, Sistem Informasi, Teknik Industri, Teknik Sipil, Arsitektur, & S2 Ilmu Komputer',
    },
    {
      value: '100+',
      label: 'Tenant & Wirausaha Mahasiswa Terbina',
      detail:
        'Usaha rintisan mahasiswa, dosen, dan sivitas akademika dalam ekosistem inkubasi kampus',
    },
    {
      value: 'Mitra Strategis',
      label: 'Kolaborasi Lintas Sektor',
      detail: 'Pemerintah Daerah, Garut Techno Park, & Industri',
    },
  ] as LikStatItem[],
};

export const LIK_VISION_DATA = {
  visionLabel: 'Visi LIK ITG 2030',
  visionQuote:
    'Menjadi Penyelenggara Pusat Unit Bisnis pada Lembaga Inovasi dan Kewirausahaan yang Unggul di Bidang Rekayasa Perangkat Lunak dengan Luaran yang Berdaya Saing Global Berbasis Kearifan Lokal pada Tahun 2030.',
  goalsTitle: 'Sasaran Strategis Utama',
  goals: [
    {
      num: '01',
      title: 'Komersialisasi Produk Invensi',
      desc: 'Mewujudkan hilirisasi hasil riset dan inovasi kampus melalui kerja sama industri maupun pembentukan spin-off.',
    },
    {
      num: '02',
      title: 'Pendampingan Tenant Civitas Akademika',
      desc: 'Memfasilitasi dan membina usaha rintisan yang dirintis oleh mahasiswa maupun dosen ITG.',
    },
    {
      num: '03',
      title: 'Sinergi Ekosistem',
      desc: 'Membangun kolaborasi aktif dengan pemerintah daerah, inkubator teknologi (seperti Garut Techno Park), serta pelaku UMKM.',
    },
    {
      num: '04',
      title: 'Tata Kelola Unit Bisnis',
      desc: 'Mengelola unit bisnis kampus secara profesional, transparan, dan berkelanjutan.',
    },
  ] as LikGoalItem[],
};

export const LIK_SERVICES: LikServiceItem[] = [
  {
    id: 'incubator',
    badge: 'Program Inti',
    title: 'Inkubasi Bisnis & Startup (ITG Incubator)',
    desc: 'Pendampingan intensif mulai dari validasi ide, pembuatan prototipe produk, penyusunan business model canvas, strategi pemasaran digital, hingga kesiapan pendanaan (pitching).',
  },
  {
    id: 'grant',
    badge: 'Kompetisi & Hibah',
    title: 'Akselerasi Kompetisi & Hibah Nasional',
    desc: 'Sosialisasi, bootcamp, dan bimbingan penyusunan proposal untuk berbagai program pendanaan bergengsi seperti Program Pembinaan Mahasiswa Wirausaha (P2MW), Wirausaha Merdeka (WMK), dan Lomba Inovasi Kewirausahaan Mahasiswa Indonesia (LIKMI).',
  },
  {
    id: 'mbkm',
    badge: 'Kurikulum Terintegrasi',
    title: 'Implementasi MBKM Kewirausahaan',
    desc: 'Fasilitasi konversi SKS melalui kegiatan praktik wirausaha mandiri yang terintegrasi dengan kurikulum Merdeka Belajar Kampus Merdeka (MBKM).',
  },
  {
    id: 'umkm',
    badge: 'Hilirisasi & Mitra',
    title: 'Hilirisasi Riset & Pendampingan UMKM',
    desc: 'Layanan konsultasi teknologi, pengurusan Hak Kekayaan Intelektual (HKI), sertifikasi produk usaha, serta digitalisasi bagi pelaku Industri Kecil dan Menengah (IKM/UMKM) di wilayah Garut.',
  },
];

export const LIK_TENANT_FLOW: LikFlowStep[] = [
  {
    step: '01',
    title: 'Pendaftaran & Seleksi Ide',
    desc: 'Mahasiswa atau tim mengajukan proposal ide bisnis/inovasi melalui portal pendaftaran LIK ITG.',
  },
  {
    step: '02',
    title: 'Bootcamp & Validasi',
    desc: 'Peserta terpilih mengikuti pelatihan dasar entrepreneurial mindset, riset pasar, dan perencanaan bisnis.',
  },
  {
    step: '03',
    title: 'Inkubasi & Mentoring',
    desc: 'Pendampingan rutin bersama mentor akademisi dan praktisi industri untuk pengembangan produk (MVP).',
  },
  {
    step: '04',
    title: 'Demo Day & Komersialisasi',
    desc: 'Presentasi produk di hadapan mitra/investor serta peluncuran usaha ke pasar komersial.',
  },
];

export const LIK_CONTACT_DATA = {
  institutionName: 'Lembaga Inovasi dan Kewirausahaan (LIK) – Institut Teknologi Garut',
  address: 'Jl. Mayor Syamsu No. 1, Jayaraga, Kec. Tarogong Kidul, Kabupaten Garut, Jawa Barat 44151',
  likWebsite: 'https://lik.itg.ac.id/',
  likWebsiteLabel: 'lik.itg.ac.id',
  campusWebsite: 'https://www.itg.ac.id/',
  campusWebsiteLabel: 'itg.ac.id',
  instagramHandle: '@lik_itg',
  instagramUrl: 'https://www.instagram.com/lik_itg/',
};
