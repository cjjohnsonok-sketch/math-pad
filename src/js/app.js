(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  function formatDuration(ms) {
    const totalSec = Math.max(1, Math.round((ms || 0) / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    if (mins === 0) return `${secs}s`;
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  }

  function formatDateShort(ts) {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const Storage = MathPad.Storage;
    const MathEngine = MathPad.MathEngine;
    const Validator = MathPad.Validator;
    const Scratchpad = MathPad.Scratchpad;
    const SessionManager = MathPad.SessionManager;
    const ParentDashboard = MathPad.ParentDashboard;
    const CelebrationFX = MathPad.CelebrationFX;

    const sessionMgr = new SessionManager(Storage, MathEngine, Validator);
    const celebrations = new CelebrationFX({
      edgeEl: document.getElementById('correctEdgeFlash'),
      canvas: document.getElementById('confettiCanvas'),
      popupEl: document.getElementById('celebrationPop'),
      imgEl: document.getElementById('celebrationImg'),
      captionEl: document.getElementById('celebrationCaption')
    });

    const els = {
      sessionMetaLabel: document.getElementById('sessionMetaLabel'),
      profileSwitchBtn: document.getElementById('profileSwitchBtn'),
      cogTestBtn: document.getElementById('cogTestBtn'),
      activeProfileAvatar: document.getElementById('activeProfileAvatar'),
      activeProfileName: document.getElementById('activeProfileName'),
      prevBtn: document.getElementById('prevQuestionBtn'),
      nextBtn: document.getElementById('nextQuestionBtn'),
      progressDots: document.getElementById('progressDots'),
      counter: document.getElementById('questionCounter'),
      newPracticeBtn: document.getElementById('newPracticeBtn'),
      finishSessionBtn: document.getElementById('finishSessionBtn'),
      savedWorkBtn: document.getElementById('savedWorkBtn'),
      savedCountBadge: document.getElementById('savedCountBadge'),
      parentDashBtn: document.getElementById('parentDashBtn'),

      gradeBadge: document.getElementById('questionGradeBadge'),
      topicBadge: document.getElementById('questionTopicBadge'),
      customBadge: document.getElementById('questionCustomBadge'),
      statusTag: document.getElementById('questionStatusTag'),
      saveStatus: document.getElementById('saveStatus'),
      prompt: document.getElementById('questionPrompt'),
      diagram: document.getElementById('questionDiagram'),
      hint: document.getElementById('questionHint'),
      hintBtn: document.getElementById('hintBtn'),
      answerForm: document.getElementById('answerForm'),
      answerInput: document.getElementById('answerInput'),
      wrongEdgeFlash: document.getElementById('wrongEdgeFlash'),
      keypadToggleBtn: document.getElementById('keypadToggleBtn'),
      mathKeypad: document.getElementById('mathKeypad'),
      mathKeypadExtras: document.getElementById('mathKeypadExtras'),
      mathKeypadGrid: document.getElementById('mathKeypadGrid'),
      mathKeypadSubmitBtn: document.getElementById('mathKeypadSubmitBtn'),
      useOsKeyboardBtn: document.getElementById('useOsKeyboardBtn'),
      closeMathKeypadBtn: document.getElementById('closeMathKeypadBtn'),
      checkAnswerBtn: document.getElementById('checkAnswerBtn'),
      advanceBtn: document.getElementById('advanceBtn'),
      quickKeysBar: document.getElementById('quickKeysBar'),
      answerFeedback: document.getElementById('answerFeedback'),

      toolBtns: Array.from(document.querySelectorAll('.tool-btn[data-tool]')),
      swatches: Array.from(document.querySelectorAll('.swatch[data-color]')),
      sizeBtns: Array.from(document.querySelectorAll('.size-btn[data-size]')),
      paperSelect: document.getElementById('paperSelect'),
      palmRejectBtn: document.getElementById('palmRejectBtn'),
      palmRejectLabel: document.getElementById('palmRejectLabel'),
      undoBtn: document.getElementById('undoBtn'),
      redoBtn: document.getElementById('redoBtn'),
      clearBtn: document.getElementById('clearBtn'),
      inputBadge: document.getElementById('inputBadge'),

      // Setup modal
      setupModal: document.getElementById('setupModal'),
      setupModalSubtitle: document.getElementById('setupModalSubtitle'),
      closeSetupModalBtn: document.getElementById('closeSetupModalBtn'),
      cancelSetupBtn: document.getElementById('cancelSetupBtn'),
      setupGradeBtns: Array.from(document.querySelectorAll('#setupGradeGroup .seg-btn')),
      setupDiffBtns: Array.from(document.querySelectorAll('#setupDiffGroup .seg-btn')),
      setupCountBtns: Array.from(document.querySelectorAll('#setupCountGroup .seg-btn')),
      setupIncludeCustom: document.getElementById('setupIncludeCustom'),
      useChildDefaultsBtn: document.getElementById('useChildDefaultsBtn'),
      selectAllTopicsBtn: document.getElementById('selectAllTopicsBtn'),
      clearAllTopicsBtn: document.getElementById('clearAllTopicsBtn'),
      setupTopicsGrid: document.getElementById('setupTopicsGrid'),
      setupSelectionNote: document.getElementById('setupSelectionNote'),
      startSessionBtn: document.getElementById('startSessionBtn'),

      // Summary modal
      summaryModal: document.getElementById('summaryModal'),
      closeSummaryModalBtn: document.getElementById('closeSummaryModalBtn'),
      summarySubtitle: document.getElementById('summarySubtitle'),
      summaryHero: document.getElementById('summaryHero'),
      summaryTopics: document.getElementById('summaryTopics'),
      summaryQuestionsGrid: document.getElementById('summaryQuestionsGrid'),
      keepWorkingBtn: document.getElementById('keepWorkingBtn'),
      retryMissedTopicsBtn: document.getElementById('retryMissedTopicsBtn'),
      summaryNewSessionBtn: document.getElementById('summaryNewSessionBtn'),

      // Saved modal
      savedModal: document.getElementById('savedModal'),
      closeModalBtn: document.getElementById('closeModalBtn'),
      savedTabBtns: Array.from(document.querySelectorAll('[data-saved-tab]')),
      profileScopeBtns: Array.from(document.querySelectorAll('[data-profile-scope]')),
      scratchpadFilters: document.getElementById('scratchpadFilters'),
      workFilterBtns: Array.from(document.querySelectorAll('[data-work-filter]')),
      savedSessionsList: document.getElementById('savedSessionsList'),
      savedWorkGrid: document.getElementById('savedWorkGrid')
    };

    const prefs = Storage.getPrefs();

    const uiState = {
      profiles: [],
      activeProfile: null,
      saveTimer: null,
      badgeTimer: null,
      setupGrade: prefs.lastGrade || '4',
      setupDifficulty: 'standard',
      setupCount: prefs.lastCount || 8,
      setupSelectedTopics: new Set(),
      savedTab: 'sessions',
      savedProfileScope: 'current',
      workFilter: 'all',
      lastSummaryMissedTopics: [],
      preferOsKeyboard: false
    };

    const pad = new Scratchpad({
      stage: document.getElementById('canvasStage'),
      paperCanvas: document.getElementById('paperCanvas'),
      inkCanvas: document.getElementById('inkCanvas'),
      onHistoryChange: ({ canUndo, canRedo }) => {
        els.undoBtn.disabled = !canUndo;
        els.redoBtn.disabled = !canRedo;
      },
      onStrokesChange: () => {
        scheduleAutoSave();
      },
      onInputEvent: (info) => {
        updateInputBadge(info);
        if (info.type === 'active' && !els.mathKeypad.hidden) {
          els.mathKeypad.hidden = true;
        }
      }
    });

    // Apply saved drawing preferences
    pad.setPalmReject(prefs.palmReject);
    pad.setPaperStyle(prefs.paperStyle);
    pad.setColor(prefs.color);
    pad.setSize(prefs.size);
    els.paperSelect.value = prefs.paperStyle;
    syncPalmRejectUi();
    syncColorUi(prefs.color);
    syncSizeUi(prefs.size);

    function renderActiveProfilePill() {
      const p = uiState.activeProfile;
      if (!p) return;
      els.activeProfileAvatar.textContent = p.avatar || '🚀';
      els.activeProfileName.textContent = p.name || 'Student';
      els.profileSwitchBtn.style.setProperty('--profile-accent', p.color || '#2563EB');
    }

    async function switchActiveProfile(profile, startFreshDaily, dailyOverrides) {
      if (!profile) return;
      await persistCurrentWork();
      uiState.activeProfile = profile;
      Storage.savePrefs({ activeProfileId: profile.id });
      renderActiveProfilePill();

      if (startFreshDaily) {
        await sessionMgr.startDailyPractice(profile, dailyOverrides);
      } else {
        await sessionMgr.initOrResumeForProfile(profile);
      }
      await refreshSavedCount();
      await renderCurrentQuestion();
    }

    const parentDashboard = new ParentDashboard({
      storage: Storage,
      engine: MathEngine,
      getActiveProfile: () => uiState.activeProfile,
      onProfilesChanged: async (profiles) => {
        uiState.profiles = profiles;
        const stillThere = profiles.find((p) => uiState.activeProfile && p.id === uiState.activeProfile.id);
        if (stillThere) {
          uiState.activeProfile = stillThere;
          sessionMgr.activeProfile = stillThere;
          renderActiveProfilePill();
        } else if (profiles[0]) {
          await switchActiveProfile(profiles[0], false);
        }
      },
      onSwitchProfile: async (profile) => {
        await switchActiveProfile(profile, false);
      },
      onLaunchDailyPractice: async (profile, overrides) => {
        await switchActiveProfile(profile, true, overrides);
      }
    });

    function updateInputBadge(info) {
      if (uiState.badgeTimer) clearTimeout(uiState.badgeTimer);

      els.inputBadge.classList.remove('is-pen', 'is-rejected');
      if (info.type === 'rejected') {
        els.inputBadge.classList.add('is-rejected');
        els.inputBadge.textContent = 'Palm / finger touch ignored (Palm Reject ON)';
        uiState.badgeTimer = setTimeout(() => {
          els.inputBadge.classList.remove('is-rejected');
          els.inputBadge.textContent = 'Palm Reject ON — Surface Pen & mouse active';
        }, 2200);
        return;
      }

      if (info.pointerType === 'pen' || info.hardwareEraser) {
        els.inputBadge.classList.add('is-pen');
        els.inputBadge.textContent = info.hardwareEraser
          ? 'Surface Pen back eraser active'
          : 'Surface Pen active — pressure sensitivity on';
      } else if (info.pointerType === 'touch') {
        els.inputBadge.textContent = 'Touch drawing active (Palm Reject OFF)';
      } else {
        els.inputBadge.textContent = 'Mouse active (desktop test mode)';
      }
    }

    function syncPalmRejectUi() {
      const on = pad.palmReject;
      els.palmRejectBtn.classList.toggle('is-on', on);
      els.palmRejectLabel.textContent = on ? 'Palm Reject: ON' : 'Palm Reject: OFF';
      els.palmRejectBtn.title = on
        ? 'Palm Rejection ON: Surface Pen & mouse draw; finger/palm touches are ignored'
        : 'Palm Rejection OFF: Finger, pen, and mouse can all draw';
    }

    function syncColorUi(color) {
      els.swatches.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.color.toLowerCase() === color.toLowerCase());
      });
    }

    function syncSizeUi(size) {
      els.sizeBtns.forEach((btn) => {
        btn.classList.toggle('is-active', Math.abs(Number(btn.dataset.size) - Number(size)) < 0.1);
      });
    }

    function setSaveStatus(text, isSaved) {
      els.saveStatus.textContent = text;
      els.saveStatus.classList.toggle('is-saved', Boolean(isSaved));
    }

    function scheduleAutoSave() {
      setSaveStatus('Saving...', false);
      if (uiState.saveTimer) clearTimeout(uiState.saveTimer);
      uiState.saveTimer = setTimeout(() => {
        persistCurrentWork();
      }, 450);
    }

    async function persistCurrentWork() {
      if (uiState.saveTimer) {
        clearTimeout(uiState.saveTimer);
        uiState.saveTimer = null;
      }
      const session = sessionMgr.session;
      const item = sessionMgr.getCurrentItem();
      if (!session || !item) return;

      const q = item.question;
      const strokes = pad.getStrokes();
      const answerVal = els.answerInput.value.trim();

      await sessionMgr.recordWorkMeta({
        hasInk: strokes.length > 0,
        answerInput: answerVal
      });

      if (!strokes.length && !answerVal && item.status === 'unanswered') {
        const existing = await Storage.getWork(q.id);
        if (existing) {
          await Storage.deleteWork(q.id);
          refreshSavedCount();
        }
        setSaveStatus('Ready to write', false);
        renderProgressBar();
        return;
      }

      const profile = uiState.activeProfile;
      await Storage.saveWork({
        questionId: q.id,
        sessionId: session.id,
        profileId: session.profileId || (profile ? profile.id : null),
        profileName: session.profileName || (profile ? profile.name : null),
        grade: q.grade,
        topicId: q.topicId,
        topic: q.topic,
        promptText: q.promptText,
        displayAnswer: q.displayAnswer,
        solutionSteps: q.solutionSteps || '',
        strokes,
        paperStyle: pad.paperStyle,
        answerInput: answerVal,
        status: item.status,
        snapshotDataUrl: pad.exportSnapshot(900)
      });

      setSaveStatus('Saved locally', true);
      renderProgressBar();
      refreshSavedCount();
    }

    async function refreshSavedCount() {
      const profileId = uiState.activeProfile ? uiState.activeProfile.id : 'all';
      const all = await Storage.getAllWork(profileId);
      els.savedCountBadge.textContent = String(all.length);
    }

    function renderProgressBar() {
      const session = sessionMgr.session;
      if (!session) return;

      const gradeLabel = session.grade === 'all' ? '4th & 5th Mix' : `${session.grade}th Grade`;
      const diffBadge =
        session.difficulty === 'gentle'
          ? 'Warm-Up'
          : session.difficulty === 'challenge'
          ? 'Challenge'
          : '';
      const diffStr = diffBadge ? ` · ${diffBadge}` : '';
      els.sessionMetaLabel.textContent = `${gradeLabel}${diffStr} · ${session.score.correct}/${session.score.total} Correct`;

      const idx = session.currentIndex;
      const total = session.questions.length;
      els.counter.textContent = `${idx + 1} / ${total}`;
      els.prevBtn.disabled = idx <= 0;
      els.nextBtn.disabled = idx >= total - 1;

      els.progressDots.innerHTML = '';
      session.questions.forEach((item, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'progress-dot';
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(i === idx));
        btn.setAttribute('aria-label', `Question ${i + 1}: ${item.question.topic}`);
        btn.title = `Q${i + 1}: ${item.question.topic}`;

        if (item.status === 'correct') btn.classList.add('is-correct');
        else if (item.status === 'attempted') btn.classList.add('is-attempted');
        else if (item.status === 'in-progress' || item.hasInk) btn.classList.add('is-in-progress');
        if (i === idx) btn.classList.add('is-current');

        btn.textContent = item.status === 'correct' ? `${i + 1}✓` : String(i + 1);
        btn.addEventListener('click', async () => {
          if (i === sessionMgr.session.currentIndex) return;
          await persistCurrentWork();
          await sessionMgr.setCurrentIndex(i);
          await renderCurrentQuestion();
        });
        els.progressDots.appendChild(btn);
      });

      const activeDot = els.progressDots.children[idx];
      if (activeDot && typeof activeDot.scrollIntoView === 'function') {
        activeDot.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      }
    }

    function renderQuickKeys(keys) {
      els.quickKeysBar.innerHTML = '';
      if (!Array.isArray(keys) || !keys.length) {
        els.quickKeysBar.hidden = true;
        return;
      }
      els.quickKeysBar.hidden = false;
      keys.forEach((sym) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quick-key-btn';
        btn.textContent = sym.trim() === 'R' ? 'R (Remainder)' : sym;
        btn.title = `Insert "${sym}"`;
        btn.addEventListener('click', () => {
          const input = els.answerInput;
          const start = input.selectionStart != null ? input.selectionStart : input.value.length;
          const end = input.selectionEnd != null ? input.selectionEnd : input.value.length;
          if (sym === '<' || sym === '>' || sym === '=') {
            input.value = sym;
          } else {
            input.value = input.value.slice(0, start) + sym + input.value.slice(end);
          }
          input.focus();
        });
        els.quickKeysBar.appendChild(btn);
      });
    }

    function syncAnswerInputMode(q) {
      const ansType = q && q.answer ? q.answer.type : 'integer';
      if (ansType === 'text') {
        els.answerInput.setAttribute('inputmode', 'text');
        return;
      }
      if (uiState.preferOsKeyboard) {
        const osMode = ansType === 'integer' ? 'numeric' : ansType === 'decimal' ? 'decimal' : 'text';
        els.answerInput.setAttribute('inputmode', osMode);
      } else {
        // Suppress the oversized OS soft keyboard when our built-in touch math keypad is active
        els.answerInput.setAttribute('inputmode', 'none');
      }
    }

    function renderMathKeypadExtras(q) {
      const ansType = q && q.answer ? q.answer.type : 'integer';
      const box = els.mathKeypadExtras;
      box.innerHTML = '';

      let extras = [];
      if (ansType === 'comparison') {
        extras = [
          { key: '<', label: '<', replace: true },
          { key: '>', label: '>', replace: true },
          { key: '=', label: '=', replace: true }
        ];
      } else if (ansType === 'fraction') {
        extras = [
          { key: '/', label: '/' },
          { key: ' ', label: 'Space (1 1/2)' },
          { key: '.', label: '.' }
        ];
      } else if (ansType === 'remainder') {
        extras = [
          { key: ' R', label: 'R (Remainder)' },
          { key: '.', label: '.' }
        ];
      } else if (ansType === 'decimal') {
        extras = [
          { key: '.', label: '.' },
          { key: '-', label: '−' }
        ];
      } else {
        extras = [
          { key: '.', label: '.' },
          { key: '/', label: '/' },
          { key: ' R', label: 'R' }
        ];
      }

      extras.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'math-key';
        btn.dataset.mathKey = item.key;
        if (item.replace) btn.dataset.replaceAll = 'true';
        btn.textContent = item.label;
        box.appendChild(btn);
      });
    }

    function openMathKeypad() {
      const item = sessionMgr.getCurrentItem();
      const q = item ? item.question : null;
      if (q && q.answer && q.answer.type === 'text') {
        // Text-answer custom questions use the full OS keyboard
        els.mathKeypad.hidden = true;
        return;
      }
      uiState.preferOsKeyboard = false;
      syncAnswerInputMode(q);
      renderMathKeypadExtras(q);
      els.mathKeypad.hidden = false;
    }

    function closeMathKeypad() {
      els.mathKeypad.hidden = true;
    }

    let wrongEdgeTimer = null;
    let wrongShakeTimer = null;

    function clearWrongFlash() {
      if (wrongEdgeTimer) {
        clearTimeout(wrongEdgeTimer);
        wrongEdgeTimer = null;
      }
      if (wrongShakeTimer) {
        clearTimeout(wrongShakeTimer);
        wrongShakeTimer = null;
      }
      if (els.wrongEdgeFlash) els.wrongEdgeFlash.classList.remove('is-flashing');
      els.answerInput.classList.remove('is-wrong-shake');
    }

    function triggerWrongEdgeFlash() {
      celebrations.clearEdge();
      clearWrongFlash();
      const overlay = els.wrongEdgeFlash;
      if (overlay) {
        void overlay.offsetWidth;
        overlay.classList.add('is-flashing');
        wrongEdgeTimer = setTimeout(() => {
          overlay.classList.remove('is-flashing');
          wrongEdgeTimer = null;
        }, 1150);
      }
      void els.answerInput.offsetWidth;
      els.answerInput.classList.add('is-wrong-shake');
      wrongShakeTimer = setTimeout(() => {
        els.answerInput.classList.remove('is-wrong-shake');
        wrongShakeTimer = null;
      }, 420);
    }

    if (els.wrongEdgeFlash) {
      els.wrongEdgeFlash.addEventListener('animationend', () => {
        els.wrongEdgeFlash.classList.remove('is-flashing');
      });
    }
    els.answerInput.addEventListener('animationend', () => {
      els.answerInput.classList.remove('is-wrong-shake');
    });

    function handleMathKeyPress(key, replaceAll) {
      const input = els.answerInput;
      if (key === 'clear') {
        input.value = '';
        input.focus();
        return;
      }
      if (key === 'back') {
        const start = input.selectionStart != null ? input.selectionStart : input.value.length;
        const end = input.selectionEnd != null ? input.selectionEnd : input.value.length;
        if (start !== end) {
          input.value = input.value.slice(0, start) + input.value.slice(end);
          input.setSelectionRange(start, start);
        } else if (start > 0) {
          input.value = input.value.slice(0, start - 1) + input.value.slice(start);
          input.setSelectionRange(start - 1, start - 1);
        }
        input.focus();
        return;
      }
      if (replaceAll) {
        input.value = key;
        input.focus();
        return;
      }
      const start = input.selectionStart != null ? input.selectionStart : input.value.length;
      const end = input.selectionEnd != null ? input.selectionEnd : input.value.length;
      input.value = input.value.slice(0, start) + key + input.value.slice(end);
      const nextPos = start + key.length;
      try {
        input.setSelectionRange(nextPos, nextPos);
      } catch {
        // Ignore selection errors on unsupported input types
      }
      input.focus();
    }

    function syncAdvanceButton(item) {
      const session = sessionMgr.session;
      if (!session || !item) return;
      const isLast = session.currentIndex >= session.questions.length - 1;
      if (item.status === 'correct') {
        els.advanceBtn.hidden = false;
        els.advanceBtn.textContent = isLast ? 'Finish ✓' : 'Next →';
      } else {
        els.advanceBtn.hidden = true;
      }
    }

    function syncStatusTag(status) {
      els.statusTag.className = 'tag tag-status';
      if (status === 'correct') {
        els.statusTag.hidden = false;
        els.statusTag.classList.add('is-correct');
        els.statusTag.textContent = 'Correct ✓';
      } else if (status === 'attempted') {
        els.statusTag.hidden = false;
        els.statusTag.classList.add('is-attempted');
        els.statusTag.textContent = 'Try Again';
      } else {
        els.statusTag.textContent = '';
        els.statusTag.hidden = true;
      }
    }

    async function renderCurrentQuestion() {
      const item = sessionMgr.getCurrentItem();
      if (!item) return;

      const q = item.question;
      renderProgressBar();

      els.gradeBadge.textContent = String(q.grade).includes('&') ? `Grades ${q.grade}` : `${q.grade}th Grade`;
      els.topicBadge.textContent = q.topic;
      els.customBadge.hidden = !q.isCustom;
      syncStatusTag(item.status);
      els.prompt.innerHTML = q.promptHtml;

      if (q.diagramHtml) {
        els.diagram.innerHTML = q.diagramHtml;
        els.diagram.hidden = false;
      } else {
        els.diagram.innerHTML = '';
        els.diagram.hidden = true;
      }

      els.hint.textContent = q.hint || '';
      els.hint.hidden = true;
      els.answerInput.placeholder = q.placeholder || 'Tap to enter answer...';
      uiState.preferOsKeyboard = false;
      syncAnswerInputMode(q);
      renderMathKeypadExtras(q);
      closeMathKeypad();
      clearWrongFlash();
      celebrations.clearEdge();
      celebrations.dismissPopup();
      renderQuickKeys(q.quickKeys);

      els.answerFeedback.textContent = '';
      els.answerFeedback.className = 'answer-feedback';

      const saved = await Storage.getWork(q.id);
      if (saved) {
        pad.loadStrokes(saved.strokes || []);
        els.answerInput.value = saved.answerInput || item.answerInput || '';
        setSaveStatus('Loaded saved work', true);
      } else {
        pad.loadStrokes([]);
        els.answerInput.value = item.answerInput || '';
        setSaveStatus('Ready to write', false);
      }

      if (item.status === 'correct') {
        els.answerFeedback.textContent = `Correct! Answer: ${q.displayAnswer}`;
        els.answerFeedback.classList.add('is-correct');
      } else if (item.status === 'attempted') {
        els.answerFeedback.textContent = 'Previous attempt saved — check your steps and try again!';
        els.answerFeedback.classList.add('is-wrong');
      }

      syncAdvanceButton(item);
    }

    // ---- Topbar Profile Switcher, COG Test & Parent Dashboard ----
    els.profileSwitchBtn.addEventListener('click', async () => {
      await persistCurrentWork();
      await parentDashboard.openProfileSwitcher();
    });

    if (els.cogTestBtn) {
      els.cogTestBtn.addEventListener('click', async () => {
        await persistCurrentWork();
        const grade = uiState.activeProfile ? String(uiState.activeProfile.grade) : '4';
        const levelParam = grade === '5' ? '5th' : 'mixed';
        global.location.href = `cog/index.html?level=${levelParam}&back=../index.html`;
      });
    }

    els.parentDashBtn.addEventListener('click', async () => {
      await persistCurrentWork();
      await parentDashboard.openParentAccess();
    });

    // ---- Navigation ----
    els.prevBtn.addEventListener('click', async () => {
      if (!sessionMgr.session || sessionMgr.session.currentIndex <= 0) return;
      await persistCurrentWork();
      await sessionMgr.setCurrentIndex(sessionMgr.session.currentIndex - 1);
      await renderCurrentQuestion();
    });

    els.nextBtn.addEventListener('click', async () => {
      if (!sessionMgr.session || sessionMgr.session.currentIndex >= sessionMgr.session.questions.length - 1) return;
      await persistCurrentWork();
      await sessionMgr.setCurrentIndex(sessionMgr.session.currentIndex + 1);
      await renderCurrentQuestion();
    });

    els.advanceBtn.addEventListener('click', async () => {
      await persistCurrentWork();
      const session = sessionMgr.session;
      if (!session) return;
      if (session.currentIndex < session.questions.length - 1) {
        await sessionMgr.setCurrentIndex(session.currentIndex + 1);
        await renderCurrentQuestion();
      } else {
        await openSessionSummary();
      }
    });

    // ---- Touch Math Keypad Events ----
    els.answerInput.addEventListener('pointerdown', () => {
      if (!uiState.preferOsKeyboard) {
        openMathKeypad();
      }
    });

    els.answerInput.addEventListener('focus', () => {
      if (!uiState.preferOsKeyboard) {
        openMathKeypad();
      }
    });

    els.keypadToggleBtn.addEventListener('click', () => {
      if (els.mathKeypad.hidden) {
        openMathKeypad();
        els.answerInput.focus();
      } else {
        closeMathKeypad();
      }
    });

    els.closeMathKeypadBtn.addEventListener('click', () => closeMathKeypad());

    els.useOsKeyboardBtn.addEventListener('click', () => {
      const item = sessionMgr.getCurrentItem();
      uiState.preferOsKeyboard = true;
      closeMathKeypad();
      syncAnswerInputMode(item ? item.question : null);
      els.answerInput.blur();
      setTimeout(() => els.answerInput.focus(), 40);
    });

    // Prevent pointerdown on keypad keys from blurring the answer input or leaking to canvas
    els.mathKeypad.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.target.closest('button')) {
        e.preventDefault();
      }
    });

    els.mathKeypad.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-math-key]');
      if (!btn) return;
      handleMathKeyPress(btn.dataset.mathKey, btn.dataset.replaceAll === 'true');
    });

    els.mathKeypadSubmitBtn.addEventListener('click', () => {
      if (typeof els.answerForm.requestSubmit === 'function') {
        els.answerForm.requestSubmit();
      } else {
        els.answerForm.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });

    // ---- Hint & Answer Checking ----
    els.hintBtn.addEventListener('click', async () => {
      els.hint.hidden = !els.hint.hidden;
      if (!els.hint.hidden) {
        await sessionMgr.markHintUsed();
      }
    });

    els.answerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const result = await sessionMgr.submitAnswer(els.answerInput.value);
      const item = sessionMgr.getCurrentItem();

      els.answerFeedback.className = 'answer-feedback';
      if (result.isEmpty) {
        els.answerFeedback.textContent = result.feedback;
        els.answerFeedback.classList.add('is-wrong');
        return;
      }

      els.answerFeedback.textContent = result.feedback;
      els.answerFeedback.classList.add(result.isCorrect ? 'is-correct' : 'is-wrong');

      if (result.isCorrect) {
        closeMathKeypad();
        clearWrongFlash();
        celebrations.triggerCorrect();
      } else {
        triggerWrongEdgeFlash();
      }

      syncStatusTag(item.status);
      syncAdvanceButton(item);
      await persistCurrentWork();
    });

    // ---- Ink Toolbar ----
    els.toolBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        els.toolBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        pad.setTool(btn.dataset.tool);
      });
    });

    els.swatches.forEach((btn) => {
      btn.addEventListener('click', () => {
        const color = btn.dataset.color;
        pad.setColor(color);
        Storage.savePrefs({ color });
        syncColorUi(color);

        if (pad.tool === 'eraser') {
          pad.setTool('pen');
          els.toolBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.tool === 'pen'));
        }
      });
    });

    els.sizeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const size = Number(btn.dataset.size);
        pad.setSize(size);
        Storage.savePrefs({ size });
        syncSizeUi(size);
      });
    });

    els.paperSelect.addEventListener('change', () => {
      const style = els.paperSelect.value;
      pad.setPaperStyle(style);
      Storage.savePrefs({ paperStyle: style });
      if (pad.hasInk()) scheduleAutoSave();
    });

    els.palmRejectBtn.addEventListener('click', () => {
      const next = !pad.palmReject;
      pad.setPalmReject(next);
      Storage.savePrefs({ palmReject: next });
      syncPalmRejectUi();
    });

    els.undoBtn.addEventListener('click', () => pad.undo());
    els.redoBtn.addEventListener('click', () => pad.redo());
    els.clearBtn.addEventListener('click', () => pad.clear());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeMathKeypad();
        els.setupModal.hidden = true;
        els.summaryModal.hidden = true;
        els.savedModal.hidden = true;
        document.getElementById('profileSwitcherModal').hidden = true;
        document.getElementById('parentModal').hidden = true;
        return;
      }
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) pad.redo();
        else pad.undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        pad.redo();
      }
    });

    // =========================================================================
    // NEW PRACTICE SESSION SETUP MODAL
    // =========================================================================

    function renderSetupTopics(resetSelection) {
      const topics = MathEngine.getTopicsByGrade(uiState.setupGrade);
      if (resetSelection) {
        uiState.setupSelectedTopics = new Set(topics.map((t) => t.id));
      } else {
        const validIds = new Set(topics.map((t) => t.id));
        const kept = new Set();
        uiState.setupSelectedTopics.forEach((id) => {
          if (validIds.has(id)) kept.add(id);
        });
        uiState.setupSelectedTopics = kept.size ? kept : new Set(topics.map((t) => t.id));
      }

      els.setupTopicsGrid.innerHTML = '';
      topics.forEach((topic) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'topic-chip';
        if (uiState.setupSelectedTopics.has(topic.id)) {
          chip.classList.add('is-selected');
        }
        chip.innerHTML = `
          <div class="topic-chip-top">
            <span class="topic-chip-title">${topic.name}</span>
            <span class="topic-chip-grade">${topic.grade}th</span>
          </div>
          <span class="topic-chip-desc">${topic.description}</span>
        `;
        chip.addEventListener('click', () => {
          if (uiState.setupSelectedTopics.has(topic.id)) {
            uiState.setupSelectedTopics.delete(topic.id);
          } else {
            uiState.setupSelectedTopics.add(topic.id);
          }
          chip.classList.toggle('is-selected', uiState.setupSelectedTopics.has(topic.id));
          syncSetupFooter();
        });
        els.setupTopicsGrid.appendChild(chip);
      });

      syncSetupFooter();
    }

    function syncSetupFooter() {
      const selCount = uiState.setupSelectedTopics.size;
      els.setupSelectionNote.textContent =
        selCount === 0
          ? 'Pick at least 1 topic to start'
          : `${selCount} ${selCount === 1 ? 'topic' : 'topics'} selected`;
      els.startSessionBtn.disabled = selCount === 0;
      els.startSessionBtn.textContent = `Start ${uiState.setupCount}-Question Practice`;
    }

    function loadChildDefaultsIntoSetup() {
      const p = uiState.activeProfile;
      if (!p) return;
      uiState.setupGrade = p.grade || '4';
      uiState.setupDifficulty = p.difficulty || 'standard';
      uiState.setupCount = p.dailyCount || 8;
      els.setupIncludeCustom.checked = p.includeCustomQuestions !== false;

      // If the child has cross-grade skills enabled, automatically show 'all' grade view so all enabled skills are visible
      const enabled = Array.isArray(p.enabledTopics) && p.enabledTopics.length ? p.enabledTopics : [];
      const hasG4 = enabled.some((id) => id.startsWith('g4-'));
      const hasG5 = enabled.some((id) => id.startsWith('g5-'));
      if (hasG4 && hasG5) uiState.setupGrade = 'all';

      els.setupGradeBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.grade === String(uiState.setupGrade)));
      els.setupDiffBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.diff === uiState.setupDifficulty));
      els.setupCountBtns.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.count) === Number(uiState.setupCount)));

      uiState.setupSelectedTopics = new Set(enabled);
      renderSetupTopics(enabled.length === 0);
    }

    function openSetupModal() {
      const p = uiState.activeProfile;
      els.setupModalSubtitle.textContent = p
        ? `Building a practice session for ${p.avatar || ''} ${p.name}.`
        : 'Choose grade level, difficulty, number of questions, and math topics.';
      loadChildDefaultsIntoSetup();
      els.setupModal.hidden = false;
    }

    els.setupGradeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.setupGrade = btn.dataset.grade;
        els.setupGradeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        renderSetupTopics(true);
      });
    });

    els.setupDiffBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.setupDifficulty = btn.dataset.diff;
        els.setupDiffBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    els.setupCountBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.setupCount = Number(btn.dataset.count);
        els.setupCountBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        syncSetupFooter();
      });
    });

    els.useChildDefaultsBtn.addEventListener('click', () => loadChildDefaultsIntoSetup());
    els.selectAllTopicsBtn.addEventListener('click', () => renderSetupTopics(true));
    els.clearAllTopicsBtn.addEventListener('click', () => {
      uiState.setupSelectedTopics.clear();
      Array.from(els.setupTopicsGrid.children).forEach((el) => el.classList.remove('is-selected'));
      syncSetupFooter();
    });

    els.newPracticeBtn.addEventListener('click', async () => {
      await persistCurrentWork();
      openSetupModal();
    });

    els.closeSetupModalBtn.addEventListener('click', () => { els.setupModal.hidden = true; });
    els.cancelSetupBtn.addEventListener('click', () => { els.setupModal.hidden = true; });
    els.setupModal.addEventListener('click', (e) => {
      if (e.target === els.setupModal) els.setupModal.hidden = true;
    });

    els.startSessionBtn.addEventListener('click', async () => {
      if (!uiState.setupSelectedTopics.size) return;
      els.setupModal.hidden = true;
      await sessionMgr.startDailyPractice(uiState.activeProfile, {
        grade: uiState.setupGrade,
        difficulty: uiState.setupDifficulty,
        count: uiState.setupCount,
        topicIds: Array.from(uiState.setupSelectedTopics),
        subskillIds: [],
        includeCustomQuestions: els.setupIncludeCustom.checked
      });
      await renderCurrentQuestion();
    });

    // =========================================================================
    // SESSION SUMMARY MODAL
    // =========================================================================

    async function openSessionSummary(targetSessionId) {
      await persistCurrentWork();
      if (targetSessionId && (!sessionMgr.session || sessionMgr.session.id !== targetSessionId)) {
        await sessionMgr.loadSessionById(targetSessionId);
        await renderCurrentQuestion();
      }

      const summary = await sessionMgr.completeSession();
      if (!summary) return;

      const workList = await Storage.getWorkBySession(summary.session.id);
      const workByQ = {};
      workList.forEach((w) => { workByQ[w.questionId] = w; });

      uiState.lastSummaryMissedTopics = summary.missedTopicIds;

      const headline =
        summary.percent === 100
          ? 'Awesome job — Perfect Score!'
          : summary.percent >= 80
          ? 'Great work on this practice set!'
          : summary.percent >= 50
          ? 'Nice effort! Review your steps below.'
          : 'Good practice! Let’s review the tricky ones together.';

      els.summarySubtitle.textContent = `${summary.session.title} · Completed ${formatDateShort(summary.session.completedAt)}`;
      els.summaryHero.innerHTML = `
        <div>
          <h3 class="summary-headline">${headline}</h3>
          <p class="summary-sub">Every scratchpad drawing is saved locally so you and your parents can review how you solved each step.</p>
        </div>
        <div class="summary-stats">
          <div class="stat-pill">
            <div class="stat-pill-value">${summary.correct}/${summary.total}</div>
            <div class="stat-pill-label">Correct</div>
          </div>
          <div class="stat-pill">
            <div class="stat-pill-value">${summary.percent}%</div>
            <div class="stat-pill-label">Accuracy</div>
          </div>
          <div class="stat-pill">
            <div class="stat-pill-value">${formatDuration(summary.elapsedMs)}</div>
            <div class="stat-pill-label">Time</div>
          </div>
        </div>
      `;

      els.summaryTopics.innerHTML = '';
      summary.topicBreakdown.forEach((row) => {
        const card = document.createElement('div');
        card.className = 'topic-stat-card';
        const barClass = row.accuracy >= 80 ? '' : row.accuracy >= 50 ? 'is-mid' : 'is-low';
        card.innerHTML = `
          <div class="topic-stat-top">
            <span>${row.label}</span>
            <span>${row.correct}/${row.total} (${row.accuracy}%)</span>
          </div>
          <div class="topic-bar-track">
            <div class="topic-bar-fill ${barClass}" style="width: ${row.accuracy}%"></div>
          </div>
        `;
        els.summaryTopics.appendChild(card);
      });

      els.summaryQuestionsGrid.innerHTML = '';
      summary.session.questions.forEach((item, i) => {
        const q = item.question;
        const saved = workByQ[q.id];
        const card = document.createElement('article');
        card.className = 'saved-card';

        if (saved && saved.snapshotDataUrl) {
          const img = document.createElement('img');
          img.className = 'saved-thumb';
          img.src = saved.snapshotDataUrl;
          img.alt = `Scratchpad work for Q${i + 1}`;
          card.appendChild(img);
        } else {
          const placeholder = document.createElement('div');
          placeholder.className = 'saved-thumb-empty';
          placeholder.textContent = 'No scratchpad strokes drawn';
          card.appendChild(placeholder);
        }

        const body = document.createElement('div');
        body.className = 'saved-card-body';

        const promptEl = document.createElement('div');
        promptEl.className = 'saved-card-prompt';
        promptEl.textContent = `Q${i + 1}. ${q.promptText}`;

        const meta = document.createElement('div');
        meta.className = 'saved-card-meta';
        const typed = item.answerInput ? `Your answer: ${item.answerInput}` : 'Not answered';
        const pill = document.createElement('span');
        pill.className = `status-pill ${item.status}`;
        pill.textContent =
          item.status === 'correct'
            ? 'Correct'
            : item.status === 'attempted'
            ? 'Needs Review'
            : 'Unanswered';
        const metaText = document.createElement('span');
        metaText.textContent = typed;
        meta.appendChild(metaText);
        meta.appendChild(pill);

        const sol = document.createElement('div');
        sol.className = 'saved-card-solution';
        sol.textContent = `Answer: ${q.displayAnswer}${q.solutionSteps ? ` · ${q.solutionSteps}` : ''}`;

        const actions = document.createElement('div');
        actions.className = 'saved-card-actions';
        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'primary-btn';
        openBtn.textContent = 'Open on Scratchpad';
        openBtn.addEventListener('click', async () => {
          els.summaryModal.hidden = true;
          await sessionMgr.setCurrentIndex(i);
          await renderCurrentQuestion();
        });
        actions.appendChild(openBtn);

        body.appendChild(promptEl);
        body.appendChild(meta);
        body.appendChild(sol);
        body.appendChild(actions);
        card.appendChild(body);
        els.summaryQuestionsGrid.appendChild(card);
      });

      els.retryMissedTopicsBtn.hidden = summary.missedTopicIds.length === 0;
      els.summaryModal.hidden = false;
    }

    els.finishSessionBtn.addEventListener('click', () => openSessionSummary());
    els.closeSummaryModalBtn.addEventListener('click', () => { els.summaryModal.hidden = true; });
    els.keepWorkingBtn.addEventListener('click', () => { els.summaryModal.hidden = true; });
    els.summaryModal.addEventListener('click', (e) => {
      if (e.target === els.summaryModal) els.summaryModal.hidden = true;
    });

    els.retryMissedTopicsBtn.addEventListener('click', async () => {
      els.summaryModal.hidden = true;
      const missed = uiState.lastSummaryMissedTopics;
      const current = sessionMgr.session;
      await sessionMgr.startDailyPractice(uiState.activeProfile, {
        grade: current ? current.grade : '4',
        count: Math.max(5, Math.min(8, missed.length * 2)),
        topicIds: missed,
        includeCustomQuestions: false
      });
      await renderCurrentQuestion();
    });

    els.summaryNewSessionBtn.addEventListener('click', () => {
      els.summaryModal.hidden = true;
      openSetupModal();
    });

    // =========================================================================
    // SAVED SESSIONS & SCRATCHPADS MODAL
    // =========================================================================

    function getSavedScopeProfileId() {
      if (uiState.savedProfileScope === 'all') return 'all';
      return uiState.activeProfile ? uiState.activeProfile.id : 'all';
    }

    async function renderSavedModal() {
      const showSessions = uiState.savedTab === 'sessions';
      els.savedTabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.savedTab === uiState.savedTab));
      els.profileScopeBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.profileScope === uiState.savedProfileScope));
      els.scratchpadFilters.hidden = showSessions;
      els.savedSessionsList.hidden = !showSessions;
      els.savedWorkGrid.hidden = showSessions;

      if (showSessions) {
        await renderSavedSessions();
      } else {
        await renderSavedScratchpads();
      }
    }

    async function renderSavedSessions() {
      const sessions = await Storage.getAllSessions(getSavedScopeProfileId());
      els.savedSessionsList.innerHTML = '';

      if (!sessions.length) {
        const empty = document.createElement('div');
        empty.className = 'saved-empty';
        empty.textContent = 'No practice sessions saved yet for this view.';
        els.savedSessionsList.appendChild(empty);
        return;
      }

      sessions.forEach((sess) => {
        const card = document.createElement('article');
        card.className = 'session-row-card';
        if (sessionMgr.session && sessionMgr.session.id === sess.id) {
          card.classList.add('is-current');
        }

        const score = sess.score || { correct: 0, total: sess.questionCount || 0 };
        const pct = score.total ? Math.round((score.correct / score.total) * 100) : 0;

        const left = document.createElement('div');
        const title = document.createElement('div');
        title.className = 'session-row-title';
        title.textContent = `${sess.profileAvatar ? sess.profileAvatar + ' ' : ''}${sess.title || 'Practice Session'}`;

        const meta = document.createElement('div');
        meta.className = 'session-row-meta';

        const pill = document.createElement('span');
        pill.className = `status-pill ${sess.status || 'active'}`;
        pill.textContent = sess.status === 'completed' ? 'Completed' : 'In Progress';

        const infoSpan = document.createElement('span');
        infoSpan.textContent = `${score.correct}/${score.total} correct (${pct}%) · ${formatDateShort(sess.startedAt)}`;

        meta.appendChild(pill);
        meta.appendChild(infoSpan);
        left.appendChild(title);
        left.appendChild(meta);

        const actions = document.createElement('div');
        actions.className = 'session-row-actions';

        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'primary-btn';
        openBtn.textContent = sessionMgr.session && sessionMgr.session.id === sess.id ? 'Current' : 'Open';
        openBtn.addEventListener('click', async () => {
          els.savedModal.hidden = true;
          if (sess.profileId && (!uiState.activeProfile || uiState.activeProfile.id !== sess.profileId)) {
            const p = uiState.profiles.find((pr) => pr.id === sess.profileId);
            if (p) {
              uiState.activeProfile = p;
              sessionMgr.activeProfile = p;
              Storage.savePrefs({ activeProfileId: p.id });
              renderActiveProfilePill();
            }
          }
          await sessionMgr.loadSessionById(sess.id);
          await refreshSavedCount();
          await renderCurrentQuestion();
        });

        const summaryBtn = document.createElement('button');
        summaryBtn.type = 'button';
        summaryBtn.className = 'ghost-btn';
        summaryBtn.textContent = 'Summary';
        summaryBtn.addEventListener('click', async () => {
          els.savedModal.hidden = true;
          await openSessionSummary(sess.id);
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'danger-ghost-btn';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', async () => {
          const deletingCurrent = sessionMgr.session && sessionMgr.session.id === sess.id;
          await Storage.deleteSession(sess.id, true);
          await refreshSavedCount();
          if (deletingCurrent) {
            await sessionMgr.initOrResumeForProfile(uiState.activeProfile);
            await renderCurrentQuestion();
          }
          await renderSavedSessions();
        });

        actions.appendChild(openBtn);
        actions.appendChild(summaryBtn);
        actions.appendChild(delBtn);

        card.appendChild(left);
        card.appendChild(actions);
        els.savedSessionsList.appendChild(card);
      });
    }

    async function renderSavedScratchpads() {
      const entries = await Storage.getAllWork(getSavedScopeProfileId());
      const filtered =
        uiState.workFilter === 'all'
          ? entries
          : entries.filter((e) => e.status === uiState.workFilter);

      els.savedWorkGrid.innerHTML = '';

      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'saved-empty';
        empty.textContent =
          uiState.workFilter === 'all'
            ? 'No scratchpad work saved yet. Draw on any problem and it will save automatically!'
            : 'No saved scratchpad pages match this filter.';
        els.savedWorkGrid.appendChild(empty);
        return;
      }

      filtered.forEach((entry) => {
        const card = document.createElement('article');
        card.className = 'saved-card';

        if (entry.snapshotDataUrl) {
          const img = document.createElement('img');
          img.className = 'saved-thumb';
          img.src = entry.snapshotDataUrl;
          img.alt = `Saved scratchpad for ${entry.promptText}`;
          card.appendChild(img);
        } else {
          const emptyThumb = document.createElement('div');
          emptyThumb.className = 'saved-thumb-empty';
          emptyThumb.textContent = 'No preview';
          card.appendChild(emptyThumb);
        }

        const body = document.createElement('div');
        body.className = 'saved-card-body';

        const promptEl = document.createElement('div');
        promptEl.className = 'saved-card-prompt';
        promptEl.textContent = entry.promptText;

        const meta = document.createElement('div');
        meta.className = 'saved-card-meta';
        const answerLabel = entry.answerInput ? `Answer: ${entry.answerInput}` : 'No answer typed';
        const pill = document.createElement('span');
        pill.className = `status-pill ${entry.status || 'in-progress'}`;
        pill.textContent =
          entry.status === 'correct'
            ? 'Correct'
            : entry.status === 'attempted'
            ? 'Needs Review'
            : 'In Progress';

        const metaText = document.createElement('span');
        const ownerPrefix = entry.profileName ? `${entry.profileName} · ` : '';
        metaText.textContent = `${ownerPrefix}${entry.grade}th · ${answerLabel}`;
        meta.appendChild(metaText);
        meta.appendChild(pill);

        const actions = document.createElement('div');
        actions.className = 'saved-card-actions';

        if (entry.sessionId) {
          const openBtn = document.createElement('button');
          openBtn.type = 'button';
          openBtn.className = 'primary-btn';
          openBtn.textContent = 'Open';
          openBtn.addEventListener('click', async () => {
            els.savedModal.hidden = true;
            const loaded = await sessionMgr.loadSessionById(entry.sessionId, entry.questionId);
            if (loaded) {
              await renderCurrentQuestion();
            }
          });
          actions.appendChild(openBtn);
        }

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'danger-ghost-btn';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', async () => {
          await Storage.deleteWork(entry.questionId);
          const cur = sessionMgr.getCurrentItem();
          if (cur && cur.question.id === entry.questionId) {
            pad.loadStrokes([]);
            els.answerInput.value = '';
            els.answerFeedback.textContent = '';
            setSaveStatus('Ready to write', false);
          }
          await refreshSavedCount();
          await renderSavedScratchpads();
        });

        actions.appendChild(delBtn);

        body.appendChild(promptEl);
        body.appendChild(meta);
        body.appendChild(actions);
        card.appendChild(body);
        els.savedWorkGrid.appendChild(card);
      });
    }

    els.savedTabBtns.forEach((btn) => {
      btn.addEventListener('click', async () => {
        uiState.savedTab = btn.dataset.savedTab;
        await renderSavedModal();
      });
    });

    els.profileScopeBtns.forEach((btn) => {
      btn.addEventListener('click', async () => {
        uiState.savedProfileScope = btn.dataset.profileScope;
        await renderSavedModal();
      });
    });

    els.workFilterBtns.forEach((btn) => {
      btn.addEventListener('click', async () => {
        uiState.workFilter = btn.dataset.workFilter;
        els.workFilterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        await renderSavedScratchpads();
      });
    });

    els.savedWorkBtn.addEventListener('click', async () => {
      await persistCurrentWork();
      await renderSavedModal();
      els.savedModal.hidden = false;
    });

    els.closeModalBtn.addEventListener('click', () => { els.savedModal.hidden = true; });
    els.savedModal.addEventListener('click', (e) => {
      if (e.target === els.savedModal) els.savedModal.hidden = true;
    });

    // ---- Initial Boot ----
    uiState.profiles = await Storage.getAllProfiles();
    const savedProfileId = Storage.getPrefs().activeProfileId;
    uiState.activeProfile =
      uiState.profiles.find((p) => p.id === savedProfileId) || uiState.profiles[0] || null;
    if (uiState.activeProfile) {
      Storage.savePrefs({ activeProfileId: uiState.activeProfile.id });
    }
    renderActiveProfilePill();

    await sessionMgr.initOrResumeForProfile(uiState.activeProfile);
    await refreshSavedCount();
    await renderCurrentQuestion();
  });
})(window);
