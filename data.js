window.EAZYN_DATA = {
  roles: {
    siswa: {
      id: 'siswa',
      label: 'Siswa',
      name: 'Christoff Marvell Renato',
      shortName: 'Christoff Marvell',
      avatar: 'CM',
      identityNumber: 'NIS 2425026',
      email: '2425026@sekolah.sch.id',
      unit: 'Kelas 12.3 · Minat Informatika 1',
      authority: 'Mengajukan 4 jenis surat (Kuning, Biru, Hijau, Merah), memantau progres persetujuan/penandaan, dan mengirim bukti hasil aktivitas.'
    },
    guru_piket: {
      id: 'guru_piket',
      label: 'Guru Piket',
      name: 'Ibu Ratna Sari, S.Pd.',
      shortName: 'Ibu Ratna Sari',
      avatar: 'RS',
      identityNumber: 'NIP 19840512 201001 2 014',
      email: 'ratna.sari@sekolah.sch.id',
      unit: 'Tim Guru Piket Harian',
      authority: 'Memproses Perizinan Biasa (Kuning) termasuk persetujuan Keluar Kelas bersama Guru Mapel, menandai Keterlambatan (Hijau), serta memverifikasi bukti hasil.'
    },
    guru_mapel: {
      id: 'guru_mapel',
      label: 'Guru Mapel',
      name: 'Pak Budi Santoso, M.Pd.',
      shortName: 'Pak Budi Santoso',
      avatar: 'BS',
      identityNumber: 'NIP 19810903 200801 1 009',
      email: 'budi.santoso@sekolah.sch.id',
      unit: 'Pengampu Matematika Peminatan',
      authority: 'Memberikan persetujuan izin Keluar Kelas (Kuning) pada jam pelajaran yang sedang diampu dan memverifikasi bukti hasil terkait.'
    },
    guru_kesiswaan: {
      id: 'guru_kesiswaan',
      label: 'Guru Kesiswaan',
      name: 'Ibu Dewi Lestari, S.Pd.',
      shortName: 'Ibu Dewi Lestari',
      avatar: 'DL',
      identityNumber: 'NIP 19870219 201212 2 005',
      email: 'dewi.lestari@sekolah.sch.id',
      unit: 'Bidang Kedisiplinan & Kesiswaan',
      authority: 'Menandai laporan Keterlambatan (Hijau) dan Catatan Pelanggaran (Merah) sebagai Sudah Diketahui serta memantau riwayat kedisiplinan.'
    },
    struktural: {
      id: 'struktural',
      label: 'Struktural',
      name: 'Bpk. Hendra Wijaya, M.M.',
      shortName: 'Bpk. Hendra Wijaya',
      avatar: 'HW',
      identityNumber: 'NIP 19781124 200501 1 003',
      email: 'hendra.wijaya@sekolah.sch.id',
      unit: 'Wakil Kepala Sekolah Bidang Kesiswaan',
      authority: 'Wewenang penuh memproses seluruh perizinan termasuk Izin Keluar Sekolah (Biru), menandai Hijau/Merah, dan memverifikasi bukti hasil.'
    }
  },

  currentSchedule: {
    subject: 'Matematika Peminatan',
    teacher: 'Pak Budi Santoso, M.Pd.',
    period: 'Jam ke-5–6 (10:15 – 11:45 WIB)',
    room: 'Ruang 12.3'
  },

  letterTypes: {
    kuning: {
      key: 'kuning',
      name: 'Kuning · Perizinan Biasa',
      shortName: 'Perizinan Biasa',
      badge: 'Kuning',
      desc: 'Keluar Kelas, Beda Seragam, atau keperluan lain di lingkungan sekolah.',
      workflowNote: 'Membutuhkan persetujuan (Setuju/Tolak) dan wajib mengirim bukti hasil aktivitas.'
    },
    biru: {
      key: 'biru',
      name: 'Biru · Izin Keluar Sekolah',
      shortName: 'Izin Keluar Sekolah',
      badge: 'Biru',
      desc: 'Meninggalkan area sekolah sebelum jam pulang resmi berakhir.',
      workflowNote: 'Membutuhkan persetujuan Struktural dan wajib mengirim bukti hasil aktivitas.'
    },
    hijau: {
      key: 'hijau',
      name: 'Hijau · Keterlambatan',
      shortName: 'Keterlambatan',
      badge: 'Hijau',
      desc: 'Pencatatan kehadiran terlambat masuk gerbang atau kelas.',
      workflowNote: 'Langsung masuk antrean untuk ditandai "Sudah Diketahui" oleh Guru Piket / Kesiswaan.'
    },
    merah: {
      key: 'merah',
      name: 'Merah · Catatan Pelanggaran',
      shortName: 'Catatan Pelanggaran',
      badge: 'Merah',
      desc: 'Pelaporan pelanggaran tata tertib sekolah untuk pencatatan resmi.',
      workflowNote: 'Langsung masuk antrean untuk ditandai "Sudah Diketahui" oleh Guru Kesiswaan / Struktural.'
    }
  },

  initialRecords: [
    {
      id: 'EZ-2026-0101',
      studentName: 'Christoff Marvell Renato',
      studentNis: '2425026',
      studentClass: '12.3',
      letterType: 'kuning',
      subType: 'Keluar Kelas',
      title: 'Izin Keluar Kelas — Ambil Berkas Lomba di Ruang OSIS',
      reason: 'Mengambil dokumen surat tugas lomba informatika untuk ditandatangani pembina.',
      createdAt: '12 Des 2026, 10:20 WIB',
      timeRange: '10:25 – 10:40 WIB',
      deadline: '12 Des 2026, 12:00 WIB',
      autoSchedule: {
        subject: 'Matematika Peminatan',
        teacher: 'Pak Budi Santoso, M.Pd.',
        period: 'Jam ke-5–6 (10:15 – 11:45 WIB)'
      },
      approvals: {
        guru_piket: { approved: true, by: 'Ibu Ratna Sari, S.Pd.', at: '10:22 WIB' },
        guru_mapel: { approved: false, by: null, at: null }
      },
      status: 'Menunggu Persetujuan',
      rejectionReason: '',
      proof: null,
      proofVerification: null
    },
    {
      id: 'EZ-2026-0102',
      studentName: 'Christoff Marvell Renato',
      studentNis: '2425026',
      studentClass: '12.3',
      letterType: 'kuning',
      subType: 'Beda Seragam',
      title: 'Izin Beda Seragam — Memakai Jaket Almamater Panitia',
      reason: 'Sepatu olahraga basah terkena hujan pagi, memakai sepatu hitam polos cadangan.',
      createdAt: '12 Des 2026, 07:10 WIB',
      timeRange: 'Seharian (07:10 – 15:00 WIB)',
      deadline: '12 Des 2026, 15:30 WIB',
      autoSchedule: null,
      approvals: {
        piket_or_struktural: { approved: true, by: 'Ibu Ratna Sari, S.Pd.', at: '07:15 WIB' }
      },
      status: 'Disetujui - Menunggu Bukti',
      rejectionReason: '',
      proof: null,
      proofVerification: null
    },
    {
      id: 'EZ-2026-0103',
      studentName: 'Jeanna Mayoree Setiadi',
      studentNis: '2425062',
      studentClass: '12.5',
      letterType: 'biru',
      subType: 'Izin Keluar Sekolah',
      title: 'Izin Keluar Sekolah — Kontrol Dokter Gigi',
      reason: 'Jadwal kontrol ortodonti di Klinik Medika, dijemput orang tua di lobi utama.',
      createdAt: '12 Des 2026, 09:45 WIB',
      timeRange: '11:00 – 13:30 WIB',
      deadline: '12 Des 2026, 16:00 WIB',
      destination: 'Klinik Gigi Medika, Jl. Diponegoro',
      companion: 'Orang Tua (Ibu Setiadi)',
      approvals: {
        struktural: { approved: false, by: null, at: null }
      },
      status: 'Menunggu Persetujuan',
      rejectionReason: '',
      proof: null,
      proofVerification: null
    },
    {
      id: 'EZ-2026-0104',
      studentName: 'Fransiskus Karel Satria T.',
      studentNis: '2425046',
      studentClass: '12.4',
      letterType: 'biru',
      subType: 'Izin Keluar Sekolah',
      title: 'Izin Keluar Sekolah — Pengurusan Paspor Lomba',
      reason: 'Wawancara pembuatan paspor kontingen olimpiade sains di Kantor Imigrasi.',
      createdAt: '11 Des 2026, 08:30 WIB',
      timeRange: '09:00 – 12:30 WIB',
      deadline: '11 Des 2026, 17:00 WIB',
      destination: 'Kantor Imigrasi Kelas I',
      companion: 'Guru Pembina Ekskul',
      approvals: {
        struktural: { approved: true, by: 'Bpk. Hendra Wijaya, M.M.', at: '08:40 WIB' }
      },
      status: 'Bukti Dikirim - Menunggu Verifikasi',
      rejectionReason: '',
      proof: {
        type: 'link',
        fileName: '',
        previewUrl: '',
        linkUrl: 'https://drive.google.com/file/d/contoh-bukti-resi-imigrasi',
        note: 'Berikut tautan foto surat keterangan hadir dan resi antrean imigrasi tertanggal 11 Des 2026.'
      },
      proofVerification: null
    },
    {
      id: 'EZ-2026-0105',
      studentName: 'Christoff Marvell Renato',
      studentNis: '2425026',
      studentClass: '12.3',
      letterType: 'hijau',
      subType: 'Keterlambatan',
      title: 'Laporan Keterlambatan Masuk Gerbang (07:18 WIB)',
      reason: 'Ban sepeda motor bocor di Jl. Ahmad Yani sehingga terlambat 18 menit.',
      createdAt: '12 Des 2026, 07:19 WIB',
      timeRange: 'Tiba pukul 07:18 WIB',
      deadline: '-',
      approvals: {},
      acknowledgedBy: null,
      acknowledgedAt: null,
      status: 'Menunggu Diketahui',
      rejectionReason: '',
      proof: null,
      proofVerification: null
    },
    {
      id: 'EZ-2026-0106',
      studentName: 'Raka Pratama Putra',
      studentNis: '2425088',
      studentClass: '11.2',
      letterType: 'merah',
      subType: 'Catatan Pelanggaran',
      title: 'Pelanggaran Tata Tertib — Membawa Ponsel di Jam Ujian',
      reason: 'Ponsel berdering di dalam saku saat jam ulangan harian berlangsung (sudah diamankan sementara).',
      createdAt: '12 Des 2026, 08:55 WIB',
      timeRange: 'Kejadian pukul 08:50 WIB',
      deadline: '-',
      approvals: {},
      acknowledgedBy: null,
      acknowledgedAt: null,
      status: 'Menunggu Diketahui',
      rejectionReason: '',
      proof: null,
      proofVerification: null
    },
    {
      id: 'EZ-2026-0107',
      studentName: 'Christoff Marvell Renato',
      studentNis: '2425026',
      studentClass: '12.3',
      letterType: 'kuning',
      subType: 'Lainnya',
      title: 'Izin Lainnya — Latihan Paduan Suara Jam Pelajaran',
      reason: 'Latihan mendadak untuk upacara hari Senin.',
      createdAt: '10 Des 2026, 13:05 WIB',
      timeRange: '13:15 – 14:30 WIB',
      deadline: '-',
      approvals: {
        piket_or_struktural: { approved: false, by: 'Ibu Ratna Sari, S.Pd.', at: '13:10 WIB' }
      },
      status: 'Ditolak',
      rejectionReason: 'Latihan paduan suara dijadwalkan sepulang sekolah (15:15 WIB), tidak diizinkan meninggalkan jam KBM.',
      proof: null,
      proofVerification: null
    },
    {
      id: 'EZ-2026-0108',
      studentName: 'Christoff Marvell Renato',
      studentNis: '2425026',
      studentClass: '12.3',
      letterType: 'hijau',
      subType: 'Keterlambatan',
      title: 'Laporan Keterlambatan Masuk Gerbang (07:12 WIB)',
      reason: 'Kemacetan akibat perbaikan jalan di simpang utama.',
      createdAt: '08 Des 2026, 07:14 WIB',
      timeRange: 'Tiba pukul 07:12 WIB',
      deadline: '-',
      approvals: {},
      acknowledgedBy: 'Ibu Ratna Sari, S.Pd.',
      acknowledgedAt: '08 Des 2026, 07:20 WIB',
      status: 'Sudah Diketahui',
      rejectionReason: '',
      proof: null,
      proofVerification: null
    }
  ]
};
