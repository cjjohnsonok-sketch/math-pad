(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  document.addEventListener('DOMContentLoaded', () => {
    const Storage = MathPad.Storage;
    const Questions = MathPad.Questions;
    const Scratchpad = MathPad.Scratchpad;

    // DOM refs
    const els = {
      gradeBtns: Array.from(document.querySelectorAll('.pill-btn[data-grade]')),
      prevBtn: document.getElementById('prevQuestionBtn'),
      nextBtn: document.getElementById('nextQuestionBtn'),
      counter: document.getElementById('questionCounter'),
      gradeBadge: document.getElementById('questionGradeBadge'),
      topicBadge: document.getElementById('questionTopicBadge'),
      saveStatus: document.getElementById('saveStatus'),
      prompt: document.getElementById('questionPrompt'),
      hint: document.getElementById('questionHint'),
      hintBtn: document.getElementById('hintBtn'),
      answerForm: document.getElementById('answerForm'),
      answerInput: document.getElementById('answerInput'),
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
      savedWorkBtn: document.getElementById('savedWorkBtn'),
      savedCountBadge: document.getElementById('savedCountBadge'),
      savedModal: document.getElementById('savedModal'),
      closeModalBtn: document.getElementById('closeModalBtn'),
      savedWorkGrid: document.getElementById('savedWorkGrid')
    };

    const prefs = Storage.getPrefs();

    const state = {
      gradeFilter: 'all',
      filteredQuestions: Questions.all.slice(),
      currentIndex: 0,
      currentStatus: 'in-progress',
      saveTimer: null,
      badgeTimer: null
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
      }
    });

    // Apply saved preferences
    pad.setPalmReject(prefs.palmReject);
    pad.setPaperStyle(prefs.paperStyle);
    pad.setColor(prefs.color);
    pad.setSize(prefs.size);
    els.paperSelect.value = prefs.paperStyle;
    syncPalmRejectUi();
    syncColorUi(prefs.color);
    syncSizeUi(prefs.size);

    function currentQuestion() {
      return state.filteredQuestions[state.currentIndex];
    }

    function updateInputBadge(info) {
      if (state.badgeTimer) clearTimeout(state.badgeTimer);

      els.inputBadge.classList.remove('is-pen', 'is-rejected');
      if (info.type === 'rejected') {
        els.inputBadge.classList.add('is-rejected');
        els.inputBadge.textContent = 'Palm / finger touch ignored (Palm Reject ON)';
        state.badgeTimer = setTimeout(() => {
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
      if (state.saveTimer) clearTimeout(state.saveTimer);
      state.saveTimer = setTimeout(() => {
        persistCurrentWork();
      }, 450);
    }

    async function persistCurrentWork() {
      const q = currentQuestion();
      if (!q) return;

      const strokes = pad.getStrokes();
      const answerVal = els.answerInput.value.trim();

      if (!strokes.length && !answerVal && state.currentStatus === 'in-progress') {
        const existing = await Storage.getWork(q.id);
        if (existing) {
          await Storage.deleteWork(q.id);
          refreshSavedCount();
        }
        setSaveStatus('Ready to write', false);
        return;
      }

      await Storage.saveWork({
        questionId: q.id,
        grade: q.grade,
        topic: q.topic,
        promptText: q.promptText,
        strokes,
        paperStyle: pad.paperStyle,
        answerInput: answerVal,
        status: state.currentStatus,
        snapshotDataUrl: pad.exportSnapshot(900)
      });

      setSaveStatus('Saved locally', true);
      refreshSavedCount();
    }

    async function refreshSavedCount() {
      const all = await Storage.getAllWork();
      els.savedCountBadge.textContent = String(all.length);
    }

    async function loadQuestion(index) {
      if (!state.filteredQuestions.length) return;
      state.currentIndex = (index + state.filteredQuestions.length) % state.filteredQuestions.length;
      const q = currentQuestion();

      els.counter.textContent = `${state.currentIndex + 1} / ${state.filteredQuestions.length}`;
      els.gradeBadge.textContent = `${q.grade}th Grade`;
      els.topicBadge.textContent = q.topic;
      els.prompt.innerHTML = q.promptHtml;
      els.hint.textContent = q.hint;
      els.hint.hidden = true;
      els.answerInput.placeholder = q.placeholder || 'Type final answer...';
      els.answerFeedback.textContent = '';
      els.answerFeedback.className = 'answer-feedback';

      const saved = await Storage.getWork(q.id);
      if (saved) {
        pad.loadStrokes(saved.strokes || []);
        els.answerInput.value = saved.answerInput || '';
        state.currentStatus = saved.status || 'in-progress';
        if (state.currentStatus === 'correct') {
          els.answerFeedback.textContent = `Correct! Answer: ${q.displayAnswer}`;
          els.answerFeedback.classList.add('is-correct');
        }
        setSaveStatus('Loaded saved work', true);
      } else {
        pad.loadStrokes([]);
        els.answerInput.value = '';
        state.currentStatus = 'in-progress';
        setSaveStatus('Ready to write', false);
      }
    }

    // Grade filter buttons
    els.gradeBtns.forEach((btn) => {
      btn.addEventListener('click', async () => {
        await persistCurrentWork();
        const grade = btn.dataset.grade;
        state.gradeFilter = grade;
        els.gradeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));

        state.filteredQuestions =
          grade === 'all'
            ? Questions.all.slice()
            : Questions.all.filter((q) => String(q.grade) === grade);
        await loadQuestion(0);
      });
    });

    // Prev / Next question navigation
    els.prevBtn.addEventListener('click', async () => {
      await persistCurrentWork();
      await loadQuestion(state.currentIndex - 1);
    });

    els.nextBtn.addEventListener('click', async () => {
      await persistCurrentWork();
      await loadQuestion(state.currentIndex + 1);
    });

    // Hint toggle
    els.hintBtn.addEventListener('click', () => {
      els.hint.hidden = !els.hint.hidden;
    });

    // Answer check
    els.answerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = currentQuestion();
      const result = Questions.checkAnswer(q, els.answerInput.value);

      els.answerFeedback.className = 'answer-feedback';
      if (result.isEmpty) {
        els.answerFeedback.textContent = 'Type your final answer first!';
        els.answerFeedback.classList.add('is-wrong');
        return;
      }

      if (result.isCorrect) {
        state.currentStatus = 'correct';
        els.answerFeedback.textContent = `Nice work! ${q.displayAnswer} is correct.`;
        els.answerFeedback.classList.add('is-correct');
      } else {
        state.currentStatus = 'attempted';
        els.answerFeedback.textContent = 'Not quite yet — double-check your steps on the scratchpad and try again!';
        els.answerFeedback.classList.add('is-wrong');
      }

      await persistCurrentWork();
    });

    // Toolbar: Tools
    els.toolBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        els.toolBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        pad.setTool(btn.dataset.tool);
      });
    });

    // Toolbar: Colors (auto-switches off eraser if currently erasing)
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

    // Toolbar: Size
    els.sizeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const size = Number(btn.dataset.size);
        pad.setSize(size);
        Storage.savePrefs({ size });
        syncSizeUi(size);
      });
    });

    // Toolbar: Paper style
    els.paperSelect.addEventListener('change', () => {
      const style = els.paperSelect.value;
      pad.setPaperStyle(style);
      Storage.savePrefs({ paperStyle: style });
      if (pad.hasInk()) scheduleAutoSave();
    });

    // Toolbar: Palm rejection
    els.palmRejectBtn.addEventListener('click', () => {
      const next = !pad.palmReject;
      pad.setPalmReject(next);
      Storage.savePrefs({ palmReject: next });
      syncPalmRejectUi();
    });

    // Toolbar: Undo / Redo / Clear
    els.undoBtn.addEventListener('click', () => pad.undo());
    els.redoBtn.addEventListener('click', () => pad.redo());
    els.clearBtn.addEventListener('click', () => pad.clear());

    // Keyboard shortcuts (Ctrl+Z / Ctrl+Y)
    document.addEventListener('keydown', (e) => {
      if (document.activeElement === els.answerInput) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          pad.redo();
        } else {
          pad.undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        pad.redo();
      }
    });

    // Saved Work Modal
    async function renderSavedModal() {
      const entries = await Storage.getAllWork();
      els.savedWorkGrid.innerHTML = '';

      if (!entries.length) {
        const empty = document.createElement('div');
        empty.className = 'saved-empty';
        empty.textContent = 'No scratchpad work saved yet. Draw on any problem and it will save automatically here!';
        els.savedWorkGrid.appendChild(empty);
        return;
      }

      entries.forEach((entry) => {
        const card = document.createElement('article');
        card.className = 'saved-card';

        const img = document.createElement('img');
        img.className = 'saved-thumb';
        img.src = entry.snapshotDataUrl || '';
        img.alt = `Saved scratchpad for ${entry.promptText}`;

        const body = document.createElement('div');
        body.className = 'saved-card-body';

        const promptEl = document.createElement('div');
        promptEl.className = 'saved-card-prompt';
        promptEl.textContent = entry.promptText;

        const meta = document.createElement('div');
        meta.className = 'saved-card-meta';
        const answerLabel = entry.answerInput ? `Answer: ${entry.answerInput}` : 'No answer typed yet';
        const pill = document.createElement('span');
        pill.className = `status-pill ${entry.status || 'in-progress'}`;
        pill.textContent =
          entry.status === 'correct'
            ? 'Correct'
            : entry.status === 'attempted'
            ? 'Needs Review'
            : 'In Progress';

        const metaText = document.createElement('span');
        metaText.textContent = `${entry.grade}th · ${answerLabel}`;
        meta.appendChild(metaText);
        meta.appendChild(pill);

        const actions = document.createElement('div');
        actions.className = 'saved-card-actions';

        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'primary-btn';
        openBtn.textContent = 'Open';
        openBtn.addEventListener('click', async () => {
          els.savedModal.hidden = true;
          state.gradeFilter = 'all';
          state.filteredQuestions = Questions.all.slice();
          els.gradeBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.grade === 'all'));
          const idx = state.filteredQuestions.findIndex((q) => q.id === entry.questionId);
          await loadQuestion(idx >= 0 ? idx : 0);
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'danger-ghost-btn';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', async () => {
          await Storage.deleteWork(entry.questionId);
          if (currentQuestion() && currentQuestion().id === entry.questionId) {
            pad.loadStrokes([]);
            els.answerInput.value = '';
            els.answerFeedback.textContent = '';
            state.currentStatus = 'in-progress';
            setSaveStatus('Ready to write', false);
          }
          await refreshSavedCount();
          await renderSavedModal();
        });

        actions.appendChild(openBtn);
        actions.appendChild(delBtn);

        body.appendChild(promptEl);
        body.appendChild(meta);
        body.appendChild(actions);

        card.appendChild(img);
        card.appendChild(body);
        els.savedWorkGrid.appendChild(card);
      });
    }

    els.savedWorkBtn.addEventListener('click', async () => {
      await persistCurrentWork();
      await renderSavedModal();
      els.savedModal.hidden = false;
    });

    els.closeModalBtn.addEventListener('click', () => {
      els.savedModal.hidden = true;
    });

    els.savedModal.addEventListener('click', (e) => {
      if (e.target === els.savedModal) {
        els.savedModal.hidden = true;
      }
    });

    // Initial load
    refreshSavedCount();
    loadQuestion(0);
  });
})(window);
