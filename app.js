(function () {
  const DATA = window.EAZYN_DATA;

  const state = {
    screen: 'splash', // 'splash' | 'login' | 'app'
    currentRole: 'siswa',
    currentPage: 'main',
    records: JSON.parse(JSON.stringify(DATA.initialRecords)),
    selectedLetterType: 'kuning',
    selectedRecordId: 'EZ-2026-0101',
    expandedRecordId: null,
    riwayatFilter: 'all',
    filters: {
      letterType: 'all',
      status: 'all',
      search: ''
    },
    proofForm: {
      mode: 'file', // 'file' | 'link' | 'other'
      fileName: '',
      previewUrl: ''
    },
    showRejectBox: false
  };

  // DOM References
  const viewSplash = document.getElementById('view-splash');
  const viewLogin = document.getElementById('view-login');
  const appShell = document.getElementById('app-shell');
  const mainContent = document.getElementById('main-content');
  const sidebarNav = document.getElementById('sidebar-nav');
  const sidebar = document.getElementById('sidebar');
  const globalRoleSwitcher = document.getElementById('global-role-switcher');
  const topbarAvatar = document.getElementById('topbar-avatar');
  const topbarName = document.getElementById('topbar-name');
  const topbarRole = document.getElementById('topbar-role');
  const toastContainer = document.getElementById('toast-container');

  // ======================== HELPERS ========================
  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    toastContainer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3400);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatNow() {
    return '12 Des 2026, ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
  }

  function getLetterPill(letterKey) {
    const meta = DATA.letterTypes[letterKey];
    return `<span class="pill pill--${letterKey}"><span class="dot dot--${letterKey}"></span>${meta.badge} · ${meta.shortName}</span>`;
  }

  function getStatusPill(status) {
    if (status.includes('Valid') && !status.includes('Tidak')) {
      return `<span class="pill pill--hijau">${escapeHtml(status)}</span>`;
    }
    if (status === 'Ditolak' || status.includes('Tidak Valid')) {
      return `<span class="pill pill--merah">${escapeHtml(status)}</span>`;
    }
    if (status === 'Sudah Diketahui') {
      return `<span class="pill pill--sage">${escapeHtml(status)}</span>`;
    }
    if (status.includes('Menunggu Bukti') || status.includes('Menunggu Verifikasi')) {
      return `<span class="pill pill--biru">${escapeHtml(status)}</span>`;
    }
    return `<span class="pill pill--kuning">${escapeHtml(status)}</span>`;
  }

  // Authority check per role
  function isRecordRelevantToRole(record, roleId) {
    if (roleId === 'siswa') {
      return record.studentNis === '2425026';
    }
    if (roleId === 'guru_piket') {
      return record.letterType === 'kuning' || record.letterType === 'hijau';
    }
    if (roleId === 'guru_mapel') {
      return record.letterType === 'kuning' && record.subType === 'Keluar Kelas';
    }
    if (roleId === 'guru_kesiswaan') {
      return record.letterType === 'hijau' || record.letterType === 'merah';
    }
    if (roleId === 'struktural') {
      return true;
    }
    return false;
  }

  function needsActionFromRole(record, roleId) {
    if (!isRecordRelevantToRole(record, roleId)) return false;

    if (record.letterType === 'hijau' || record.letterType === 'merah') {
      return record.status === 'Menunggu Diketahui';
    }

    if (record.status === 'Menunggu Persetujuan') {
      if (record.letterType === 'kuning' && record.subType === 'Keluar Kelas') {
        if (roleId === 'guru_piket') return !record.approvals.guru_piket?.approved;
        if (roleId === 'guru_mapel') return !record.approvals.guru_mapel?.approved;
        if (roleId === 'struktural') {
          return !record.approvals.guru_piket?.approved || !record.approvals.guru_mapel?.approved;
        }
      }
      if (record.letterType === 'kuning') {
        return roleId === 'guru_piket' || roleId === 'struktural';
      }
      if (record.letterType === 'biru') {
        return roleId === 'struktural';
      }
    }
    return false;
  }

  function canVerifyProof(record, roleId) {
    if (!isRecordRelevantToRole(record, roleId)) return false;
    return record.letterType === 'kuning' || record.letterType === 'biru';
  }

  // ======================== NAVIGATION ========================
  function switchScreen(screen) {
    state.screen = screen;
    viewSplash.classList.toggle('active', screen === 'splash');
    viewLogin.classList.toggle('active', screen === 'login');
    appShell.hidden = screen !== 'app';
    if (screen === 'app') {
      renderShell();
    }
  }

  function loginAs(roleId) {
    state.currentRole = roleId;
    state.currentPage = 'main';
    state.showRejectBox = false;
    state.filters = { letterType: 'all', status: 'all', search: '' };
    const firstRelevant = state.records.find((r) => isRecordRelevantToRole(r, roleId));
    if (firstRelevant) state.selectedRecordId = firstRelevant.id;
    switchScreen('app');
    showToast(`Masuk sebagai ${DATA.roles[roleId].label}: ${DATA.roles[roleId].shortName}`);
  }

  function navigateTo(page, opts = {}) {
    if (opts.letterType) state.selectedLetterType = opts.letterType;
    if (opts.recordId) {
      state.selectedRecordId = opts.recordId;
      state.expandedRecordId = opts.recordId;
    }
    state.showRejectBox = false;
    state.currentPage = page;
    sidebar.classList.remove('open');
    renderShell();
    mainContent.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ======================== SHELL RENDER ========================
  function renderShell() {
    const role = DATA.roles[state.currentRole];
    globalRoleSwitcher.value = state.currentRole;
    topbarAvatar.textContent = role.avatar;
    topbarName.textContent = role.shortName;
    topbarRole.textContent = `${role.label} · ${role.identityNumber}`;

    renderSidebar();
    renderPage();
  }

  function renderSidebar() {
    const roleId = state.currentRole;
    let items = [];

    if (roleId === 'siswa') {
      const activeCount = state.records.filter(
        (r) =>
          isRecordRelevantToRole(r, 'siswa') &&
          (r.status === 'Menunggu Persetujuan' ||
            r.status === 'Menunggu Diketahui' ||
            r.status === 'Disetujui - Menunggu Bukti' ||
            r.status === 'Bukti Dikirim - Menunggu Verifikasi')
      ).length;

      items = [
        { id: 'main', label: 'Beranda' },
        { id: 'permission', label: 'Ajukan Surat' },
        { id: 'riwayat', label: 'Riwayat Surat', badge: activeCount || null },
        { id: 'profile', label: 'Profil' }
      ];
    } else {
      const pendingActionCount = state.records.filter((r) => needsActionFromRole(r, roleId)).length;
      const pendingProofCount = state.records.filter(
        (r) => canVerifyProof(r, roleId) && r.status === 'Bukti Dikirim - Menunggu Verifikasi'
      ).length;

      items = [
        { id: 'main', label: 'Beranda' },
        { id: 'antrean', label: 'Antrean Surat', badge: pendingActionCount || null },
        ...(roleId !== 'guru_kesiswaan'
          ? [{ id: 'proof_review', label: 'Verifikasi Bukti', badge: pendingProofCount || null }]
          : []),
        { id: 'riwayat_guru', label: 'Riwayat Surat' },
        { id: 'profile', label: 'Profil' }
      ];
    }

    sidebarNav.innerHTML = items
      .map(
        (item) => `
        <button type="button" class="nav-item ${state.currentPage === item.id ? 'active' : ''}" data-page="${item.id}">
          <span>${item.label}</span>
          ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ''}
        </button>
      `
      )
      .join('');

    sidebarNav.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.page));
    });
  }

  function renderPage() {
    const roleId = state.currentRole;
    if (state.currentPage === 'profile') {
      renderProfilePage();
      return;
    }

    if (roleId === 'siswa') {
      if (state.currentPage === 'main') renderSiswaMain();
      else if (state.currentPage === 'permission') renderSiswaPermission();
      else if (state.currentPage === 'riwayat') renderSiswaRiwayat();
    } else {
      if (state.currentPage === 'main') renderStaffMain();
      else if (state.currentPage === 'antrean') renderStaffAntrean();
      else if (state.currentPage === 'proof_review') renderStaffProofReview();
      else if (state.currentPage === 'riwayat_guru') renderStaffRiwayat();
    }
  }

  // ======================== SISWA PAGES ========================
  function renderSiswaMain() {
    const myRecords = state.records.filter((r) => isRecordRelevantToRole(r, 'siswa'));
    const waitingCount = myRecords.filter((r) => r.status === 'Menunggu Persetujuan' || r.status === 'Menunggu Diketahui').length;
    const needProofCount = myRecords.filter((r) => r.status === 'Disetujui - Menunggu Bukti').length;
    const doneCount = myRecords.filter((r) => r.status === 'Terverifikasi (Valid)' || r.status === 'Sudah Diketahui').length;

    mainContent.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Halo, ${escapeHtml(DATA.roles.siswa.shortName)}</h1>
          <p class="muted">Pilih jenis surat untuk membuat pengajuan.</p>
        </div>
      </div>

      <section aria-label="Pilihan 4 Kartu Surat">
        <div class="letter-grid">
          ${['kuning', 'biru', 'hijau', 'merah']
            .map((key) => {
              const lt = DATA.letterTypes[key];
              return `
              <button type="button" class="letter-card letter-card--${key}" data-letter="${key}">
                <div>
                  <span class="pill pill--${key}"><span class="dot dot--${key}"></span>${lt.badge}</span>
                  <h3>${lt.shortName}</h3>
                  <p>${lt.desc}</p>
                </div>
                <span class="letter-card__cta">Ajukan →</span>
              </button>
            `;
            })
            .join('')}
        </div>
      </section>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-card__label">Menunggu Proses</div>
          <div class="stat-card__value">${waitingCount}</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__label">Perlu Kirim Bukti</div>
          <div class="stat-card__value">${needProofCount}</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__label">Selesai</div>
          <div class="stat-card__value">${doneCount}</div>
        </div>
      </div>

      <div class="card">
        <div class="card__header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <h2 style="margin:0;">Riwayat Surat Terbaru</h2>
          <button class="btn btn--secondary btn--sm" id="btn-siswa-all-riwayat">Lihat Semua →</button>
        </div>
        <div class="bubble-list">
          ${myRecords
            .map(
              (r) => `
            <div class="letter-bubble letter-bubble--${r.letterType}">
              <div class="letter-bubble__row">
                <div class="letter-bubble__body">
                  <div class="letter-bubble__top">
                    <span class="letter-bubble__code">${r.id}</span>
                    ${getLetterPill(r.letterType)}
                    ${getStatusPill(r.status)}
                  </div>
                  <div class="letter-bubble__title">${escapeHtml(r.title)}</div>
                  <div class="letter-bubble__meta">${escapeHtml(r.subType)} · ${escapeHtml(r.createdAt)}</div>
                </div>
                <div class="letter-bubble__actions">
                  <button class="btn btn--secondary btn--sm" data-action="view-riwayat" data-id="${r.id}">Status</button>
                  ${
                    r.status === 'Disetujui - Menunggu Bukti'
                      ? `<button class="btn btn--primary btn--sm" data-action="go-proof" data-id="${r.id}">Kirim Bukti</button>`
                      : ''
                  }
                </div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('btn-siswa-all-riwayat').addEventListener('click', () => {
      state.expandedRecordId = null;
      navigateTo('riwayat');
    });

    mainContent.querySelectorAll('.letter-card').forEach((card) => {
      card.addEventListener('click', () => {
        navigateTo('permission', { letterType: card.dataset.letter });
      });
    });

    mainContent.querySelectorAll('[data-action="view-riwayat"]').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo('riwayat', { recordId: btn.dataset.id }));
    });

    mainContent.querySelectorAll('[data-action="go-proof"]').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo('riwayat', { recordId: btn.dataset.id }));
    });
  }

  function renderSiswaPermission() {
    const activeType = state.selectedLetterType;
    const lt = DATA.letterTypes[activeType];
    const sched = DATA.currentSchedule;

    mainContent.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Ajukan Surat</h1>
          <p class="muted">Lengkapi formulir sesuai jenis surat.</p>
        </div>
        <button class="btn btn--outline" id="btn-back-main">← Kembali</button>
      </div>

      <div class="tabs" role="tablist" aria-label="Pilih Jenis Surat">
        ${['kuning', 'biru', 'hijau', 'merah']
          .map(
            (key) => `
          <button type="button" class="tab-btn ${activeType === key ? 'active' : ''}" data-switch-letter="${key}">
            <span class="dot dot--${key}"></span> ${DATA.letterTypes[key].badge} · ${DATA.letterTypes[key].shortName}
          </button>
        `
          )
          .join('')}
      </div>

      <div class="card">
        <div class="card__header">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
            <h2>${lt.name}</h2>
            ${getLetterPill(activeType)}
          </div>
          <p class="muted">${lt.workflowNote}</p>
        </div>

        <form id="siswa-permission-form" class="form-stack">
          ${renderDynamicFormFields(activeType, sched)}

          <div style="display:flex; justify-content:flex-end; gap:0.75rem; margin-top:0.5rem;">
            <button type="button" class="btn btn--outline" id="btn-cancel-form">Batal</button>
            <button type="submit" class="btn btn--primary">Kirim Pengajuan</button>
          </div>
        </form>
      </div>
    `;

    document.getElementById('btn-back-main').addEventListener('click', () => navigateTo('main'));
    document.getElementById('btn-cancel-form').addEventListener('click', () => navigateTo('main'));

    mainContent.querySelectorAll('[data-switch-letter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedLetterType = btn.dataset.switchLetter;
        renderSiswaPermission();
      });
    });

    // Sub-choice behavior for Kuning
    const subSelect = document.getElementById('kuning-subtype');
    if (subSelect) {
      const updateKuningSub = () => {
        const val = subSelect.value;
        document.getElementById('kuning-schedule-box').hidden = val !== 'Keluar Kelas';
        document.getElementById('kuning-other-group').hidden = val !== 'Lainnya';
      };
      subSelect.addEventListener('change', updateKuningSub);
      updateKuningSub();
    }

    document.getElementById('siswa-permission-form').addEventListener('submit', (e) => {
      e.preventDefault();
      handleSiswaSubmit(activeType);
    });
  }

  function renderDynamicFormFields(type, sched) {
    if (type === 'kuning') {
      return `
        <div class="form-grid">
          <div class="form-group">
            <label for="kuning-subtype">Sub-Pilihan Perizinan Biasa</label>
            <select id="kuning-subtype" required>
              <option value="Keluar Kelas">Keluar Kelas</option>
              <option value="Beda Seragam">Beda Seragam</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>
          <div class="form-group">
            <label for="field-timerange">Estimasi Waktu / Durasi</label>
            <input id="field-timerange" type="text" value="10:30 – 10:45 WIB" required />
          </div>
          <div class="form-group full" id="kuning-other-group" hidden>
            <label for="kuning-other-title">Judul / Jenis Izin Lainnya</label>
            <input id="kuning-other-title" type="text" placeholder="Contoh: Dispensasi Rapat Panitia Sekolah" />
          </div>
        </div>

        <div id="kuning-schedule-box" class="auto-box">
          <div class="auto-box__title">Data Jadwal Saat Ini (Terisi Otomatis dari Sistem)</div>
          <div class="form-grid">
            <div class="form-group">
              <label>Mata Pelajaran Saat Ini</label>
              <input type="text" value="${escapeHtml(sched.subject)} (${escapeHtml(sched.period)})" readonly />
            </div>
            <div class="form-group">
              <label>Guru Mapel Saat Ini</label>
              <input type="text" value="${escapeHtml(sched.teacher)}" readonly />
            </div>
          </div>
        </div>

        <div class="form-group">
          <label for="field-reason">Alasan / Keperluan Izin</label>
          <textarea id="field-reason" rows="3" placeholder="Jelaskan keperluan izin Anda secara singkat dan jelas..." required></textarea>
        </div>
      `;
    }

    if (type === 'biru') {
      return `
        <div class="form-grid">
          <div class="form-group">
            <label for="biru-destination">Tujuan Keluar Sekolah</label>
            <input id="biru-destination" type="text" placeholder="Contoh: Rumah Sakit / Klinik / Keperluan Keluarga" required />
          </div>
          <div class="form-group">
            <label for="field-timerange">Jam Keluar &amp; Estimasi Kembali</label>
            <input id="field-timerange" type="text" value="11:00 – 13:00 WIB" required />
          </div>
          <div class="form-group full">
            <label for="biru-companion">Pendamping / Penjemput (Opsional)</label>
            <input id="biru-companion" type="text" placeholder="Nama orang tua / wali / guru pendamping" />
          </div>
          <div class="form-group full">
            <label for="field-reason">Alasan Lengkap Izin Keluar Sekolah</label>
            <textarea id="field-reason" rows="3" placeholder="Jelaskan alasan meninggalkan lingkungan sekolah..." required></textarea>
          </div>
        </div>
      `;
    }

    if (type === 'hijau') {
      return `
        <div class="form-grid">
          <div class="form-group">
            <label for="field-timerange">Waktu Kedatangan Aktual</label>
            <input id="field-timerange" type="text" value="Tiba pukul 07:20 WIB" required />
          </div>
          <div class="form-group">
            <label for="hijau-gate">Lokasi Pencatatan</label>
            <input id="hijau-gate" type="text" value="Gerbang Utama Sekolah" required />
          </div>
          <div class="form-group full">
            <label for="field-reason">Alasan Keterlambatan</label>
            <textarea id="field-reason" rows="3" placeholder="Tuliskan penyebab keterlambatan secara jujur..." required></textarea>
          </div>
        </div>
      `;
    }

    // merah
    return `
      <div class="form-grid">
        <div class="form-group">
          <label for="merah-category">Jenis Pelanggaran Tata Tertib</label>
          <input id="merah-category" type="text" placeholder="Contoh: Atribut seragam tidak lengkap / Ponsel saat KBM" required />
        </div>
        <div class="form-group">
          <label for="field-timerange">Waktu Kejadian</label>
          <input id="field-timerange" type="text" value="12 Des 2026, 10:25 WIB" required />
        </div>
        <div class="form-group full">
          <label for="field-reason">Kronologi / Catatan Kejadian</label>
          <textarea id="field-reason" rows="3" placeholder="Tuliskan kronologi pelanggaran untuk dicatat Kesiswaan..." required></textarea>
        </div>
      </div>
    `;
  }

  function handleSiswaSubmit(type) {
    const reason = document.getElementById('field-reason').value.trim();
    const timeRange = document.getElementById('field-timerange').value.trim();
    const newId = `EZ-2026-0${109 + state.records.length}`;
    const student = DATA.roles.siswa;

    const newRecord = {
      id: newId,
      studentName: student.name,
      studentNis: '2425026',
      studentClass: '12.3',
      letterType: type,
      subType: '',
      title: '',
      reason,
      createdAt: formatNow(),
      timeRange,
      deadline: type === 'kuning' || type === 'biru' ? '12 Des 2026, 16:00 WIB' : '-',
      autoSchedule: null,
      approvals: {},
      acknowledgedBy: null,
      acknowledgedAt: null,
      status: type === 'hijau' || type === 'merah' ? 'Menunggu Diketahui' : 'Menunggu Persetujuan',
      rejectionReason: '',
      proof: null,
      proofVerification: null
    };

    if (type === 'kuning') {
      const sub = document.getElementById('kuning-subtype').value;
      newRecord.subType = sub;
      if (sub === 'Keluar Kelas') {
        newRecord.title = `Izin Keluar Kelas — ${reason.slice(0, 48)}`;
        newRecord.autoSchedule = { ...DATA.currentSchedule };
        newRecord.approvals = {
          guru_piket: { approved: false, by: null, at: null },
          guru_mapel: { approved: false, by: null, at: null }
        };
      } else if (sub === 'Lainnya') {
        const customTitle = document.getElementById('kuning-other-title').value.trim() || 'Izin Lainnya';
        newRecord.title = customTitle;
        newRecord.approvals = {
          piket_or_struktural: { approved: false, by: null, at: null }
        };
      } else {
        newRecord.title = `Izin Beda Seragam — ${reason.slice(0, 48)}`;
        newRecord.approvals = {
          piket_or_struktural: { approved: false, by: null, at: null }
        };
      }
    } else if (type === 'biru') {
      const dest = document.getElementById('biru-destination').value.trim();
      const comp = document.getElementById('biru-companion').value.trim();
      newRecord.subType = 'Izin Keluar Sekolah';
      newRecord.title = `Izin Keluar Sekolah — ${dest}`;
      newRecord.destination = dest;
      newRecord.companion = comp || '-';
      newRecord.approvals = {
        struktural: { approved: false, by: null, at: null }
      };
    } else if (type === 'hijau') {
      newRecord.subType = 'Keterlambatan';
      newRecord.title = `Laporan Keterlambatan (${timeRange})`;
    } else {
      const cat = document.getElementById('merah-category').value.trim();
      newRecord.subType = 'Catatan Pelanggaran';
      newRecord.title = `Pelanggaran — ${cat}`;
    }

    state.records.unshift(newRecord);
    state.selectedRecordId = newId;
    state.expandedRecordId = newId;
    showToast(`Pengajuan ${newId} berhasil dikirim.`);
    navigateTo('riwayat', { recordId: newId });
  }

  function renderSiswaRiwayat() {
    const myRecords = state.records.filter((r) => isRecordRelevantToRole(r, 'siswa'));
    const f = state.riwayatFilter;

    const filtered = myRecords.filter((r) => {
      if (f === 'proses') {
        return r.status === 'Menunggu Persetujuan' || r.status === 'Menunggu Diketahui';
      }
      if (f === 'validasi') {
        return r.status === 'Disetujui - Menunggu Bukti' || r.status === 'Bukti Dikirim - Menunggu Verifikasi';
      }
      if (f === 'selesai') {
        return (
          r.status === 'Sudah Diketahui' ||
          r.status === 'Terverifikasi (Valid)' ||
          r.status === 'Ditolak' ||
          r.status === 'Bukti Tidak Valid'
        );
      }
      return true;
    });

    mainContent.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Riwayat Surat</h1>
          <p class="muted">Semua surat yang sedang diproses, menunggu validasi/bukti, dan sudah selesai.</p>
        </div>
        <button class="btn btn--outline" id="btn-riwayat-back">← Beranda</button>
      </div>

      <div class="tabs" role="tablist" aria-label="Filter Riwayat Surat">
        <button type="button" class="tab-btn ${f === 'all' ? 'active' : ''}" data-riwayat-filter="all">Semua (${myRecords.length})</button>
        <button type="button" class="tab-btn ${f === 'proses' ? 'active' : ''}" data-riwayat-filter="proses">Sedang Diproses</button>
        <button type="button" class="tab-btn ${f === 'validasi' ? 'active' : ''}" data-riwayat-filter="validasi">Bukti &amp; Validasi</button>
        <button type="button" class="tab-btn ${f === 'selesai' ? 'active' : ''}" data-riwayat-filter="selesai">Diterima / Selesai</button>
      </div>

      <div class="bubble-list">
        ${
          filtered.length === 0
            ? `<div class="card"><p class="muted">Belum ada surat pada kategori ini.</p></div>`
            : filtered.map((r) => renderSiswaBubble(r)).join('')
        }
      </div>
    `;

    document.getElementById('btn-riwayat-back').addEventListener('click', () => navigateTo('main'));

    mainContent.querySelectorAll('[data-riwayat-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.riwayatFilter = btn.dataset.riwayatFilter;
        renderSiswaRiwayat();
      });
    });

    mainContent.querySelectorAll('[data-toggle-bubble]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleBubble;
        state.expandedRecordId = state.expandedRecordId === id ? null : id;
        renderSiswaRiwayat();
      });
    });

    // Wire inline proof form if expanded record needs proof
    const expanded = filtered.find((r) => r.id === state.expandedRecordId);
    if (expanded && expanded.status === 'Disetujui - Menunggu Bukti') {
      mainContent.querySelectorAll('[data-proof-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.proofForm.mode = btn.dataset.proofMode;
          renderSiswaRiwayat();
        });
      });

      const fileInput = document.getElementById('proof-file-input');
      if (fileInput) {
        fileInput.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (!file) return;
          state.proofForm.fileName = file.name;
          if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (ev) => {
              state.proofForm.previewUrl = ev.target.result;
              renderSiswaRiwayat();
            };
            reader.readAsDataURL(file);
          } else {
            state.proofForm.previewUrl = '';
            renderSiswaRiwayat();
          }
        });
      }

      const proofForm = document.getElementById('submit-proof-form');
      if (proofForm) {
        proofForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const mode = state.proofForm.mode;
          const note = document.getElementById('proof-note-input').value.trim();
          const linkVal = document.getElementById('proof-link-input')?.value.trim() || '';

          expanded.proof = {
            type: mode,
            fileName: mode === 'file' ? state.proofForm.fileName || 'foto_bukti_aktivitas.jpg' : '',
            previewUrl: mode === 'file' ? state.proofForm.previewUrl : '',
            linkUrl: linkVal,
            note: note || 'Bukti aktivitas telah dilampirkan.'
          };
          expanded.status = 'Bukti Dikirim - Menunggu Verifikasi';
          state.proofForm = { mode: 'file', fileName: '', previewUrl: '' };

          showToast(`Bukti untuk ${expanded.id} berhasil dikirim.`);
          renderShell();
        });
      }
    }
  }

  function renderSiswaBubble(r) {
    const isExpanded = state.expandedRecordId === r.id;
    const needProof = r.status === 'Disetujui - Menunggu Bukti';
    const mode = state.proofForm.mode;

    return `
      <div class="letter-bubble letter-bubble--${r.letterType}">
        <div class="letter-bubble__row">
          <div class="letter-bubble__body">
            <div class="letter-bubble__top">
              <span class="letter-bubble__code">${r.id}</span>
              ${getLetterPill(r.letterType)}
              ${getStatusPill(r.status)}
            </div>
            <div class="letter-bubble__title">${escapeHtml(r.title)}</div>
            <div class="letter-bubble__meta">${escapeHtml(r.subType)} · ${escapeHtml(r.createdAt)}${r.deadline && r.deadline !== '-' ? ` · Tenggat: ${escapeHtml(r.deadline)}` : ''}</div>
          </div>
          <div class="letter-bubble__actions">
            ${
              needProof
                ? `<button class="btn btn--primary btn--sm" data-toggle-bubble="${r.id}">${isExpanded ? 'Tutup' : 'Kirim Bukti'}</button>`
                : `<button class="btn btn--secondary btn--sm" data-toggle-bubble="${r.id}">${isExpanded ? 'Tutup' : 'Detail'}</button>`
            }
          </div>
        </div>

        ${
          isExpanded
            ? `
          <div class="letter-bubble__drawer">
            <div class="detail-grid">
              <div class="detail-item"><small>Waktu / Durasi</small><strong>${escapeHtml(r.timeRange)}</strong></div>
              <div class="detail-item"><small>Alasan</small><strong>${escapeHtml(r.reason)}</strong></div>
            </div>

            ${
              r.autoSchedule
                ? `<div class="callout" style="margin-bottom:0.85rem;">
                    <strong>Jadwal:</strong> ${escapeHtml(r.autoSchedule.subject)} · ${escapeHtml(r.autoSchedule.teacher)}
                  </div>`
                : ''
            }

            ${
              r.status === 'Ditolak'
                ? `<div class="callout callout--danger" style="margin-bottom:0.85rem;">
                    <strong>Alasan Penolakan:</strong> ${escapeHtml(r.rejectionReason)}
                  </div>`
                : ''
            }

            <div class="stepper">
              ${renderProgressSteps(r)}
            </div>

            ${
              needProof
                ? `
              <div style="margin-top:1rem; padding-top:1rem; border-top:1px dashed var(--border-earthy);">
                <h3 style="margin-bottom:0.65rem;">Kirim Bukti Hasil (Tenggat: ${escapeHtml(r.deadline)})</h3>
                <div class="tabs" role="tablist" aria-label="Format Bukti">
                  <button type="button" class="tab-btn ${mode === 'file' ? 'active' : ''}" data-proof-mode="file">Upload Foto / File</button>
                  <button type="button" class="tab-btn ${mode === 'link' ? 'active' : ''}" data-proof-mode="link">Tautan / Link</button>
                  <button type="button" class="tab-btn ${mode === 'other' ? 'active' : ''}" data-proof-mode="other">Catatan / Bentuk Lain</button>
                </div>
                <form id="submit-proof-form" class="form-stack">
                  ${
                    mode === 'file'
                      ? `
                    <div class="form-group">
                      <label for="proof-file-input">Pilih Foto atau Dokumen</label>
                      <input id="proof-file-input" type="file" accept="image/*,.pdf,.doc,.docx" />
                    </div>
                    ${
                      state.proofForm.previewUrl
                        ? `<div class="proof-preview-box"><strong>${escapeHtml(state.proofForm.fileName)}</strong><img src="${state.proofForm.previewUrl}" alt="Pratinjau bukti" class="proof-preview-img" /></div>`
                        : state.proofForm.fileName
                        ? `<div class="proof-preview-box">File dipilih: <strong>${escapeHtml(state.proofForm.fileName)}</strong></div>`
                        : ''
                    }
                  `
                      : ''
                  }
                  ${
                    mode === 'link'
                      ? `
                    <div class="form-group">
                      <label for="proof-link-input">Tautan / URL Bukti</label>
                      <input id="proof-link-input" type="url" placeholder="https://drive.google.com/..." required />
                    </div>
                  `
                      : ''
                  }
                  <div class="form-group">
                    <label for="proof-note-input">${mode === 'other' ? 'Deskripsi Bukti (Wajib)' : 'Catatan Tambahan'}</label>
                    <textarea id="proof-note-input" rows="2" placeholder="Keterangan singkat hasil aktivitas..." ${mode === 'other' ? 'required' : ''}></textarea>
                  </div>
                  <div style="display:flex; justify-content:flex-end;">
                    <button type="submit" class="btn btn--primary">Kirim Bukti</button>
                  </div>
                </form>
              </div>
            `
                : r.proof
                ? `<div class="proof-preview-box">
                    <strong>Bukti Terkirim:</strong> ${r.proof.fileName ? escapeHtml(r.proof.fileName) : r.proof.linkUrl ? `<a href="${escapeHtml(r.proof.linkUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.proof.linkUrl)}</a>` : 'Catatan'}
                    <div class="muted" style="margin-top:0.25rem;">${escapeHtml(r.proof.note)}</div>
                  </div>`
                : ''
            }
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  function renderProgressSteps(record) {
    const isRejected = record.status === 'Ditolak';

    if (record.letterType === 'hijau' || record.letterType === 'merah') {
      const ack = record.status === 'Sudah Diketahui';
      return `
        <div class="step-row done">
          <div class="step-icon">1</div>
          <div>
            <strong>Laporan Dikirim Siswa</strong>
            <div class="muted">Masuk langsung ke antrean penanggung jawab tanpa alur setuju/tolak.</div>
          </div>
        </div>
        <div class="step-row ${ack ? 'done' : ''}">
          <div class="step-icon">${ack ? '✓' : '2'}</div>
          <div>
            <strong>Status "Sudah Diketahui"</strong>
            <div class="muted">${
              ack
                ? `Ditandai oleh ${escapeHtml(record.acknowledgedBy)} pada ${escapeHtml(record.acknowledgedAt)}`
                : 'Menunggu Guru Piket / Guru Kesiswaan / Struktural menandai sudah diketahui.'
            }</div>
          </div>
        </div>
      `;
    }

    const steps = [];
    if (record.letterType === 'kuning' && record.subType === 'Keluar Kelas') {
      const piketDone = record.approvals.guru_piket?.approved;
      const mapelDone = record.approvals.guru_mapel?.approved;
      steps.push(`
        <div class="step-row ${piketDone ? 'done' : isRejected ? 'rejected' : ''}">
          <div class="step-icon">${piketDone ? '✓' : '1'}</div>
          <div>
            <strong>Persetujuan Guru Piket (Urutan Bebas)</strong>
            <div class="muted">${
              piketDone
                ? `Disetujui oleh ${escapeHtml(record.approvals.guru_piket.by)} (${escapeHtml(record.approvals.guru_piket.at)})`
                : 'Menunggu persetujuan Guru Piket.'
            }</div>
          </div>
        </div>
        <div class="step-row ${mapelDone ? 'done' : isRejected ? 'rejected' : ''}">
          <div class="step-icon">${mapelDone ? '✓' : '2'}</div>
          <div>
            <strong>Persetujuan Guru Mapel Saat Ini (Urutan Bebas)</strong>
            <div class="muted">${
              mapelDone
                ? `Disetujui oleh ${escapeHtml(record.approvals.guru_mapel.by)} (${escapeHtml(record.approvals.guru_mapel.at)})`
                : `Menunggu persetujuan ${escapeHtml(record.autoSchedule?.teacher || 'Guru Mapel')}.`
            }</div>
          </div>
        </div>
      `);
    } else if (record.letterType === 'kuning') {
      const done = record.approvals.piket_or_struktural?.approved;
      steps.push(`
        <div class="step-row ${done ? 'done' : isRejected ? 'rejected' : ''}">
          <div class="step-icon">${done ? '✓' : '1'}</div>
          <div>
            <strong>Persetujuan Guru Piket / Struktural</strong>
            <div class="muted">${
              done
                ? `Disetujui oleh ${escapeHtml(record.approvals.piket_or_struktural.by)}`
                : isRejected
                ? 'Pengajuan ditolak.'
                : 'Menunggu persetujuan Guru Piket atau Struktural.'
            }</div>
          </div>
        </div>
      `);
    } else if (record.letterType === 'biru') {
      const done = record.approvals.struktural?.approved;
      steps.push(`
        <div class="step-row ${done ? 'done' : isRejected ? 'rejected' : ''}">
          <div class="step-icon">${done ? '✓' : '1'}</div>
          <div>
            <strong>Persetujuan Struktural</strong>
            <div class="muted">${
              done
                ? `Disetujui oleh ${escapeHtml(record.approvals.struktural.by)}`
                : isRejected
                ? 'Pengajuan ditolak.'
                : 'Menunggu persetujuan pihak Struktural.'
            }</div>
          </div>
        </div>
      `);
    }

    const proofSent = Boolean(record.proof);
    const verified = record.status === 'Terverifikasi (Valid)';
    const invalid = record.status === 'Bukti Tidak Valid';

    steps.push(`
      <div class="step-row ${proofSent ? 'done' : ''}">
        <div class="step-icon">${proofSent ? '✓' : '•'}</div>
        <div>
          <strong>Pengumpulan Bukti Hasil Aktivitas</strong>
          <div class="muted">${
            proofSent ? 'Bukti hasil sudah dikirimkan oleh siswa.' : `Wajib dikirim sebelum ${escapeHtml(record.deadline)}.`
          }</div>
        </div>
      </div>
      <div class="step-row ${verified ? 'done' : invalid ? 'rejected' : ''}">
        <div class="step-icon">${verified ? '✓' : invalid ? '!' : '•'}</div>
        <div>
          <strong>Verifikasi Bukti Hasil (Valid / Tidak Valid)</strong>
          <div class="muted">${
            verified
              ? 'Bukti dinyatakan Valid oleh peninjau.'
              : invalid
              ? 'Bukti dinyatakan Tidak Valid. Dapat memicu sanksi tata tertib.'
              : 'Menunggu pemeriksaan guru/struktural.'
          }</div>
        </div>
      </div>
    `);

    return steps.join('');
  }

  // ======================== STAFF (GURU / PIKET / MAPEL / KESISWAAN / STRUKTURAL) ========================
  function renderStaffMain() {
    const roleId = state.currentRole;
    const role = DATA.roles[roleId];
    const relevant = state.records.filter((r) => isRecordRelevantToRole(r, roleId));
    const pendingActions = relevant.filter((r) => needsActionFromRole(r, roleId));
    const pendingProofs = relevant.filter(
      (r) => canVerifyProof(r, roleId) && r.status === 'Bukti Dikirim - Menunggu Verifikasi'
    );
    const completedCount = relevant.filter(
      (r) => r.status === 'Sudah Diketahui' || r.status === 'Terverifikasi (Valid)'
    ).length;

    mainContent.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Beranda ${escapeHtml(role.label)}</h1>
        </div>
        <button class="btn btn--primary" id="btn-staff-open-queue">Lihat Semua Antrean →</button>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-card__label">Menunggu Aksi</div>
          <div class="stat-card__value">${pendingActions.length}</div>
        </div>
        ${
          roleId !== 'guru_kesiswaan'
            ? `
        <div class="stat-card">
          <div class="stat-card__label">Verifikasi Bukti</div>
          <div class="stat-card__value">${pendingProofs.length}</div>
        </div>`
            : ''
        }
        <div class="stat-card">
          <div class="stat-card__label">Total Surat</div>
          <div class="stat-card__value">${relevant.length}</div>
        </div>
      </div>

      <div class="card">
        <div class="card__header">
          <h2>Antrean Prioritas</h2>
        </div>
        ${
          pendingActions.length === 0
            ? `<p class="muted">Tidak ada antrean tertunda.</p>`
            : `<div class="bubble-list">
                ${pendingActions
                  .map(
                    (r) => `
                  <div class="letter-bubble letter-bubble--${r.letterType}">
                    <div class="letter-bubble__row">
                      <div class="letter-bubble__body">
                        <div class="letter-bubble__top">
                          <span class="letter-bubble__code">${r.id}</span>
                          ${getLetterPill(r.letterType)}
                          ${getStatusPill(r.status)}
                        </div>
                        <div class="letter-bubble__title">${escapeHtml(r.title)}</div>
                        <div class="letter-bubble__meta">${escapeHtml(r.studentName)} · Kelas ${escapeHtml(r.studentClass)} · ${escapeHtml(r.createdAt)}</div>
                      </div>
                      <div class="letter-bubble__actions">
                        <button class="btn btn--primary btn--sm" data-open-approval="${r.id}">Proses</button>
                      </div>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>
    `;

    document.getElementById('btn-staff-open-queue').addEventListener('click', () => {
      state.expandedRecordId = null;
      navigateTo('antrean');
    });
    mainContent.querySelectorAll('[data-open-approval]').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo('antrean', { recordId: btn.dataset.openApproval }));
    });
  }

  function renderStaffAntrean() {
    const roleId = state.currentRole;
    const role = DATA.roles[roleId];
    let list = state.records.filter((r) => needsActionFromRole(r, roleId));

    if (state.filters.letterType !== 'all') {
      list = list.filter((r) => r.letterType === state.filters.letterType);
    }
    if (state.filters.search.trim()) {
      const q = state.filters.search.toLowerCase();
      list = list.filter(
        (r) =>
          r.studentName.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q)
      );
    }

    mainContent.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Antrean Surat</h1>
          <p class="muted">Daftar surat yang memerlukan tindakan Anda sebagai ${escapeHtml(role.label)}.</p>
        </div>
      </div>

      <div class="filter-bar">
        <input id="filter-search" type="search" placeholder="Cari nama / kode surat..." value="${escapeHtml(state.filters.search)}" />
        <select id="filter-letter">
          <option value="all">Semua Jenis Surat</option>
          <option value="kuning" ${state.filters.letterType === 'kuning' ? 'selected' : ''}>Kuning · Perizinan Biasa</option>
          <option value="biru" ${state.filters.letterType === 'biru' ? 'selected' : ''}>Biru · Keluar Sekolah</option>
          <option value="hijau" ${state.filters.letterType === 'hijau' ? 'selected' : ''}>Hijau · Keterlambatan</option>
          <option value="merah" ${state.filters.letterType === 'merah' ? 'selected' : ''}>Merah · Pelanggaran</option>
        </select>
      </div>

      <div class="bubble-list">
        ${
          list.length === 0
            ? `<div class="card"><p class="muted">Tidak ada surat yang perlu dikerjakan saat ini.</p></div>`
            : list.map((r) => renderStaffActionBubble(r, roleId)).join('')
        }
      </div>
    `;

    document.getElementById('filter-letter').addEventListener('change', (e) => {
      state.filters.letterType = e.target.value;
      renderStaffAntrean();
    });
    document.getElementById('filter-search').addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      renderStaffAntrean();
    });

    mainContent.querySelectorAll('[data-toggle-antrean]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleAntrean;
        state.expandedRecordId = state.expandedRecordId === id ? null : id;
        state.showRejectBox = false;
        renderStaffAntrean();
      });
    });

    const activeRecord = list.find((r) => r.id === state.expandedRecordId);
    if (!activeRecord) return;

    const ackBtn = document.getElementById('btn-mark-ack');
    if (ackBtn) {
      ackBtn.addEventListener('click', () => {
        activeRecord.status = 'Sudah Diketahui';
        activeRecord.acknowledgedBy = role.name;
        activeRecord.acknowledgedAt = formatNow();
        state.expandedRecordId = null;
        showToast(`${activeRecord.id} ditandai Sudah Diketahui.`);
        renderShell();
      });
    }

    const approveBtn = document.getElementById('btn-approve');
    if (approveBtn) {
      approveBtn.addEventListener('click', () => {
        const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
        if (activeRecord.letterType === 'kuning' && activeRecord.subType === 'Keluar Kelas') {
          if (roleId === 'guru_piket') {
            activeRecord.approvals.guru_piket = { approved: true, by: role.name, at: nowTime };
          } else if (roleId === 'guru_mapel') {
            activeRecord.approvals.guru_mapel = { approved: true, by: role.name, at: nowTime };
          } else if (roleId === 'struktural') {
            if (!activeRecord.approvals.guru_piket?.approved) {
              activeRecord.approvals.guru_piket = { approved: true, by: role.name, at: nowTime };
            }
            if (!activeRecord.approvals.guru_mapel?.approved) {
              activeRecord.approvals.guru_mapel = { approved: true, by: role.name, at: nowTime };
            }
          }
          if (activeRecord.approvals.guru_piket?.approved && activeRecord.approvals.guru_mapel?.approved) {
            activeRecord.status = 'Disetujui - Menunggu Bukti';
          }
        } else if (activeRecord.letterType === 'kuning') {
          activeRecord.approvals.piket_or_struktural = { approved: true, by: role.name, at: nowTime };
          activeRecord.status = 'Disetujui - Menunggu Bukti';
        } else if (activeRecord.letterType === 'biru') {
          activeRecord.approvals.struktural = { approved: true, by: role.name, at: nowTime };
          activeRecord.status = 'Disetujui - Menunggu Bukti';
        }
        state.expandedRecordId = null;
        showToast(`Persetujuan ${activeRecord.id} disimpan.`);
        renderShell();
      });
    }

    const toggleReject = document.getElementById('btn-toggle-reject');
    if (toggleReject) {
      toggleReject.addEventListener('click', () => {
        state.showRejectBox = !state.showRejectBox;
        renderStaffAntrean();
      });
    }

    const cancelReject = document.getElementById('btn-cancel-reject');
    if (cancelReject) {
      cancelReject.addEventListener('click', () => {
        state.showRejectBox = false;
        renderStaffAntrean();
      });
    }

    const rejectForm = document.getElementById('reject-reason-form');
    if (rejectForm) {
      rejectForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const reason = document.getElementById('reject-reason-input').value.trim();
        if (!reason) return;
        activeRecord.status = 'Ditolak';
        activeRecord.rejectionReason = `${reason} (Ditolak oleh ${role.name})`;
        state.showRejectBox = false;
        state.expandedRecordId = null;
        showToast(`Pengajuan ${activeRecord.id} ditolak.`);
        renderShell();
      });
    }
  }

  function renderStaffActionBubble(r, roleId) {
    const isExpanded = state.expandedRecordId === r.id;
    const isAckFlow = r.letterType === 'hijau' || r.letterType === 'merah';

    return `
      <div class="letter-bubble letter-bubble--${r.letterType}">
        <div class="letter-bubble__row">
          <div class="letter-bubble__body">
            <div class="letter-bubble__top">
              <span class="letter-bubble__code">${r.id}</span>
              ${getLetterPill(r.letterType)}
              ${getStatusPill(r.status)}
            </div>
            <div class="letter-bubble__title">${escapeHtml(r.title)}</div>
            <div class="letter-bubble__meta">${escapeHtml(r.studentName)} · Kelas ${escapeHtml(r.studentClass)} · ${escapeHtml(r.createdAt)}</div>
          </div>
          <div class="letter-bubble__actions">
            <button class="btn btn--primary btn--sm" data-toggle-antrean="${r.id}">${isExpanded ? 'Tutup' : 'Proses'}</button>
          </div>
        </div>

        ${
          isExpanded
            ? `
          <div class="letter-bubble__drawer">
            <div class="detail-grid">
              <div class="detail-item"><small>Sub-Jenis</small><strong>${escapeHtml(r.subType)}</strong></div>
              <div class="detail-item"><small>Waktu / Durasi</small><strong>${escapeHtml(r.timeRange)}</strong></div>
              <div class="detail-item"><small>Alasan / Kronologi</small><strong>${escapeHtml(r.reason)}</strong></div>
              <div class="detail-item"><small>Tenggat Bukti</small><strong>${escapeHtml(r.deadline)}</strong></div>
            </div>

            ${
              r.autoSchedule
                ? `<div class="auto-box" style="margin-bottom:0.85rem;">
                    <div class="auto-box__title">Jadwal Pelajaran Terkait</div>
                    <div><strong>${escapeHtml(r.autoSchedule.subject)}</strong> · ${escapeHtml(r.autoSchedule.teacher)}</div>
                  </div>`
                : ''
            }

            ${
              r.letterType === 'kuning' && r.subType === 'Keluar Kelas'
                ? `<div class="stepper">
                    <div class="step-row ${r.approvals.guru_piket?.approved ? 'done' : ''}">
                      <div class="step-icon">${r.approvals.guru_piket?.approved ? '✓' : '1'}</div>
                      <div><strong>Guru Piket:</strong> ${r.approvals.guru_piket?.approved ? `Disetujui (${r.approvals.guru_piket.by})` : 'Belum disetujui'}</div>
                    </div>
                    <div class="step-row ${r.approvals.guru_mapel?.approved ? 'done' : ''}">
                      <div class="step-icon">${r.approvals.guru_mapel?.approved ? '✓' : '2'}</div>
                      <div><strong>Guru Mapel:</strong> ${r.approvals.guru_mapel?.approved ? `Disetujui (${r.approvals.guru_mapel.by})` : 'Belum disetujui'}</div>
                    </div>
                  </div>`
                : ''
            }

            <div style="margin-top:1rem; padding-top:0.85rem; border-top:1px dashed var(--border-earthy);">
              ${
                isAckFlow
                  ? `<button class="btn btn--primary" id="btn-mark-ack">✓ Tandai Sudah Diketahui</button>`
                  : `
                    <div style="display:flex; gap:0.75rem; flex-wrap:wrap;">
                      <button class="btn btn--primary" id="btn-approve">✓ Setujui</button>
                      <button class="btn btn--danger" id="btn-toggle-reject">✕ Tolak</button>
                    </div>
                    ${
                      state.showRejectBox
                        ? `
                      <form id="reject-reason-form" class="form-stack" style="margin-top:0.85rem; padding:0.9rem; background:var(--merah-bg); border-radius:var(--radius-sm); border:1px solid var(--merah-border);">
                        <div class="form-group">
                          <label for="reject-reason-input">Alasan Penolakan (Wajib)</label>
                          <textarea id="reject-reason-input" rows="2" placeholder="Tuliskan alasan penolakan..." required></textarea>
                        </div>
                        <div style="display:flex; gap:0.5rem;">
                          <button type="submit" class="btn btn--danger btn--sm">Konfirmasi Tolak</button>
                          <button type="button" class="btn btn--outline btn--sm" id="btn-cancel-reject">Batal</button>
                        </div>
                      </form>
                    `
                        : ''
                    }
                  `
              }
            </div>
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  function renderStaffRiwayat() {
    let list = [...state.records];

    if (state.filters.letterType !== 'all') {
      list = list.filter((r) => r.letterType === state.filters.letterType);
    }
    if (state.filters.status !== 'all') {
      list = list.filter((r) => r.status === state.filters.status);
    }
    if (state.filters.search.trim()) {
      const q = state.filters.search.toLowerCase();
      list = list.filter(
        (r) =>
          r.studentName.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q)
      );
    }

    mainContent.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Riwayat Surat Siswa</h1>
          <p class="muted">Daftar seluruh surat yang dibuat oleh siswa (hanya lihat).</p>
        </div>
      </div>

      <div class="filter-bar">
        <input id="riwayat-search" type="search" placeholder="Cari nama siswa / kode surat..." value="${escapeHtml(state.filters.search)}" />
        <select id="riwayat-letter">
          <option value="all">Semua Jenis Surat</option>
          <option value="kuning" ${state.filters.letterType === 'kuning' ? 'selected' : ''}>Kuning · Perizinan Biasa</option>
          <option value="biru" ${state.filters.letterType === 'biru' ? 'selected' : ''}>Biru · Keluar Sekolah</option>
          <option value="hijau" ${state.filters.letterType === 'hijau' ? 'selected' : ''}>Hijau · Keterlambatan</option>
          <option value="merah" ${state.filters.letterType === 'merah' ? 'selected' : ''}>Merah · Pelanggaran</option>
        </select>
        <select id="riwayat-status">
          <option value="all">Semua Status</option>
          <option value="Menunggu Persetujuan" ${state.filters.status === 'Menunggu Persetujuan' ? 'selected' : ''}>Menunggu Persetujuan</option>
          <option value="Menunggu Diketahui" ${state.filters.status === 'Menunggu Diketahui' ? 'selected' : ''}>Menunggu Diketahui</option>
          <option value="Sudah Diketahui" ${state.filters.status === 'Sudah Diketahui' ? 'selected' : ''}>Sudah Diketahui</option>
          <option value="Disetujui - Menunggu Bukti" ${state.filters.status === 'Disetujui - Menunggu Bukti' ? 'selected' : ''}>Disetujui - Menunggu Bukti</option>
          <option value="Bukti Dikirim - Menunggu Verifikasi" ${state.filters.status === 'Bukti Dikirim - Menunggu Verifikasi' ? 'selected' : ''}>Menunggu Verifikasi Bukti</option>
          <option value="Terverifikasi (Valid)" ${state.filters.status === 'Terverifikasi (Valid)' ? 'selected' : ''}>Terverifikasi (Valid)</option>
          <option value="Ditolak" ${state.filters.status === 'Ditolak' ? 'selected' : ''}>Ditolak</option>
        </select>
      </div>

      <div class="bubble-list">
        ${
          list.length === 0
            ? `<div class="card"><p class="muted">Tidak ada surat yang cocok dengan filter.</p></div>`
            : list
                .map((r) => {
                  const isExpanded = state.expandedRecordId === r.id;
                  return `
                <div class="letter-bubble letter-bubble--${r.letterType}">
                  <div class="letter-bubble__row">
                    <div class="letter-bubble__body">
                      <div class="letter-bubble__top">
                        <span class="letter-bubble__code">${r.id}</span>
                        ${getLetterPill(r.letterType)}
                        ${getStatusPill(r.status)}
                      </div>
                      <div class="letter-bubble__title">${escapeHtml(r.title)}</div>
                      <div class="letter-bubble__meta">${escapeHtml(r.studentName)} · Kelas ${escapeHtml(r.studentClass)} · ${escapeHtml(r.createdAt)}</div>
                    </div>
                    <div class="letter-bubble__actions">
                      <button class="btn btn--secondary btn--sm" data-toggle-riwayat-guru="${r.id}">${isExpanded ? 'Tutup' : 'Detail'}</button>
                    </div>
                  </div>
                  ${
                    isExpanded
                      ? `
                    <div class="letter-bubble__drawer">
                      <div class="detail-grid">
                        <div class="detail-item"><small>Sub-Jenis</small><strong>${escapeHtml(r.subType)}</strong></div>
                        <div class="detail-item"><small>Waktu / Durasi</small><strong>${escapeHtml(r.timeRange)}</strong></div>
                        <div class="detail-item"><small>Alasan / Kronologi</small><strong>${escapeHtml(r.reason)}</strong></div>
                        <div class="detail-item"><small>Tenggat Bukti</small><strong>${escapeHtml(r.deadline)}</strong></div>
                      </div>
                      ${
                        r.status === 'Ditolak'
                          ? `<div class="callout callout--danger" style="margin-bottom:0.85rem;"><strong>Alasan Penolakan:</strong> ${escapeHtml(r.rejectionReason)}</div>`
                          : ''
                      }
                      <div class="stepper">${renderProgressSteps(r)}</div>
                    </div>
                  `
                      : ''
                  }
                </div>
              `;
                })
                .join('')
        }
      </div>
    `;

    document.getElementById('riwayat-letter').addEventListener('change', (e) => {
      state.filters.letterType = e.target.value;
      renderStaffRiwayat();
    });
    document.getElementById('riwayat-status').addEventListener('change', (e) => {
      state.filters.status = e.target.value;
      renderStaffRiwayat();
    });
    document.getElementById('riwayat-search').addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      renderStaffRiwayat();
    });

    mainContent.querySelectorAll('[data-toggle-riwayat-guru]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleRiwayatGuru;
        state.expandedRecordId = state.expandedRecordId === id ? null : id;
        renderStaffRiwayat();
      });
    });
  }

  function renderStaffProofReview() {
    const roleId = state.currentRole;
    const role = DATA.roles[roleId];
    const proofRecords = state.records.filter(
      (r) => canVerifyProof(r, roleId) && r.proof !== null
    );

    mainContent.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Verifikasi Bukti</h1>
          <p class="muted">Periksa bukti hasil siswa dan tentukan Valid atau Tidak Valid.</p>
        </div>
      </div>

      <div class="bubble-list">
        ${
          proofRecords.length === 0
            ? `<div class="card"><p class="muted">Belum ada bukti hasil siswa yang masuk.</p></div>`
            : proofRecords
                .map((r) => {
                  const isExpanded = state.expandedRecordId === r.id;
                  const proof = r.proof;
                  return `
                <div class="letter-bubble letter-bubble--${r.letterType}">
                  <div class="letter-bubble__row">
                    <div class="letter-bubble__body">
                      <div class="letter-bubble__top">
                        <span class="letter-bubble__code">${r.id}</span>
                        ${getLetterPill(r.letterType)}
                        ${getStatusPill(r.status)}
                      </div>
                      <div class="letter-bubble__title">${escapeHtml(r.title)}</div>
                      <div class="letter-bubble__meta">${escapeHtml(r.studentName)} · Kelas ${escapeHtml(r.studentClass)} · ${escapeHtml(r.createdAt)}</div>
                    </div>
                    <div class="letter-bubble__actions">
                      <button class="btn ${r.status === 'Bukti Dikirim - Menunggu Verifikasi' ? 'btn--primary' : 'btn--secondary'} btn--sm" data-toggle-proof-review="${r.id}">${isExpanded ? 'Tutup' : 'Cek Bukti'}</button>
                    </div>
                  </div>
                  ${
                    isExpanded
                      ? `
                    <div class="letter-bubble__drawer">
                      <div class="proof-preview-box">
                        <strong>Lampiran Bukti (${proof.type === 'file' ? 'Foto / File' : proof.type === 'link' ? 'Tautan / Link' : 'Catatan / Bentuk Lain'}):</strong>
                        ${proof.fileName ? `<p style="margin-top:0.4rem;">File: <strong>${escapeHtml(proof.fileName)}</strong></p>` : ''}
                        ${proof.previewUrl ? `<img src="${proof.previewUrl}" alt="Bukti siswa" class="proof-preview-img" />` : ''}
                        ${
                          proof.linkUrl
                            ? `<p style="margin-top:0.4rem;">Tautan: <a href="${escapeHtml(proof.linkUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(proof.linkUrl)}</a></p>`
                            : ''
                        }
                        <p style="margin-top:0.5rem;"><strong>Catatan Siswa:</strong> ${escapeHtml(proof.note)}</p>
                      </div>

                      ${
                        r.status === 'Bukti Dikirim - Menunggu Verifikasi'
                          ? `
                        <div style="display:flex; gap:0.75rem; flex-wrap:wrap; margin-top:0.85rem;">
                          <button class="btn btn--primary" id="btn-verify-valid">✓ Tandai Valid</button>
                          <button class="btn btn--danger" id="btn-verify-invalid">✕ Tandai Tidak Valid</button>
                        </div>
                      `
                          : `<div class="callout" style="margin-top:0.85rem;">
                              <strong>Hasil Verifikasi:</strong> ${escapeHtml(r.status)} ${r.proofVerification?.by ? `oleh ${escapeHtml(r.proofVerification.by)}` : ''}
                            </div>`
                      }
                    </div>
                  `
                      : ''
                  }
                </div>
              `;
                })
                .join('')
        }
      </div>
    `;

    mainContent.querySelectorAll('[data-toggle-proof-review]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleProofReview;
        state.expandedRecordId = state.expandedRecordId === id ? null : id;
        renderStaffProofReview();
      });
    });

    const activeRecord = proofRecords.find((r) => r.id === state.expandedRecordId);
    if (!activeRecord) return;

    const validBtn = document.getElementById('btn-verify-valid');
    if (validBtn) {
      validBtn.addEventListener('click', () => {
        activeRecord.status = 'Terverifikasi (Valid)';
        activeRecord.proofVerification = { valid: true, by: role.name, at: formatNow() };
        state.expandedRecordId = null;
        showToast(`Bukti ${activeRecord.id} diverifikasi Valid.`);
        renderShell();
      });
    }

    const invalidBtn = document.getElementById('btn-verify-invalid');
    if (invalidBtn) {
      invalidBtn.addEventListener('click', () => {
        activeRecord.status = 'Bukti Tidak Valid';
        activeRecord.proofVerification = { valid: false, by: role.name, at: formatNow() };
        state.expandedRecordId = null;
        showToast(`Bukti ${activeRecord.id} ditandai Tidak Valid.`);
        renderShell();
      });
    }
  }

  // ======================== SHARED PROFILE PAGE ========================
  function renderProfilePage() {
    const role = DATA.roles[state.currentRole];

    mainContent.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Profil Akun</h1>
        </div>
      </div>

      <div class="card">
        <div style="display:flex; align-items:center; gap:1rem; margin-bottom:1.25rem;">
          <div class="avatar" style="width:56px; height:56px; font-size:1.2rem;">${role.avatar}</div>
          <div>
            <h2 style="margin:0;">${escapeHtml(role.name)}</h2>
            <span class="pill pill--sage">${escapeHtml(role.label)}</span>
          </div>
        </div>

        <div class="detail-grid">
          <div class="detail-item"><small>Nomor Identitas</small><strong>${escapeHtml(role.identityNumber)}</strong></div>
          <div class="detail-item"><small>Email Sekolah</small><strong>${escapeHtml(role.email)}</strong></div>
          <div class="detail-item"><small>Kelas / Unit</small><strong>${escapeHtml(role.unit)}</strong></div>
          <div class="detail-item"><small>Peran Sistem</small><strong>${escapeHtml(role.label)}</strong></div>
        </div>

        <div class="callout" style="margin-top:1rem;">
          <strong>Wewenang Role:</strong> ${escapeHtml(role.authority)}
        </div>

        <div style="margin-top:1.5rem; display:flex; gap:0.75rem;">
          <button class="btn btn--outline" id="btn-profile-back">← Kembali ke Beranda</button>
          <button class="btn btn--danger" id="btn-profile-logout">Log Out</button>
        </div>
      </div>
    `;

    document.getElementById('btn-profile-back').addEventListener('click', () => navigateTo('main'));
    document.getElementById('btn-profile-logout').addEventListener('click', () => {
      switchScreen('login');
      showToast('Anda telah keluar dari sesi.');
    });
  }

  // ======================== EVENT WIRING ========================
  document.getElementById('btn-splash-enter').addEventListener('click', () => switchScreen('login'));
  document.getElementById('btn-back-splash').addEventListener('click', () => switchScreen('splash'));

  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const roleId = document.getElementById('login-role-select').value;
    loginAs(roleId);
  });

  document.querySelectorAll('.quick-role-btn').forEach((btn) => {
    btn.addEventListener('click', () => loginAs(btn.dataset.role));
  });

  globalRoleSwitcher.addEventListener('change', (e) => {
    loginAs(e.target.value);
  });

  document.getElementById('btn-topbar-profile').addEventListener('click', () => navigateTo('profile'));
  document.getElementById('btn-logout').addEventListener('click', () => {
    switchScreen('login');
    showToast('Anda telah keluar dari sesi.');
  });

  document.getElementById('btn-mobile-menu').addEventListener('click', () => {
    sidebar.classList.toggle('open');
  });

  // Start on Splash Screen
  switchScreen('splash');
})();
