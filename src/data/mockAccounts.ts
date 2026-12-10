import { NormalizedRole } from '../types/lms';

export interface MockAccountConfig {
  uid: string;
  email: string;
  displayName: string;
  role: NormalizedRole;
  department: string;
}

export const KNOWN_TEST_ACCOUNTS: Record<string, MockAccountConfig> = {
  'rd.reikhan@gmail.com': {
    uid: 'mock_admin_master_reikhan',
    email: 'rd.reikhan@gmail.com',
    displayName: 'Rd. Reikhan (Admin Master)',
    role: 'admin_master',
    department: 'Direktorat Pusat HIPMI ITG',
  },
  'dosen.raka@cendekia.ac.id': {
    uid: 'starter-instructor-1',
    email: 'dosen.raka@cendekia.ac.id',
    displayName: 'Dr. Raka Pratama, S.T., M.Kom',
    role: 'dosen',
    department: 'Teknik Informatika & Sistem Cerdas',
  },
  'mentor.hendra@hipmi-itg.id': {
    uid: 'starter-instructor-hipmi',
    email: 'mentor.hendra@hipmi-itg.id',
    displayName: 'Hendra Wijaya, MBA',
    role: 'instruktur',
    department: 'Inkubator Bisnis & Akselerasi Startup HIPMI',
  },
  'mahasiswa.fauzan@itg.ac.id': {
    uid: 'mock_mahasiswa_fauzan',
    email: 'mahasiswa.fauzan@itg.ac.id',
    displayName: 'Fauzan Adhitia',
    role: 'mahasiswa',
    department: 'Informatika - Kelas Wirausaha',
  },
  'pelajar.siti@gmail.com': {
    uid: 'mock_pelajar_siti',
    email: 'pelajar.siti@gmail.com',
    displayName: 'Siti Rahmawati',
    role: 'pelajar',
    department: 'SMA / Pembelajar Mandiri',
  },
};
