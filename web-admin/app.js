(() => {
  const API_BASE = '/api/v1';
  const STORAGE_KEY = 'yoga_portal_session_v1';

  const state = {
    token: null,
    roleMode: null, // 'ADMIN' | 'TEACHER' | 'STUDIO_OWNER'
    user: null,
    activeAdminTab: 'lessons',
    lessons: [],
    programs: [],
    poses: [],
    categories: [],
    styles: [],
    adminTeachers: [],
    adminStudios: [],
    myTeacher: null,
    myStudios: [],
  };

  const BUNDLED_POSE_SLUGS = new Set([
    'tu-the-trai-nui-tadasana',
    'tu-the-em-be-balasana',
    'tu-the-meo-bo-marjaryasana-bitilasana',
    'tu-the-cho-up-mat-adho-mukha-svanasana',
    'tu-the-ran-ho-mang-bhujangasana',
    'tu-the-chien-binh-1-virabhadrasana-i',
    'tu-the-chien-binh-2-virabhadrasana-ii',
    'tu-the-tam-giac-trikonasana',
    'tu-the-cai-cay-vrikshasana',
    'tu-the-canh-buom-baddha-konasana',
    'tu-the-ngoi-gap-nguoi-paschimottanasana',
    'tu-the-cay-cau-setu-bandhasana',
    'tu-the-xac-chet-savasana',
    'tu-the-con-qua-bakasana',
  ]);

  function resolvePosePreviewUrl(pose) {
    const key = pose?.coverStorageKey;
    if (key) {
      if (key.startsWith('http://') || key.startsWith('https://') || key.startsWith('/uploads/')) {
        return key;
      }
    }
    if (pose?.slug && BUNDLED_POSE_SLUGS.has(pose.slug)) {
      return `/bundled-poses/${pose.slug}.jpg`;
    }
    return null;
  }

  const DIFF_LABELS = {
    BEGINNER: 'Mới bắt đầu',
    BASIC: 'Cơ bản',
    INTERMEDIATE: 'Trung cấp',
    ADVANCED: 'Nâng cao',
  };

  const STATUS_LABELS = {
    APPROVED: 'Đã duyệt',
    VERIFIED: 'Đã xác minh',
    PENDING: 'Chờ duyệt',
    DRAFT: 'Nháp',
    REJECTED: 'Từ chối',
    SUSPENDED: 'Tạm ngưng',
    NOT_SUBMITTED: 'Chưa gửi chứng chỉ',
  };

  const $ = (id) => document.getElementById(id);

  function showToast(message, type = 'success') {
    const el = $('toast');
    el.textContent = message;
    el.className = `toast ${type}`;
    el.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.hidden = true;
    }, 3600);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugifyVi(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 120);
  }

  function extractYoutubeId(url) {
    if (!url) return null;
    const patterns = [
      /(?:youtube\.com\/watch\?v=)([_\-a-zA-Z0-9]{11})/,
      /(?:youtu\.be\/)([_\-a-zA-Z0-9]{11})/,
      /(?:youtube(?:-nocookie)?\.com\/embed\/)([_\-a-zA-Z0-9]{11})/,
      /(?:youtube\.com\/shorts\/)([_\-a-zA-Z0-9]{11})/,
    ];
    for (const regex of patterns) {
      const m = url.match(regex);
      if (m) return m[1];
    }
    return null;
  }

  function badgeHtml(status) {
    const cls = `badge badge-${String(status || '').toLowerCase()}`;
    return `<span class="${cls}">${escapeHtml(STATUS_LABELS[status] || status)}</span>`;
  }

  async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (state.token) {
      headers.Authorization = `Bearer ${state.token}`;
    }
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg =
        json?.error?.message ||
        json?.message ||
        `Lỗi API (${res.status})`;
      throw new Error(Array.isArray(msg) ? msg.join(', ') : msg);
    }
    return json.data !== undefined ? json.data : json;
  }

  function saveSession() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        token: state.token,
        roleMode: state.roleMode,
        user: state.user,
      }),
    );
  }

  function clearSession() {
    state.token = null;
    state.roleMode = null;
    state.user = null;
    localStorage.removeItem(STORAGE_KEY);
    renderShell();
  }

  async function loginAsRole(roleMode) {
    try {
      const names = {
        ADMIN: 'Anh Á (Quản trị viên)',
        TEACHER: 'Anh Á (Giáo viên Yoga)',
        STUDIO_OWNER: 'Anh Á (Chủ phòng tập)',
      };
      const data = await api('/auth/dev-login', {
        method: 'POST',
        body: {
          role: roleMode,
          displayName: names[roleMode] || 'Anh Á',
          deviceName: 'Web Admin Browser',
        },
      });
      state.token = data.accessToken;
      state.roleMode = roleMode;
      state.user = data.user;
      saveSession();
      renderShell();
      await loadCurrentWorkspace();
      showToast(`Đã chuyển sang tài khoản: ${data.user.displayName}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderShell() {
    document.querySelectorAll('.role-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.role === state.roleMode);
    });

    const loggedIn = Boolean(state.token && state.user);
    $('currentUserName').textContent = loggedIn ? state.user.displayName : 'Chưa đăng nhập';
    $('currentUserRoles').textContent = loggedIn
      ? `Vai trò: ${(state.user.roles || []).join(', ')}`
      : 'Chọn một vai trò ở trên để bắt đầu';
    $('logoutBtn').hidden = !loggedIn;

    $('welcomeSection').hidden = loggedIn;
    $('adminWorkspace').hidden = !loggedIn || state.roleMode !== 'ADMIN';
    $('teacherWorkspace').hidden = !loggedIn || state.roleMode !== 'TEACHER';
    $('studioWorkspace').hidden = !loggedIn || state.roleMode !== 'STUDIO_OWNER';
  }

  async function loadCurrentWorkspace() {
    if (!state.token) return;
    try {
      if (state.roleMode === 'ADMIN') {
        await Promise.all([
          loadAdminCatalogMeta(),
          loadAdminLessons(),
          loadAdminPrograms(),
          loadAdminPoses(),
          loadAdminTeachers(),
          loadAdminStudios(),
        ]);
      } else if (state.roleMode === 'TEACHER') {
        await loadMyTeacherWorkspace();
      } else if (state.roleMode === 'STUDIO_OWNER') {
        await loadMyStudios();
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ==================== ADMIN: LESSONS CRUD ====================
  async function loadAdminLessons() {
    const status = $('lessonStatusFilter').value;
    const qs = status ? `?reviewStatus=${encodeURIComponent(status)}` : '';
    state.lessons = await api(`/admin/learning/lessons${qs}`);
    renderAdminLessons();
  }

  function renderAdminLessons() {
    const search = $('lessonSearchInput').value.trim().toLowerCase();
    const list = state.lessons.filter(
      (l) =>
        !search ||
        l.title.toLowerCase().includes(search) ||
        (l.summary || '').toLowerCase().includes(search),
    );

    const approvedCount = state.lessons.filter((l) => l.reviewStatus === 'APPROVED').length;
    const pendingCount = state.lessons.filter((l) => l.reviewStatus === 'PENDING' || l.reviewStatus === 'DRAFT').length;

    $('lessonStats').innerHTML = `
      <div class="stat-card"><div class="stat-value">${state.lessons.length}</div><div class="stat-label">Tổng số bài học</div></div>
      <div class="stat-card"><div class="stat-value">${approvedCount}</div><div class="stat-label">Đã xuất bản lên App</div></div>
      <div class="stat-card"><div class="stat-value">${pendingCount}</div><div class="stat-label">Đang chờ duyệt / Nháp</div></div>
    `;

    const container = $('lessonsList');
    if (list.length === 0) {
      container.innerHTML = '<div class="empty-state">Chưa có bài học nào khớp bộ lọc.</div>';
      return;
    }

    container.innerHTML = list
      .map((l) => {
        const ytId = extractYoutubeId(l.videoUrl);
        const thumbHtml = ytId
          ? `<div class="thumb-wrap">
               <img src="https://i.ytimg.com/vi/${ytId}/hqdefault.jpg" alt="Thumbnail video" />
               <span class="thumb-badge">▶ YouTube • ${l.durationMinutes} phút</span>
             </div>`
          : '';
        const programsHtml = (l.programs || [])
          .map((p) => `<span class="chip">🗓️ ${escapeHtml(p.programTitle)} (Bài ${p.sequenceNo})</span>`)
          .join('');
        const posesHtml = (l.poses || [])
          .map((p) => `<span class="chip">🪷 ${p.sequenceNo}. ${escapeHtml(p.poseNameVi)}${p.holdSeconds ? ` (${p.holdSeconds}s)` : ''}</span>`)
          .join('');

        return `
          <article class="item-card" data-lesson-id="${l.id}">
            ${thumbHtml}
            <div class="item-head">
              <h3 class="item-title">${escapeHtml(l.title)}</h3>
              ${badgeHtml(l.reviewStatus)}
            </div>
            <div class="item-meta">
              <span>⏱️ ${l.durationMinutes} phút</span>
              <span>📊 ${escapeHtml(DIFF_LABELS[l.difficultyLevel] || l.difficultyLevel)}</span>
              ${l.videoUrl ? `<a href="${escapeHtml(l.videoUrl)}" target="_blank" rel="noopener">Mở video ↗</a>` : ''}
            </div>
            <p class="item-body">${escapeHtml(l.summary || l.content.slice(0, 140))}</p>
            <div class="chip-list">${programsHtml || '<span class="chip chip-warn">⚠️ Chưa gắn chương trình (chưa hiện trên App)</span>'}</div>
            ${posesHtml ? `<div class="chip-list">${posesHtml}</div>` : ''}
            <div class="card-actions">
              <button type="button" class="btn btn-sm btn-secondary" data-action="edit-lesson" data-id="${l.id}">✏️ Sửa</button>
              ${l.reviewStatus !== 'APPROVED' ? `<button type="button" class="btn btn-sm btn-primary" data-action="approve-lesson" data-id="${l.id}">✓ Duyệt</button>` : ''}
              ${l.reviewStatus !== 'REJECTED' ? `<button type="button" class="btn btn-sm btn-warning" data-action="reject-lesson" data-id="${l.id}">✕ Từ chối</button>` : ''}
              <button type="button" class="btn btn-sm btn-danger" data-action="delete-lesson" data-id="${l.id}">🗑️ Xóa</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function openModal(id) {
    $(id).hidden = false;
  }

  function closeModal(id) {
    $(id).hidden = true;
  }

  function renderVideoPreview(url) {
    const box = $('lessonVideoPreview');
    const ytId = extractYoutubeId(url);
    if (!ytId) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    box.innerHTML = `
      <img src="https://i.ytimg.com/vi/${ytId}/hqdefault.jpg" alt="YouTube preview" />
      <div>
        <div style="font-weight:600;font-size:13px;">Đã nhận diện video YouTube hợp lệ</div>
        <div class="muted">ID: ${escapeHtml(ytId)}</div>
      </div>
    `;
  }

  function addLessonPoseRow(selectedPoseId = '', holdSeconds = 45) {
    const container = $('lessonPoseRows');
    const row = document.createElement('div');
    row.className = 'builder-row';
    const options = state.poses
      .map(
        (p) =>
          `<option value="${p.id}" ${p.id === selectedPoseId ? 'selected' : ''}>${escapeHtml(p.nameVi)}${p.sanskritName ? ` (${escapeHtml(p.sanskritName)})` : ''}</option>`,
      )
      .join('');
    row.innerHTML = `
      <select class="input pose-select">${options}</select>
      <input type="number" class="input pose-hold" min="5" max="600" value="${holdSeconds ?? 45}" placeholder="Giây" title="Số giây giữ tư thế" />
      <button type="button" class="btn btn-sm btn-danger remove-row-btn">✕</button>
    `;
    row.querySelector('.remove-row-btn').addEventListener('click', () => row.remove());
    container.appendChild(row);
  }

  function openLessonModal(lesson = null) {
    $('lessonForm').reset();
    $('lessonId').value = lesson ? lesson.id : '';
    $('lessonModalTitle').textContent = lesson ? 'Chỉnh sửa bài học' : 'Thêm bài học mới';
    $('lessonTitle').value = lesson ? lesson.title : '';
    $('lessonSummary').value = lesson?.summary || '';
    $('lessonContent').value = lesson ? lesson.content : '';
    $('lessonVideoProvider').value = lesson?.videoProvider || 'YOUTUBE';
    $('lessonVideoUrl').value = lesson?.videoUrl || '';
    $('lessonDuration').value = lesson ? lesson.durationMinutes : 15;
    $('lessonDifficulty').value = lesson ? lesson.difficultyLevel : 'BEGINNER';

    const isCreate = !lesson;
    $('lessonCreateOnlyStatus').hidden = !isCreate;
    $('lessonAutoApproveWrap').hidden = !isCreate;
    $('lessonAutoApprove').checked = true;

    const progSelect = $('lessonProgramId');
    progSelect.innerHTML =
      '<option value="">— Chưa gắn chương trình —</option>' +
      state.programs
        .map((p) => `<option value="${p.id}">${escapeHtml(p.title)}</option>`)
        .join('');
    if (lesson && lesson.programs && lesson.programs.length > 0) {
      progSelect.value = lesson.programs[0].programId;
    }

    $('lessonPoseRows').innerHTML = '';
    if (lesson && lesson.poses && lesson.poses.length > 0) {
      lesson.poses.forEach((p) => addLessonPoseRow(p.poseId, p.holdSeconds ?? 45));
    }

    renderVideoPreview($('lessonVideoUrl').value);
    openModal('lessonModal');
  }

  async function handleLessonSubmit(e) {
    e.preventDefault();
    const id = $('lessonId').value;
    const videoUrl = $('lessonVideoUrl').value.trim();
    const videoProvider = $('lessonVideoProvider').value;

    const poses = Array.from($('lessonPoseRows').querySelectorAll('.builder-row')).map(
      (row, idx) => ({
        poseId: row.querySelector('.pose-select').value,
        sequenceNo: idx + 1,
        holdSeconds: Number(row.querySelector('.pose-hold').value) || 45,
      }),
    );

    const payload = {
      title: $('lessonTitle').value.trim(),
      summary: $('lessonSummary').value.trim() || undefined,
      content: $('lessonContent').value.trim(),
      durationMinutes: Number($('lessonDuration').value),
      difficultyLevel: $('lessonDifficulty').value,
      poses,
    };

    if (videoUrl) {
      payload.videoProvider = videoProvider || 'YOUTUBE';
      payload.videoUrl = videoUrl;
    } else if (id) {
      payload.videoProvider = null;
      payload.videoUrl = null;
    }

    try {
      const selectedProgramId = $('lessonProgramId').value;
      if (!id) {
        if (selectedProgramId) payload.programId = selectedProgramId;
        payload.initialStatus = $('lessonInitialStatus').value;
        const created = await api('/admin/learning/lessons', {
          method: 'POST',
          body: payload,
        });
        if ($('lessonAutoApprove').checked && created?.id) {
          await api(`/admin/content/lesson/${created.id}/approve`, { method: 'POST' });
        }
        showToast('Đã tạo bài học mới thành công!');
      } else {
        payload.programId = selectedProgramId || null;
        await api(`/admin/learning/lessons/${id}`, {
          method: 'PATCH',
          body: payload,
        });
        showToast('Đã cập nhật bài học!');
      }
      closeModal('lessonModal');
      await Promise.all([loadAdminLessons(), loadAdminPrograms()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ==================== ADMIN: PROGRAMS CRUD ====================
  async function loadAdminPrograms() {
    state.programs = await api('/admin/learning/programs');
    renderAdminPrograms();
  }

  function renderAdminPrograms() {
    const container = $('programsList');
    if (state.programs.length === 0) {
      container.innerHTML = '<div class="empty-state">Chưa có chương trình học nào.</div>';
      return;
    }

    container.innerHTML = state.programs
      .map((p) => {
        const lessonsHtml = (p.lessons || [])
          .map((l) => `<span class="chip">${l.sequenceNo}. ${escapeHtml(l.title)}</span>`)
          .join('');
        return `
          <article class="item-card">
            <div class="item-head">
              <h3 class="item-title">${escapeHtml(p.title)}</h3>
              ${badgeHtml(p.reviewStatus)}
            </div>
            <div class="item-meta">
              <span>📅 ${p.estimatedDays} ngày</span>
              <span>📊 ${escapeHtml(DIFF_LABELS[p.difficultyLevel] || p.difficultyLevel)}</span>
              <span>🎯 ${escapeHtml(p.goalType)}</span>
            </div>
            <p class="item-body">${escapeHtml(p.summary)}</p>
            <div class="chip-list">${lessonsHtml || '<span class="muted">Chưa gắn bài học</span>'}</div>
            <div class="card-actions">
              <button type="button" class="btn btn-sm btn-secondary" data-action="edit-program" data-id="${p.id}">✏️ Sửa &amp; Gắn bài</button>
              ${p.reviewStatus !== 'APPROVED' ? `<button type="button" class="btn btn-sm btn-primary" data-action="approve-program" data-id="${p.id}">✓ Duyệt</button>` : ''}
              ${p.reviewStatus !== 'REJECTED' ? `<button type="button" class="btn btn-sm btn-warning" data-action="reject-program" data-id="${p.id}">✕ Từ chối</button>` : ''}
              <button type="button" class="btn btn-sm btn-danger" data-action="delete-program" data-id="${p.id}">🗑️ Xóa</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function addProgramLessonRow(selectedLessonId = '') {
    const container = $('programLessonRows');
    const row = document.createElement('div');
    row.className = 'builder-row';
    const options = state.lessons
      .map(
        (l) =>
          `<option value="${l.id}" ${l.id === selectedLessonId ? 'selected' : ''}>${escapeHtml(l.title)} [${l.reviewStatus}]</option>`,
      )
      .join('');
    row.innerHTML = `
      <select class="input prog-lesson-select">${options}</select>
      <span class="muted">Bắt buộc</span>
      <button type="button" class="btn btn-sm btn-danger remove-row-btn">✕</button>
    `;
    row.querySelector('.remove-row-btn').addEventListener('click', () => row.remove());
    container.appendChild(row);
  }

  function openProgramModal(program = null) {
    $('programForm').reset();
    $('programId').value = program ? program.id : '';
    $('programModalTitle').textContent = program ? 'Chỉnh sửa chương trình học' : 'Thêm chương trình học mới';
    $('programTitle').value = program ? program.title : '';
    $('programSlug').value = program ? program.slug : '';
    $('programSlug').disabled = Boolean(program);
    $('programSummary').value = program ? program.summary : '';
    $('programDescription').value = program ? program.description : '';
    $('programDifficulty').value = program ? program.difficultyLevel : 'BEGINNER';
    $('programGoal').value = program ? program.goalType : 'flexibility';
    $('programDays').value = program ? program.estimatedDays : 7;
    $('programAutoApproveWrap').hidden = Boolean(program);
    $('programAutoApprove').checked = true;

    $('programLessonRows').innerHTML = '';
    if (program && program.lessons) {
      program.lessons.forEach((l) => addProgramLessonRow(l.lessonId));
    }
    openModal('programModal');
  }

  async function handleProgramSubmit(e) {
    e.preventDefault();
    const id = $('programId').value;
    const lessons = Array.from($('programLessonRows').querySelectorAll('.builder-row')).map(
      (row, idx) => ({
        lessonId: row.querySelector('.prog-lesson-select').value,
        sequenceNo: idx + 1,
        isRequired: true,
      }),
    );

    const payload = {
      title: $('programTitle').value.trim(),
      summary: $('programSummary').value.trim(),
      description: $('programDescription').value.trim(),
      difficultyLevel: $('programDifficulty').value,
      goalType: $('programGoal').value,
      estimatedDays: Number($('programDays').value),
      lessons,
    };

    try {
      if (!id) {
        payload.slug = $('programSlug').value.trim();
        const created = await api('/admin/learning/programs', {
          method: 'POST',
          body: payload,
        });
        if ($('programAutoApprove').checked && created?.id) {
          await api(`/admin/content/program/${created.id}/approve`, { method: 'POST' });
        }
        showToast('Đã tạo chương trình học mới!');
      } else {
        await api(`/admin/learning/programs/${id}`, {
          method: 'PATCH',
          body: payload,
        });
        showToast('Đã cập nhật chương trình học!');
      }
      closeModal('programModal');
      await Promise.all([loadAdminPrograms(), loadAdminLessons()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ==================== ADMIN: CATALOG META & POSES (FULL CRUD + IMAGE UPLOAD) ====================
  async function loadAdminCatalogMeta() {
    try {
      const [categories, styles] = await Promise.all([
        api('/yoga/categories'),
        api('/yoga/styles'),
      ]);
      state.categories = Array.isArray(categories) ? categories : [];
      state.styles = Array.isArray(styles) ? styles : [];
    } catch {
      state.categories = [];
      state.styles = [];
    }
  }

  async function loadAdminPoses() {
    const status = $('poseStatusFilter').value;
    const qs = status ? `?reviewStatus=${encodeURIComponent(status)}` : '';
    state.poses = await api(`/admin/yoga/poses${qs}`);
    renderAdminPoses();
  }

  function renderAdminPoses() {
    const search = ($('poseSearchInput')?.value || '').trim().toLowerCase();
    const list = state.poses.filter(
      (p) =>
        !search ||
        (p.nameVi || '').toLowerCase().includes(search) ||
        (p.sanskritName || '').toLowerCase().includes(search) ||
        (p.slug || '').toLowerCase().includes(search),
    );

    const approvedCount = state.poses.filter((p) => p.reviewStatus === 'APPROVED').length;
    const withImageCount = state.poses.filter((p) => Boolean(resolvePosePreviewUrl(p))).length;
    $('poseStats').innerHTML = `
      <div class="stat-card"><div class="stat-value">${state.poses.length}</div><div class="stat-label">Tổng số tư thế</div></div>
      <div class="stat-card"><div class="stat-value">${approvedCount}</div><div class="stat-label">Đã xuất bản trên App</div></div>
      <div class="stat-card"><div class="stat-value">${withImageCount}</div><div class="stat-label">Tư thế đã có hình ảnh</div></div>
    `;

    const container = $('posesList');
    if (list.length === 0) {
      container.innerHTML = '<div class="empty-state">Chưa có tư thế nào khớp bộ lọc.</div>';
      return;
    }

    container.innerHTML = list
      .map((p) => {
        const imgUrl = resolvePosePreviewUrl(p);
        const stylesHtml = (p.poseStyles || [])
          .map((ps) => ps.style?.nameVi)
          .filter(Boolean)
          .map((name) => `<span class="chip">${escapeHtml(name)}</span>`)
          .join('');
        const videoMedia = (p.media || []).find((m) => m.mediaType === 'VIDEO' && m.externalUrl);
        const thumbHtml = imgUrl
          ? `<div class="pose-thumb"><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(p.nameVi)}" /></div>`
          : '<div class="pose-thumb"><span class="muted">Chưa có hình minh họa</span></div>';

        return `
          <article class="item-card">
            ${thumbHtml}
            <div class="item-head">
              <div>
                <h3 class="item-title">${escapeHtml(p.nameVi)}</h3>
                <div class="muted">${escapeHtml(p.sanskritName || p.slug)}</div>
              </div>
              ${badgeHtml(p.reviewStatus)}
            </div>
            <div class="item-meta">
              <span>📊 ${escapeHtml(DIFF_LABELS[p.difficultyLevel] || p.difficultyLevel)}</span>
              ${p.category?.nameVi ? `<span>📂 ${escapeHtml(p.category.nameVi)}</span>` : ''}
              ${videoMedia ? `<a href="${escapeHtml(videoMedia.externalUrl)}" target="_blank" rel="noopener">🎬 Có video ↗</a>` : ''}
            </div>
            <p class="item-body">${escapeHtml(p.description || '')}</p>
            ${stylesHtml ? `<div class="chip-list">${stylesHtml}</div>` : ''}
            <div class="card-actions">
              <button type="button" class="btn btn-sm btn-secondary" data-action="edit-pose" data-id="${p.id}">✏️ Sửa &amp; Ảnh</button>
              ${p.reviewStatus !== 'APPROVED' ? `<button type="button" class="btn btn-sm btn-primary" data-action="approve-pose" data-id="${p.id}">✓ Duyệt</button>` : ''}
              ${p.reviewStatus !== 'REJECTED' ? `<button type="button" class="btn btn-sm btn-warning" data-action="reject-pose" data-id="${p.id}">✕ Từ chối</button>` : ''}
              <button type="button" class="btn btn-sm btn-danger" data-action="delete-pose" data-id="${p.id}">🗑️ Xóa</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderPoseImagePreview(coverKey, slug = '') {
    const box = $('aPoseImagePreview');
    const url =
      coverKey && (coverKey.startsWith('http://') || coverKey.startsWith('https://') || coverKey.startsWith('/uploads/'))
        ? coverKey
        : slug && BUNDLED_POSE_SLUGS.has(slug)
          ? `/bundled-poses/${slug}.jpg`
          : null;

    if (!url) {
      box.innerHTML = '<span class="muted">Chưa có ảnh minh họa</span>';
      return;
    }
    box.innerHTML = `<img src="${escapeHtml(url)}" alt="Ảnh minh họa tư thế" />`;
  }

  function openPoseModal(pose = null) {
    $('adminPoseForm').reset();
    $('aPoseId').value = pose ? pose.id : '';
    $('poseModalTitle').textContent = pose ? `Chỉnh sửa tư thế: ${pose.nameVi}` : 'Thêm tư thế Yoga mới';
    $('aPoseNameVi').value = pose ? pose.nameVi : '';
    $('aPoseSanskrit').value = pose?.sanskritName || '';
    $('aPoseSlug').value = pose ? pose.slug : '';
    $('aPoseSlug').disabled = Boolean(pose);
    $('aPoseDifficulty').value = pose ? pose.difficultyLevel : 'BEGINNER';
    $('aPoseDesc').value = pose ? pose.description : '';
    $('aPoseInst').value = pose ? pose.instructions : '';
    $('aPoseBenefits').value = pose?.benefits || '';
    $('aPosePrecautions').value = pose ? pose.precautions : '';
    $('aPoseCoverKey').value = pose?.coverStorageKey || '';
    $('aPoseUploadStatus').textContent = '';

    const catSelect = $('aPoseCategoryId');
    catSelect.innerHTML =
      '<option value="">— Chưa phân danh mục —</option>' +
      state.categories
        .map((c) => `<option value="${c.id}">${escapeHtml(c.nameVi)}</option>`)
        .join('');
    catSelect.value = pose?.categoryId || pose?.category?.id || '';

    const selectedStyleIds = new Set(
      (pose?.poseStyles || []).map((ps) => ps.styleId || ps.style?.id).filter(Boolean),
    );
    $('aPoseStylesCheckboxes').innerHTML = state.styles.length
      ? state.styles
          .map(
            (st) => `
          <label class="style-check">
            <input type="checkbox" class="pose-style-cb" value="${st.id}" ${selectedStyleIds.has(st.id) ? 'checked' : ''} />
            <span>${escapeHtml(st.nameVi)}</span>
          </label>
        `,
          )
          .join('')
      : '<span class="muted">Không có danh sách phong cách</span>';

    const existingVideo = (pose?.media || []).find((m) => m.mediaType === 'VIDEO');
    $('aPoseVideoProvider').value = existingVideo?.externalProvider || '';
    $('aPoseVideoUrl').value = existingVideo?.externalUrl || '';

    $('aPoseAutoApproveWrap').hidden = Boolean(pose);
    $('aPoseAutoApprove').checked = true;

    renderPoseImagePreview(pose?.coverStorageKey || '', pose?.slug || '');
    openModal('poseModal');
  }

  async function handlePoseImageFileSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Ảnh vượt quá 5MB, vui lòng chọn ảnh nhẹ hơn.', 'error');
      return;
    }

    $('aPoseUploadStatus').textContent = 'Đang tải ảnh lên...';
    try {
      const dataBase64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không đọc được tệp ảnh'));
        reader.readAsDataURL(file);
      });

      const uploaded = await api('/admin/media/upload', {
        method: 'POST',
        body: {
          purpose: 'pose',
          contentType: file.type,
          dataBase64,
        },
      });
      $('aPoseCoverKey').value = uploaded.storageKey;
      renderPoseImagePreview(uploaded.storageKey, $('aPoseSlug').value);
      $('aPoseUploadStatus').textContent = `✓ Đã tải lên (${Math.round(uploaded.sizeBytes / 1024)} KB)`;
      showToast('Đã tải ảnh tư thế lên máy chủ!');
    } catch (err) {
      $('aPoseUploadStatus').textContent = '';
      showToast(err.message, 'error');
    } finally {
      e.target.value = '';
    }
  }

  async function handleAdminPoseSubmit(e) {
    e.preventDefault();
    const id = $('aPoseId').value;
    const categoryId = $('aPoseCategoryId').value;
    const styleIds = Array.from(document.querySelectorAll('.pose-style-cb:checked')).map(
      (cb) => cb.value,
    );
    const coverStorageKey = $('aPoseCoverKey').value.trim();
    const videoUrl = $('aPoseVideoUrl').value.trim();
    let videoProvider = $('aPoseVideoProvider').value;
    if (videoUrl && !videoProvider) {
      videoProvider = videoUrl.toLowerCase().includes('vimeo.com') ? 'VIMEO' : 'YOUTUBE';
    }

    const media = [];
    if (coverStorageKey) {
      media.push({
        mediaType: 'IMAGE',
        storageKey: coverStorageKey,
        sortOrder: 0,
      });
    }
    if (videoUrl && videoProvider) {
      media.push({
        mediaType: 'VIDEO',
        externalProvider: videoProvider,
        externalUrl: videoUrl,
        sortOrder: 1,
      });
    }

    const payload = {
      nameVi: $('aPoseNameVi').value.trim(),
      sanskritName: $('aPoseSanskrit').value.trim() || undefined,
      difficultyLevel: $('aPoseDifficulty').value,
      categoryId: categoryId || (id ? null : undefined),
      description: $('aPoseDesc').value.trim(),
      instructions: $('aPoseInst').value.trim(),
      benefits: $('aPoseBenefits').value.trim() || undefined,
      precautions: $('aPosePrecautions').value.trim(),
      coverStorageKey: coverStorageKey || (id ? null : undefined),
      styleIds,
      media,
    };

    try {
      if (!id) {
        payload.slug = $('aPoseSlug').value.trim();
        payload.initialStatus = 'PENDING';
        const created = await api('/admin/yoga/poses', {
          method: 'POST',
          body: payload,
        });
        if ($('aPoseAutoApprove').checked && created?.id) {
          await api(`/admin/content/pose/${created.id}/approve`, { method: 'POST' });
        }
        showToast('Đã tạo tư thế Yoga mới!');
      } else {
        await api(`/admin/yoga/poses/${id}`, {
          method: 'PATCH',
          body: payload,
        });
        showToast('Đã cập nhật tư thế & hình ảnh!');
      }
      closeModal('poseModal');
      await loadAdminPoses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ==================== ADMIN: TEACHERS & STUDIOS VERIFICATION ====================
  async function loadAdminTeachers() {
    state.adminTeachers = await api('/admin/teachers');
    const container = $('adminTeachersList');
    if (state.adminTeachers.length === 0) {
      container.innerHTML = '<div class="empty-state">Chưa có hồ sơ giáo viên nào. Hãy sang tài khoản Giáo viên để tạo hồ sơ và gửi chứng chỉ!</div>';
      return;
    }

    container.innerHTML = state.adminTeachers
      .map((t) => {
        const certsHtml = (t.certificates || []).length
          ? t.certificates
              .map(
                (c) => `
              <div class="sub-row">
                <div>
                  <strong>${escapeHtml(c.certificateName)}</strong> — ${escapeHtml(c.issuingOrganization)}
                  <div class="muted">Tệp: ${escapeHtml(c.documentStorageKey)} ${c.issueDate ? `• Cấp: ${escapeHtml(c.issueDate)}` : ''}</div>
                </div>
                <div class="header-actions">
                  ${badgeHtml(c.verificationStatus)}
                  ${c.verificationStatus !== 'VERIFIED' ? `<button type="button" class="btn btn-sm btn-primary" data-action="verify-cert" data-teacher-id="${t.id}" data-cert-id="${c.id}">✓ Xác minh</button>` : ''}
                  ${c.verificationStatus !== 'REJECTED' ? `<button type="button" class="btn btn-sm btn-danger" data-action="reject-cert" data-teacher-id="${t.id}" data-cert-id="${c.id}">✕ Từ chối</button>` : ''}
                </div>
              </div>
            `,
              )
              .join('')
          : '<div class="muted">Giáo viên chưa gửi chứng chỉ nào.</div>';

        return `
          <div class="card">
            <div class="item-head">
              <div>
                <h3 class="item-title">${escapeHtml(t.displayName)} ${t.isVerifiedBadge ? '✅' : ''}</h3>
                <div class="muted">${escapeHtml(t.email || '')} ${t.experienceYears != null ? `• ${t.experienceYears} năm kinh nghiệm` : ''} ${t.city ? `• ${escapeHtml(t.city)}` : ''}</div>
              </div>
              ${badgeHtml(t.verificationStatus)}
            </div>
            ${t.introduction ? `<p class="item-body" style="margin-top:8px;">${escapeHtml(t.introduction)}</p>` : ''}
            <div class="sub-list">${certsHtml}</div>
          </div>
        `;
      })
      .join('');
  }

  async function loadAdminStudios() {
    state.adminStudios = await api('/admin/studios');
    const container = $('adminStudiosList');
    if (state.adminStudios.length === 0) {
      container.innerHTML = '<div class="empty-state">Chưa có hồ sơ phòng tập nào.</div>';
      return;
    }

    container.innerHTML = state.adminStudios
      .map(
        (s) => `
        <div class="card">
          <div class="item-head">
            <div>
              <h3 class="item-title">${escapeHtml(s.name)} ${s.isVerified ? '✅' : ''}</h3>
              <div class="muted">Chủ sở hữu: ${escapeHtml(s.ownerName || s.ownerEmail || s.ownerUserId)}</div>
            </div>
            ${badgeHtml(s.status)}
          </div>
          <p class="item-body" style="margin-top:8px;">${escapeHtml(s.description || 'Chưa có mô tả')}</p>
          <div class="item-meta" style="margin-top:8px;">
            ${s.address ? `<span>📍 ${escapeHtml(s.address)}</span>` : ''}
            ${s.city ? `<span>🏙️ ${escapeHtml(s.city)}</span>` : ''}
            ${s.phone ? `<span>📞 ${escapeHtml(s.phone)}</span>` : ''}
            ${s.website ? `<a href="${escapeHtml(s.website)}" target="_blank" rel="noopener">🌐 Website</a>` : ''}
          </div>
          <div class="card-actions" style="margin-top:12px;">
            ${s.status !== 'VERIFIED' ? `<button type="button" class="btn btn-sm btn-primary" data-action="studio-status" data-id="${s.id}" data-status="VERIFIED">✓ Duyệt công khai</button>` : ''}
            ${s.status !== 'REJECTED' ? `<button type="button" class="btn btn-sm btn-warning" data-action="studio-status" data-id="${s.id}" data-status="REJECTED">✕ Từ chối</button>` : ''}
            ${s.status !== 'SUSPENDED' ? `<button type="button" class="btn btn-sm btn-danger" data-action="studio-status" data-id="${s.id}" data-status="SUSPENDED">⛔ Tạm ngưng</button>` : ''}
          </div>
        </div>
      `,
      )
      .join('');
  }

  // ==================== TEACHER PORTAL ====================
  async function loadMyTeacherWorkspace() {
    const data = await api('/teachers/me');
    state.myTeacher = data;

    const p = data.profile;
    const banner = $('teacherStatusBanner');
    if (!p) {
      banner.className = 'banner warn';
      banner.textContent = 'Bạn chưa tạo hồ sơ giảng dạy. Hãy điền thông tin chuyên môn bên dưới và gửi chứng chỉ để nhận huy hiệu xác minh!';
    } else if (p.isVerifiedBadge) {
      banner.className = 'banner';
      banner.textContent = '✅ Hồ sơ giáo viên của bạn ĐÃ ĐƯỢC XÁC MINH (VERIFIED) — Huy hiệu xanh đang hiển thị trên danh bạ Giáo viên của ứng dụng!';
    } else {
      banner.className = 'banner warn';
      banner.textContent = `Trạng thái xác minh hiện tại: ${STATUS_LABELS[p.verificationStatus] || p.verificationStatus}. Sau khi gửi chứng chỉ, hãy bấm "Quản trị viên (Admin)" ở góc trên để duyệt thử!`;
    }

    if (p) {
      $('tpIntro').value = p.introduction || '';
      $('tpYears').value = p.experienceYears ?? 5;
      $('tpLangs').value = (p.teachingLanguages || ['vi']).join(', ');
    }

    const certs = p?.certificates || [];
    $('myCertificatesList').innerHTML = certs.length
      ? `<strong>Chứng chỉ đã gửi (${certs.length}):</strong>` +
        certs
          .map(
            (c) => `
          <div class="sub-row">
            <div><strong>${escapeHtml(c.certificateName)}</strong> — ${escapeHtml(c.issuingOrganization)}</div>
            ${badgeHtml(c.verificationStatus)}
          </div>
        `,
          )
          .join('')
      : '<div class="muted">Chưa có chứng chỉ nào được gửi.</div>';

    const poses = data.submittedPoses || [];
    $('mySubmittedPosesList').innerHTML = poses.length
      ? `<strong>Tư thế bạn đã đề xuất (${poses.length}):</strong>` +
        poses
          .map(
            (pose) => `
          <div class="sub-row">
            <div><strong>${escapeHtml(pose.nameVi)}</strong> (${escapeHtml(pose.slug)})</div>
            ${badgeHtml(pose.reviewStatus)}
          </div>
        `,
          )
          .join('')
      : '<div class="muted">Bạn chưa đề xuất tư thế Yoga nào.</div>';
  }

  // ==================== STUDIO OWNER PORTAL ====================
  async function loadMyStudios() {
    state.myStudios = await api('/studios/mine');
    const container = $('myStudiosList');
    if (state.myStudios.length === 0) {
      container.innerHTML =
        '<div class="empty-state">Bạn chưa có phòng tập nào. Bấm "+ Đăng ký phòng tập mới" ở góc phải để tạo thử!</div>';
      return;
    }

    container.innerHTML = state.myStudios
      .map(
        (s) => `
        <article class="item-card">
          <div class="item-head">
            <h3 class="item-title">${escapeHtml(s.name)} ${s.isVerified ? '✅' : ''}</h3>
            ${badgeHtml(s.status)}
          </div>
          <p class="item-body">${escapeHtml(s.description || 'Chưa có mô tả')}</p>
          <div class="item-meta">
            ${s.address ? `<span>📍 ${escapeHtml(s.address)}</span>` : ''}
            ${s.city ? `<span>🏙️ ${escapeHtml(s.city)}</span>` : ''}
            ${s.phone ? `<span>📞 ${escapeHtml(s.phone)}</span>` : ''}
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-sm btn-secondary" data-action="edit-my-studio" data-id="${s.id}">✏️ Chỉnh sửa thông tin</button>
          </div>
        </article>
      `,
      )
      .join('');
  }

  function openStudioModal(studio = null) {
    $('studioForm').reset();
    $('studioId').value = studio ? studio.id : '';
    $('studioModalTitle').textContent = studio ? 'Chỉnh sửa phòng tập' : 'Đăng ký phòng tập Yoga mới';
    $('studioName').value = studio ? studio.name : '';
    $('studioDesc').value = studio?.description || '';
    $('studioCity').value = studio?.city || 'TP. Hồ Chí Minh';
    $('studioPhone').value = studio?.phone || '';
    $('studioAddress').value = studio?.address || '';
    $('studioEmail').value = studio?.email || '';
    $('studioWebsite').value = studio?.website || '';
    $('studioSubmitReviewWrap').hidden = Boolean(studio);
    $('studioSubmitReview').checked = true;
    openModal('studioModal');
  }

  async function handleStudioSubmit(e) {
    e.preventDefault();
    const id = $('studioId').value;
    const payload = {
      name: $('studioName').value.trim(),
      description: $('studioDesc').value.trim() || undefined,
      city: $('studioCity').value.trim() || undefined,
      phone: $('studioPhone').value.trim() || undefined,
      address: $('studioAddress').value.trim() || undefined,
      email: $('studioEmail').value.trim() || undefined,
      website: $('studioWebsite').value.trim() || undefined,
    };

    try {
      if (!id) {
        payload.submitForReview = $('studioSubmitReview').checked;
        await api('/studios', { method: 'POST', body: payload });
        showToast('Đã gửi hồ sơ phòng tập thành công!');
      } else {
        await api(`/studios/${id}`, { method: 'PATCH', body: payload });
        showToast('Đã cập nhật thông tin phòng tập!');
      }
      closeModal('studioModal');
      await loadMyStudios();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ==================== EVENT LISTENERS ====================
  document.addEventListener('click', async (e) => {
    const roleBtn = e.target.closest('[data-role]');
    if (roleBtn) {
      await loginAsRole(roleBtn.dataset.role);
      return;
    }

    const closeBtn = e.target.closest('[data-close]');
    if (closeBtn) {
      closeModal(closeBtn.dataset.close);
      return;
    }

    const tabBtn = e.target.closest('#adminTabs .tab');
    if (tabBtn) {
      state.activeAdminTab = tabBtn.dataset.tab;
      document.querySelectorAll('#adminTabs .tab').forEach((b) =>
        b.classList.toggle('active', b === tabBtn),
      );
      document.querySelectorAll('#adminWorkspace .tab-panel').forEach((p) => {
        p.hidden = p.id !== `tab-${state.activeAdminTab}`;
      });
      return;
    }

    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;

    const action = actionBtn.dataset.action;
    const id = actionBtn.dataset.id;

    try {
      if (action === 'edit-lesson') {
        const lesson = state.lessons.find((x) => x.id === id);
        if (lesson) openLessonModal(lesson);
      } else if (action === 'approve-lesson') {
        await api(`/admin/content/lesson/${id}/approve`, { method: 'POST' });
        showToast('Đã duyệt & xuất bản bài học lên App!');
        await loadAdminLessons();
      } else if (action === 'reject-lesson') {
        const reason = window.prompt('Nhập lý do từ chối bài học:', 'Cần bổ sung hướng dẫn an toàn');
        if (!reason) return;
        await api(`/admin/content/lesson/${id}/reject`, { method: 'POST', body: { reason } });
        showToast('Đã từ chối bài học.');
        await loadAdminLessons();
      } else if (action === 'delete-lesson') {
        if (!window.confirm('Bạn có chắc chắn muốn xóa bài học này?')) return;
        await api(`/admin/learning/lessons/${id}`, { method: 'DELETE' });
        showToast('Đã xóa bài học!');
        await Promise.all([loadAdminLessons(), loadAdminPrograms()]);
      } else if (action === 'edit-program') {
        const prog = state.programs.find((x) => x.id === id);
        if (prog) openProgramModal(prog);
      } else if (action === 'approve-program') {
        await api(`/admin/content/program/${id}/approve`, { method: 'POST' });
        showToast('Đã duyệt & xuất bản chương trình học!');
        await loadAdminPrograms();
      } else if (action === 'reject-program') {
        const reason = window.prompt('Nhập lý do từ chối chương trình:', 'Cần điều chỉnh lộ trình');
        if (!reason) return;
        await api(`/admin/content/program/${id}/reject`, { method: 'POST', body: { reason } });
        showToast('Đã từ chối chương trình.');
        await loadAdminPrograms();
      } else if (action === 'delete-program') {
        if (!window.confirm('Bạn có chắc chắn muốn xóa chương trình học này?')) return;
        await api(`/admin/learning/programs/${id}`, { method: 'DELETE' });
        showToast('Đã xóa chương trình học!');
        await Promise.all([loadAdminPrograms(), loadAdminLessons()]);
      } else if (action === 'edit-pose') {
        const pose = state.poses.find((x) => x.id === id);
        if (pose) openPoseModal(pose);
      } else if (action === 'approve-pose') {
        await api(`/admin/content/pose/${id}/approve`, { method: 'POST' });
        showToast('Đã duyệt tư thế Yoga!');
        await loadAdminPoses();
      } else if (action === 'reject-pose') {
        const reason = window.prompt('Nhập lý do từ chối tư thế:', 'Cần mô tả kỹ hơn');
        if (!reason) return;
        await api(`/admin/content/pose/${id}/reject`, { method: 'POST', body: { reason } });
        showToast('Đã từ chối tư thế.');
        await loadAdminPoses();
      } else if (action === 'delete-pose') {
        if (!window.confirm('Bạn có chắc chắn muốn xóa tư thế Yoga này?')) return;
        await api(`/admin/yoga/poses/${id}`, { method: 'DELETE' });
        showToast('Đã xóa tư thế Yoga!');
        await Promise.all([loadAdminPoses(), loadAdminLessons()]);
      } else if (action === 'verify-cert') {
        await api(`/admin/teachers/${actionBtn.dataset.teacherId}/certificates/${actionBtn.dataset.certId}`, {
          method: 'PATCH',
          body: { status: 'VERIFIED', note: 'Đã kiểm tra chứng chỉ hợp lệ' },
        });
        showToast('Đã xác minh chứng chỉ & cấp huy hiệu Giáo viên VERIFIED!');
        await loadAdminTeachers();
      } else if (action === 'reject-cert') {
        const note = window.prompt('Nhập lý do từ chối chứng chỉ:', 'Ảnh chứng chỉ chưa rõ thông tin');
        if (!note) return;
        await api(`/admin/teachers/${actionBtn.dataset.teacherId}/certificates/${actionBtn.dataset.certId}`, {
          method: 'PATCH',
          body: { status: 'REJECTED', note },
        });
        showToast('Đã từ chối chứng chỉ.');
        await loadAdminTeachers();
      } else if (action === 'studio-status') {
        const nextStatus = actionBtn.dataset.status;
        let reason;
        if (nextStatus !== 'VERIFIED') {
          reason = window.prompt('Ghi chú cập nhật trạng thái phòng tập:', 'Cần bổ sung thông tin địa chỉ');
          if (!reason) return;
        }
        await api(`/admin/studios/${id}/status`, {
          method: 'PATCH',
          body: { status: nextStatus, reason },
        });
        showToast(`Đã chuyển phòng tập sang trạng thái ${STATUS_LABELS[nextStatus] || nextStatus}!`);
        await loadAdminStudios();
      } else if (action === 'edit-my-studio') {
        const studio = state.myStudios.find((x) => x.id === id);
        if (studio) openStudioModal(studio);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  $('logoutBtn').addEventListener('click', clearSession);
  $('lessonStatusFilter').addEventListener('change', loadAdminLessons);
  $('lessonSearchInput').addEventListener('input', renderAdminLessons);
  $('newLessonBtn').addEventListener('click', () => openLessonModal(null));
  $('addLessonPoseRowBtn').addEventListener('click', () => addLessonPoseRow());
  $('lessonVideoUrl').addEventListener('input', (e) => renderVideoPreview(e.target.value));
  $('lessonForm').addEventListener('submit', handleLessonSubmit);

  $('newProgramBtn').addEventListener('click', () => openProgramModal(null));
  $('addProgramLessonRowBtn').addEventListener('click', () => addProgramLessonRow());
  $('programTitle').addEventListener('input', (e) => {
    if (!$('programId').value) $('programSlug').value = slugifyVi(e.target.value);
  });
  $('programForm').addEventListener('submit', handleProgramSubmit);

  $('poseStatusFilter').addEventListener('change', loadAdminPoses);
  $('poseSearchInput').addEventListener('input', renderAdminPoses);
  $('newPoseBtn').addEventListener('click', () => openPoseModal(null));
  $('aPoseNameVi').addEventListener('input', (e) => {
    if (!$('aPoseId').value) $('aPoseSlug').value = slugifyVi(e.target.value);
  });
  $('aPoseImageFile').addEventListener('change', handlePoseImageFileSelected);
  $('aPoseCoverKey').addEventListener('input', (e) => {
    renderPoseImagePreview(e.target.value.trim(), $('aPoseSlug').value);
  });
  $('clearPoseImageBtn').addEventListener('click', () => {
    $('aPoseCoverKey').value = '';
    $('aPoseUploadStatus').textContent = '';
    renderPoseImagePreview('', $('aPoseSlug').value);
  });
  $('adminPoseForm').addEventListener('submit', handleAdminPoseSubmit);

  $('refreshTeachersBtn').addEventListener('click', loadAdminTeachers);
  $('refreshStudiosBtn').addEventListener('click', loadAdminStudios);

  // Teacher forms
  $('refreshMyTeacherBtn').addEventListener('click', loadMyTeacherWorkspace);
  $('teacherProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const langs = $('tpLangs')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await api('/teachers/me', {
        method: 'PATCH',
        body: {
          introduction: $('tpIntro').value.trim(),
          experienceYears: Number($('tpYears').value) || 0,
          teachingLanguages: langs.length ? langs : ['vi'],
        },
      });
      await loadMyTeacherWorkspace();
      showToast('Đã lưu hồ sơ giáo viên!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  $('teacherCertForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/teachers/me/certificates', {
        method: 'POST',
        body: {
          certificateName: $('certName').value.trim(),
          issuingOrganization: $('certOrg').value.trim(),
          issueDate: $('certIssue').value || undefined,
          expiryDate: $('certExpiry').value || undefined,
          documentStorageKey: $('certKey').value.trim(),
        },
      });
      $('teacherCertForm').reset();
      $('certKey').value = 'certificates/demo-ryt200-cert.jpg';
      await loadMyTeacherWorkspace();
      showToast('Đã gửi chứng chỉ! Hãy chuyển sang tài khoản Admin để xác minh thử.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  $('tPoseNameVi').addEventListener('input', (e) => {
    $('tPoseSlug').value = slugifyVi(e.target.value);
  });

  $('teacherPoseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/teachers/me/pose-submissions', {
        method: 'POST',
        body: {
          nameVi: $('tPoseNameVi').value.trim(),
          sanskritName: $('tPoseSanskrit').value.trim() || undefined,
          slug: $('tPoseSlug').value.trim(),
          difficultyLevel: $('tPoseDifficulty').value,
          description: $('tPoseDesc').value.trim(),
          instructions: $('tPoseInst').value.trim(),
          benefits: $('tPoseBenefits').value.trim() || undefined,
          precautions: $('tPosePrecautions').value.trim(),
        },
      });
      $('teacherPoseForm').reset();
      await loadMyTeacherWorkspace();
      showToast('Đã gửi đề xuất tư thế vào hàng đợi duyệt!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Studio forms
  $('refreshMyStudiosBtn').addEventListener('click', loadMyStudios);
  $('newStudioBtn').addEventListener('click', () => openStudioModal(null));
  $('studioForm').addEventListener('submit', handleStudioSubmit);

  // Restore saved session on reload
  (async function init() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved?.token && saved?.roleMode && saved?.user) {
        state.token = saved.token;
        state.roleMode = saved.roleMode;
        state.user = saved.user;
        renderShell();
        await loadCurrentWorkspace();
      } else {
        renderShell();
      }
    } catch {
      clearSession();
    }
  })();
})();
