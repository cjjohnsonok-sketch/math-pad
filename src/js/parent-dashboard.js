(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  const AVATARS = ['🚀', '🦉', '🦊', '🌟', '🎨', '⚡', '🦖', '🐬', '🏀', '🎸'];
  const COLORS = [
    { name: 'Royal Blue', hex: '#2563EB' },
    { name: 'Violet', hex: '#7C3AED' },
    { name: 'Emerald', hex: '#059669' },
    { name: 'Amber', hex: '#D97706' },
    { name: 'Rose', hex: '#DB2777' },
    { name: 'Teal', hex: '#0891B2' }
  ];

  const DIFFICULTY_INFO = {
    gentle: 'Warm-Up: smaller numbers, fewer carries/borrows, friendlier denominators.',
    standard: 'Grade Level: full 4th & 5th grade practice expectations.',
    challenge: 'Challenge: larger multi-digit numbers, borrowing across zeros, missing dimensions & nested PEMDAS.'
  };

  class ParentDashboard {
    constructor(options) {
      this.storage = options.storage;
      this.engine = options.engine;
      this.onProfilesChanged = options.onProfilesChanged || function () {};
      this.onSwitchProfile = options.onSwitchProfile || function () {};
      this.onLaunchDailyPractice = options.onLaunchDailyPractice || function () {};
      this.getActiveProfile = options.getActiveProfile || function () { return null; };

      this.isUnlocked = false;
      this.pinBuffer = '';
      this.activeTab = 'profiles';
      this.profiles = [];
      this.customQuestions = [];

      // Editor state
      this.editingProfileId = null;
      this.selectedProfileAvatar = AVATARS[0];
      this.selectedProfileColor = COLORS[0].hex;

      this.curriculumProfileId = null;
      this.curriculumDraft = null;
      this.ixlMatchState = [];

      this.editingCustomId = null;

      this._cacheElements();
      this._bindEvents();
    }

    _cacheElements() {
      this.els = {
        // Profile switcher modal
        switcherModal: document.getElementById('profileSwitcherModal'),
        closeSwitcherBtn: document.getElementById('closeProfileSwitcherBtn'),
        switcherGrid: document.getElementById('profileSwitcherGrid'),
        switcherParentBtn: document.getElementById('switcherOpenParentBtn'),

        // PIN modal
        pinModal: document.getElementById('pinModal'),
        closePinBtn: document.getElementById('closePinModalBtn'),
        pinHint: document.getElementById('pinDefaultHint'),
        pinDots: document.getElementById('pinDots'),
        pinError: document.getElementById('pinError'),
        pinPad: document.getElementById('pinKeypad'),

        // Parent dashboard modal
        dashModal: document.getElementById('parentModal'),
        closeDashBtn: document.getElementById('closeParentModalBtn'),
        lockDashBtn: document.getElementById('lockParentDashBtn'),
        dashTabBtns: Array.from(document.querySelectorAll('[data-parent-tab]')),
        dashPanels: Array.from(document.querySelectorAll('[data-parent-panel]')),

        // Tab 1: Profiles
        profilesList: document.getElementById('parentProfilesList'),
        newProfileBtn: document.getElementById('newProfileBtn'),
        profileForm: document.getElementById('profileEditorForm'),
        profileFormTitle: document.getElementById('profileFormTitle'),
        profileNameInput: document.getElementById('profileNameInput'),
        profileGradeSelect: document.getElementById('profileGradeSelect'),
        profileDiffSelect: document.getElementById('profileDiffSelect'),
        profileCountSelect: document.getElementById('profileCountSelect'),
        profileAvatarGrid: document.getElementById('profileAvatarGrid'),
        profileColorGrid: document.getElementById('profileColorGrid'),
        cancelProfileEditBtn: document.getElementById('cancelProfileEditBtn'),
        profileFormMsg: document.getElementById('profileFormMsg'),

        // Tab 2: Curriculum & Daily Set Builder
        currChildSelect: document.getElementById('curriculumProfileSelect'),
        currDiffGroup: document.getElementById('curriculumDiffGroup'),
        currDiffHint: document.getElementById('curriculumDiffHint'),
        ixlSkillsInput: document.getElementById('ixlSkillsInput'),
        ixlExampleBtns: Array.from(document.querySelectorAll('[data-ixl-example]')),
        matchIxlSkillsBtn: document.getElementById('matchIxlSkillsBtn'),
        clearIxlInputBtn: document.getElementById('clearIxlInputBtn'),
        ixlMatchResults: document.getElementById('ixlMatchResults'),
        activeFocusSkillsBar: document.getElementById('activeFocusSkillsBar'),
        activeFocusSkillsPills: document.getElementById('activeFocusSkillsPills'),
        clearFocusSkillsBtn: document.getElementById('clearFocusSkillsBtn'),
        currCountGroup: document.getElementById('curriculumCountGroup'),
        currCustomModeSelect: document.getElementById('curriculumCustomMode'),
        currPresetG4Btn: document.getElementById('currPresetG4Btn'),
        currPresetG5Btn: document.getElementById('currPresetG5Btn'),
        currPresetAllBtn: document.getElementById('currPresetAllBtn'),
        currTopicsG4: document.getElementById('curriculumTopicsG4'),
        currTopicsG5: document.getElementById('curriculumTopicsG5'),
        currStatusMsg: document.getElementById('curriculumStatusMsg'),
        saveCurriculumBtn: document.getElementById('saveCurriculumBtn'),
        launchDailyBtn: document.getElementById('launchDailyPracticeBtn'),

        // Tab 3: Custom Questions
        customForm: document.getElementById('customQuestionForm'),
        customFormTitle: document.getElementById('customFormTitle'),
        customAssignSelect: document.getElementById('customAssignSelect'),
        customTopicInput: document.getElementById('customTopicInput'),
        customPromptInput: document.getElementById('customPromptInput'),
        customAnswerTypeSelect: document.getElementById('customAnswerTypeSelect'),
        customAnswerInput: document.getElementById('customAnswerInput'),
        customAnswerPreview: document.getElementById('customAnswerPreview'),
        customUnitsInput: document.getElementById('customUnitsInput'),
        customHintInput: document.getElementById('customHintInput'),
        cancelCustomEditBtn: document.getElementById('cancelCustomEditBtn'),
        customList: document.getElementById('customQuestionsList'),
        customListCount: document.getElementById('customListCount'),

        // Tab 4: PIN & Settings
        pinChangeForm: document.getElementById('pinChangeForm'),
        newPinInput: document.getElementById('newPinInput'),
        confirmPinInput: document.getElementById('confirmPinInput'),
        pinChangeMsg: document.getElementById('pinChangeMsg')
      };
    }

    _bindEvents() {
      const e = this.els;

      // Profile switcher modal
      e.closeSwitcherBtn.addEventListener('click', () => { e.switcherModal.hidden = true; });
      e.switcherModal.addEventListener('click', (ev) => {
        if (ev.target === e.switcherModal) e.switcherModal.hidden = true;
      });
      e.switcherParentBtn.addEventListener('click', () => {
        e.switcherModal.hidden = true;
        this.openParentAccess();
      });

      // PIN modal
      e.closePinBtn.addEventListener('click', () => { e.pinModal.hidden = true; });
      e.pinModal.addEventListener('click', (ev) => {
        if (ev.target === e.pinModal) e.pinModal.hidden = true;
      });
      e.pinPad.addEventListener('click', (ev) => {
        const btn = ev.target.closest('button[data-pin-key]');
        if (!btn) return;
        this._handlePinKey(btn.dataset.pinKey);
      });
      document.addEventListener('keydown', (ev) => {
        if (e.pinModal.hidden) return;
        if (/^\d$/.test(ev.key)) {
          ev.preventDefault();
          this._handlePinKey(ev.key);
        } else if (ev.key === 'Backspace') {
          ev.preventDefault();
          this._handlePinKey('back');
        } else if (ev.key === 'Escape') {
          e.pinModal.hidden = true;
        }
      });

      // Dashboard close / lock / tabs
      e.closeDashBtn.addEventListener('click', () => { e.dashModal.hidden = true; });
      e.dashModal.addEventListener('click', (ev) => {
        if (ev.target === e.dashModal) e.dashModal.hidden = true;
      });
      e.lockDashBtn.addEventListener('click', () => {
        this.isUnlocked = false;
        e.dashModal.hidden = true;
      });
      e.dashTabBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.activeTab = btn.dataset.parentTab;
          this._syncDashTabs();
        });
      });

      // Tab 1: Profile editor
      e.newProfileBtn.addEventListener('click', () => this._startProfileEdit(null));
      e.cancelProfileEditBtn.addEventListener('click', () => this._startProfileEdit(null));
      e.profileForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        await this._saveProfileFromForm();
      });

      // Tab 2: Curriculum & Daily Set Builder
      e.currChildSelect.addEventListener('change', () => {
        this.curriculumProfileId = e.currChildSelect.value;
        this._loadCurriculumDraft();
      });
      e.currDiffGroup.addEventListener('click', (ev) => {
        const btn = ev.target.closest('button[data-diff]');
        if (!btn || !this.curriculumDraft) return;
        this.curriculumDraft.difficulty = btn.dataset.diff;
        this._renderCurriculumEditor();
      });
      e.currCountGroup.addEventListener('click', (ev) => {
        const btn = ev.target.closest('button[data-count]');
        if (!btn || !this.curriculumDraft) return;
        this.curriculumDraft.dailyCount = Number(btn.dataset.count);
        this._renderCurriculumEditor();
      });
      e.currCustomModeSelect.addEventListener('change', () => {
        if (!this.curriculumDraft) return;
        const val = e.currCustomModeSelect.value;
        if (val === 'none') {
          this.curriculumDraft.includeCustomQuestions = false;
          this.curriculumDraft.maxCustomPerSession = 0;
        } else {
          this.curriculumDraft.includeCustomQuestions = true;
          this.curriculumDraft.maxCustomPerSession = val === 'all' ? 'all' : Number(val);
        }
      });
      e.currPresetG4Btn.addEventListener('click', () => {
        if (!this.curriculumDraft) return;
        this.curriculumDraft.enabledTopics = this.engine.getTopicsByGrade('4').map((t) => t.id);
        this._renderCurriculumEditor();
      });
      e.currPresetG5Btn.addEventListener('click', () => {
        if (!this.curriculumDraft) return;
        this.curriculumDraft.enabledTopics = this.engine.getTopicsByGrade('5').map((t) => t.id);
        this._renderCurriculumEditor();
      });
      e.currPresetAllBtn.addEventListener('click', () => {
        if (!this.curriculumDraft) return;
        this.curriculumDraft.enabledTopics = this.engine.TOPICS.map((t) => t.id);
        this._renderCurriculumEditor();
      });

      // IXL Recommendation Matcher events
      e.matchIxlSkillsBtn.addEventListener('click', () => this._runIxlMatch());
      e.clearIxlInputBtn.addEventListener('click', () => {
        e.ixlSkillsInput.value = '';
        this.ixlMatchState = [];
        e.ixlMatchResults.innerHTML = '';
        e.ixlMatchResults.hidden = true;
      });
      e.ixlExampleBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          e.ixlSkillsInput.value = btn.dataset.ixlExample;
          this._runIxlMatch();
        });
      });
      e.clearFocusSkillsBtn.addEventListener('click', () => {
        if (!this.curriculumDraft) return;
        this.curriculumDraft.focusSubskills = [];
        this._renderCurriculumEditor();
      });

      e.saveCurriculumBtn.addEventListener('click', async () => {
        await this._saveCurriculum(false);
      });
      e.launchDailyBtn.addEventListener('click', async () => {
        await this._saveCurriculum(true);
      });

      // Tab 3: Custom Question Editor
      const updatePreview = () => this._updateCustomAnswerPreview();
      e.customAnswerTypeSelect.addEventListener('change', updatePreview);
      e.customAnswerInput.addEventListener('input', updatePreview);
      e.cancelCustomEditBtn.addEventListener('click', () => this._resetCustomForm());
      e.customForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        await this._saveCustomQuestion();
      });

      // Tab 4: PIN change
      e.pinChangeForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const p1 = e.newPinInput.value.replace(/\D/g, '');
        const p2 = e.confirmPinInput.value.replace(/\D/g, '');
        e.pinChangeMsg.className = 'inline-msg';
        if (p1.length < 4 || p1.length > 6) {
          e.pinChangeMsg.textContent = 'PIN must be 4 to 6 digits.';
          e.pinChangeMsg.classList.add('is-error');
          return;
        }
        if (p1 !== p2) {
          e.pinChangeMsg.textContent = 'PINs do not match. Please try again.';
          e.pinChangeMsg.classList.add('is-error');
          return;
        }
        this.storage.setParentPin(p1);
        e.newPinInput.value = '';
        e.confirmPinInput.value = '';
        e.pinChangeMsg.textContent = 'Parent PIN updated!';
        e.pinChangeMsg.classList.add('is-ok');
      });
    }

    // ---- Public Openers ----

    async openProfileSwitcher() {
      this.profiles = await this.storage.getAllProfiles();
      const active = this.getActiveProfile();
      this.els.switcherGrid.innerHTML = '';

      this.profiles.forEach((profile) => {
        const isCurrent = active && active.id === profile.id;
        const card = document.createElement('div');
        card.className = 'profile-switch-card' + (isCurrent ? ' is-active' : '');
        card.style.setProperty('--profile-accent', profile.color || '#2563EB');

        const gradeText = profile.grade === 'all' ? '4th & 5th Mix' : `${profile.grade}th Grade`;
        const diffLabel =
          profile.difficulty === 'gentle'
            ? 'Warm-Up'
            : profile.difficulty === 'challenge'
            ? 'Challenge'
            : 'Grade Level';

        card.innerHTML = `
          <div class="profile-card-head">
            <span class="profile-avatar-lg" style="background:${profile.color || '#2563EB'}22; border-color:${profile.color || '#2563EB'}">${profile.avatar || '🚀'}</span>
            <div>
              <div class="profile-card-name">${this._escape(profile.name)}</div>
              <div class="profile-card-meta">${gradeText} · ${diffLabel} · ${profile.dailyCount || 8} Qs</div>
            </div>
          </div>
          <div class="profile-card-actions">
            <button type="button" class="${isCurrent ? 'ghost-btn' : 'primary-btn'} btn-switch-only">
              ${isCurrent ? 'Current Profile' : 'Switch to ' + this._escape(profile.name)}
            </button>
            <button type="button" class="success-btn btn-start-daily">Start Daily Set</button>
          </div>
        `;

        card.querySelector('.btn-switch-only').addEventListener('click', async () => {
          this.els.switcherModal.hidden = true;
          await this.onSwitchProfile(profile);
        });
        card.querySelector('.btn-start-daily').addEventListener('click', async () => {
          this.els.switcherModal.hidden = true;
          await this.onLaunchDailyPractice(profile);
        });

        this.els.switcherGrid.appendChild(card);
      });

      this.els.switcherModal.hidden = false;
    }

    async openParentAccess() {
      if (this.isUnlocked) {
        await this._openDashboard();
        return;
      }
      this.pinBuffer = '';
      const prefs = this.storage.getPrefs();
      this.els.pinHint.textContent = prefs.parentPinCustomized
        ? 'Enter your Parent PIN to open settings.'
        : 'Default PIN is 1234 (you can change it inside PIN & Settings).';
      this.els.pinError.textContent = '';
      this._renderPinDots();
      this.els.pinModal.hidden = false;
    }

    // ---- PIN Handling ----

    _handlePinKey(key) {
      const targetLen = String(this.storage.getPrefs().parentPin || '1234').length;
      if (key === 'clear') {
        this.pinBuffer = '';
        this.els.pinError.textContent = '';
        this._renderPinDots();
        return;
      }
      if (key === 'back') {
        this.pinBuffer = this.pinBuffer.slice(0, -1);
        this.els.pinError.textContent = '';
        this._renderPinDots();
        return;
      }
      if (this.pinBuffer.length >= targetLen) return;
      this.pinBuffer += key;
      this._renderPinDots();

      if (this.pinBuffer.length === targetLen) {
        if (this.storage.verifyParentPin(this.pinBuffer)) {
          this.isUnlocked = true;
          this.els.pinModal.hidden = true;
          this._openDashboard();
        } else {
          this.els.pinError.textContent = 'Incorrect PIN — try again.';
          setTimeout(() => {
            this.pinBuffer = '';
            this._renderPinDots();
          }, 420);
        }
      }
    }

    _renderPinDots() {
      const targetLen = String(this.storage.getPrefs().parentPin || '1234').length;
      this.els.pinDots.innerHTML = '';
      for (let i = 0; i < targetLen; i++) {
        const dot = document.createElement('span');
        dot.className = 'pin-dot' + (i < this.pinBuffer.length ? ' is-filled' : '');
        this.els.pinDots.appendChild(dot);
      }
    }

    // ---- Parent Dashboard Lifecycle ----

    async _openDashboard() {
      this.profiles = await this.storage.getAllProfiles();
      this.customQuestions = await this.storage.getAllCustomQuestions();
      const active = this.getActiveProfile();
      if (!this.curriculumProfileId || !this.profiles.some((p) => p.id === this.curriculumProfileId)) {
        this.curriculumProfileId = active ? active.id : (this.profiles[0] && this.profiles[0].id);
      }

      this._renderProfilesTab();
      this._renderCurriculumChildSelect();
      this._loadCurriculumDraft();
      this._renderCustomAssignOptions();
      this._renderCustomQuestionsList();
      this._updateCustomAnswerPreview();
      this._syncDashTabs();

      this.els.dashModal.hidden = false;
    }

    _syncDashTabs() {
      this.els.dashTabBtns.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.parentTab === this.activeTab);
      });
      this.els.dashPanels.forEach((panel) => {
        panel.hidden = panel.dataset.parentPanel !== this.activeTab;
      });
    }

    // ---- Tab 1: Profiles ----

    _renderProfilesTab() {
      const active = this.getActiveProfile();
      this.els.profilesList.innerHTML = '';

      this.profiles.forEach((profile) => {
        const isCurrent = active && active.id === profile.id;
        const row = document.createElement('div');
        row.className = 'parent-list-row' + (isCurrent ? ' is-highlight' : '');

        const gradeText = profile.grade === 'all' ? '4th & 5th Mix' : `${profile.grade}th Grade`;
        const topicCount = Array.isArray(profile.enabledTopics) ? profile.enabledTopics.length : 0;

        row.innerHTML = `
          <div class="parent-row-left">
            <span class="profile-avatar-sm" style="background:${profile.color || '#2563EB'}22; border-color:${profile.color || '#2563EB'}">${profile.avatar || '🚀'}</span>
            <div>
              <div class="parent-row-title">${this._escape(profile.name)} ${isCurrent ? '<span class="mini-badge">Active</span>' : ''}</div>
              <div class="parent-row-sub">${gradeText} · ${profile.difficulty || 'standard'} · ${topicCount} skills · ${profile.dailyCount || 8} Qs/session</div>
            </div>
          </div>
          <div class="parent-row-actions">
            <button type="button" class="ghost-btn btn-edit">Edit</button>
            <button type="button" class="ghost-btn btn-curr">Curriculum</button>
            ${this.profiles.length > 1 ? '<button type="button" class="danger-ghost-btn btn-del">Delete</button>' : ''}
          </div>
        `;

        row.querySelector('.btn-edit').addEventListener('click', () => this._startProfileEdit(profile));
        row.querySelector('.btn-curr').addEventListener('click', () => {
          this.curriculumProfileId = profile.id;
          this.els.currChildSelect.value = profile.id;
          this._loadCurriculumDraft();
          this.activeTab = 'curriculum';
          this._syncDashTabs();
        });

        const delBtn = row.querySelector('.btn-del');
        if (delBtn) {
          delBtn.addEventListener('click', async () => {
            await this.storage.deleteProfile(profile.id);
            this.profiles = await this.storage.getAllProfiles();
            if (this.editingProfileId === profile.id) this._startProfileEdit(null);
            await this.onProfilesChanged(this.profiles);
            this._renderProfilesTab();
            this._renderCurriculumChildSelect();
            this._renderCustomAssignOptions();
          });
        }

        this.els.profilesList.appendChild(row);
      });

      this._renderAvatarColorPickers();
    }

    _renderAvatarColorPickers() {
      const e = this.els;
      e.profileAvatarGrid.innerHTML = '';
      AVATARS.forEach((emoji) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'avatar-pick-btn' + (emoji === this.selectedProfileAvatar ? ' is-active' : '');
        btn.textContent = emoji;
        btn.addEventListener('click', () => {
          this.selectedProfileAvatar = emoji;
          this._renderAvatarColorPickers();
        });
        e.profileAvatarGrid.appendChild(btn);
      });

      e.profileColorGrid.innerHTML = '';
      COLORS.forEach((c) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'swatch' + (c.hex.toLowerCase() === this.selectedProfileColor.toLowerCase() ? ' is-active' : '');
        btn.style.setProperty('--swatch', c.hex);
        btn.title = c.name;
        btn.setAttribute('aria-label', c.name);
        btn.addEventListener('click', () => {
          this.selectedProfileColor = c.hex;
          this._renderAvatarColorPickers();
        });
        e.profileColorGrid.appendChild(btn);
      });
    }

    _startProfileEdit(profile) {
      const e = this.els;
      e.profileFormMsg.textContent = '';
      if (!profile) {
        this.editingProfileId = null;
        e.profileFormTitle.textContent = 'Add New Child Profile';
        e.profileNameInput.value = '';
        e.profileGradeSelect.value = '4';
        e.profileDiffSelect.value = 'standard';
        e.profileCountSelect.value = '8';
        this.selectedProfileAvatar = AVATARS[0];
        this.selectedProfileColor = COLORS[0].hex;
        e.cancelProfileEditBtn.hidden = true;
      } else {
        this.editingProfileId = profile.id;
        e.profileFormTitle.textContent = `Edit Profile: ${profile.name}`;
        e.profileNameInput.value = profile.name || '';
        e.profileGradeSelect.value = profile.grade || '4';
        e.profileDiffSelect.value = profile.difficulty || 'standard';
        e.profileCountSelect.value = String(profile.dailyCount || 8);
        this.selectedProfileAvatar = profile.avatar || AVATARS[0];
        this.selectedProfileColor = profile.color || COLORS[0].hex;
        e.cancelProfileEditBtn.hidden = false;
      }
      this._renderAvatarColorPickers();
    }

    async _saveProfileFromForm() {
      const e = this.els;
      const name = e.profileNameInput.value.trim();
      e.profileFormMsg.className = 'inline-msg';
      if (!name) {
        e.profileFormMsg.textContent = 'Please enter a name for this child.';
        e.profileFormMsg.classList.add('is-error');
        return;
      }

      const grade = e.profileGradeSelect.value;
      const existing = this.editingProfileId
        ? this.profiles.find((p) => p.id === this.editingProfileId)
        : null;

      let enabledTopics = existing && Array.isArray(existing.enabledTopics) && existing.enabledTopics.length
        ? existing.enabledTopics.slice()
        : this.engine.getTopicsByGrade(grade).map((t) => t.id);

      // If grade changed on an existing profile and they had default grade topics, update to new grade's topics
      if (existing && existing.grade !== grade) {
        enabledTopics = this.engine.getTopicsByGrade(grade).map((t) => t.id);
      }

      await this.storage.saveProfile({
        id: existing ? existing.id : undefined,
        createdAt: existing ? existing.createdAt : Date.now(),
        name,
        grade,
        avatar: this.selectedProfileAvatar,
        color: this.selectedProfileColor,
        difficulty: e.profileDiffSelect.value,
        dailyCount: Number(e.profileCountSelect.value) || 8,
        enabledTopics,
        includeCustomQuestions: existing ? existing.includeCustomQuestions !== false : true,
        maxCustomPerSession: existing && existing.maxCustomPerSession !== undefined ? existing.maxCustomPerSession : 2
      });

      this.profiles = await this.storage.getAllProfiles();
      await this.onProfilesChanged(this.profiles);
      this._startProfileEdit(null);
      this._renderProfilesTab();
      this._renderCurriculumChildSelect();
      this._renderCustomAssignOptions();

      e.profileFormMsg.textContent = existing ? `Updated ${name}!` : `Added ${name}!`;
      e.profileFormMsg.classList.add('is-ok');
    }

    // ---- Tab 2: Curriculum & Daily Set Builder ----

    _renderCurriculumChildSelect() {
      const sel = this.els.currChildSelect;
      sel.innerHTML = '';
      this.profiles.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${p.avatar || '🚀'} ${p.name} (${p.grade === 'all' ? '4th & 5th' : p.grade + 'th Grade'})`;
        sel.appendChild(opt);
      });
      if (this.curriculumProfileId && this.profiles.some((p) => p.id === this.curriculumProfileId)) {
        sel.value = this.curriculumProfileId;
      } else if (this.profiles[0]) {
        this.curriculumProfileId = this.profiles[0].id;
        sel.value = this.curriculumProfileId;
      }
    }

    _loadCurriculumDraft() {
      const profile = this.profiles.find((p) => p.id === this.curriculumProfileId) || this.profiles[0];
      if (!profile) return;
      this.curriculumDraft = {
        id: profile.id,
        difficulty: profile.difficulty || 'standard',
        dailyCount: profile.dailyCount || 8,
        enabledTopics: Array.isArray(profile.enabledTopics) && profile.enabledTopics.length
          ? profile.enabledTopics.slice()
          : this.engine.getTopicsByGrade(profile.grade).map((t) => t.id),
        focusSubskills: Array.isArray(profile.focusSubskills) ? profile.focusSubskills.slice() : [],
        includeCustomQuestions: profile.includeCustomQuestions !== false,
        maxCustomPerSession: profile.maxCustomPerSession !== undefined ? profile.maxCustomPerSession : 2
      };
      this.els.currStatusMsg.textContent = '';
      this._renderCurriculumEditor();
    }

    _renderCurriculumEditor() {
      const d = this.curriculumDraft;
      if (!d) return;
      const e = this.els;

      Array.from(e.currDiffGroup.querySelectorAll('button[data-diff]')).forEach((b) => {
        b.classList.toggle('is-active', b.dataset.diff === d.difficulty);
      });
      e.currDiffHint.textContent = DIFFICULTY_INFO[d.difficulty] || DIFFICULTY_INFO.standard;

      Array.from(e.currCountGroup.querySelectorAll('button[data-count]')).forEach((b) => {
        b.classList.toggle('is-active', Number(b.dataset.count) === Number(d.dailyCount));
      });

      if (!d.includeCustomQuestions || d.maxCustomPerSession === 0) {
        e.currCustomModeSelect.value = 'none';
      } else if (d.maxCustomPerSession === 'all') {
        e.currCustomModeSelect.value = 'all';
      } else {
        e.currCustomModeSelect.value = String(d.maxCustomPerSession || 2);
      }

      const selectedSet = new Set(d.enabledTopics);

      const renderGroup = (container, grade) => {
        container.innerHTML = '';
        this.engine.getTopicsByGrade(grade).forEach((topic) => {
          const on = selectedSet.has(topic.id);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'skill-toggle-card' + (on ? ' is-on' : '');
          btn.innerHTML = `
            <div class="skill-toggle-text">
              <div class="skill-toggle-name">${this._escape(topic.name)}</div>
              <div class="skill-toggle-desc">${this._escape(topic.description)}</div>
            </div>
            <span class="toggle-pill" aria-hidden="true">${on ? 'ON' : 'OFF'}</span>
          `;
          btn.addEventListener('click', () => {
            if (selectedSet.has(topic.id)) {
              selectedSet.delete(topic.id);
            } else {
              selectedSet.add(topic.id);
            }
            this.curriculumDraft.enabledTopics = Array.from(selectedSet);
            this._renderCurriculumEditor();
          });
          container.appendChild(btn);
        });
      };

      renderGroup(e.currTopicsG4, '4');
      renderGroup(e.currTopicsG5, '5');
      this._renderFocusSkillsBar();

      const count = d.enabledTopics.length;
      e.saveCurriculumBtn.disabled = count === 0;
      e.launchDailyBtn.disabled = count === 0;
      if (count === 0) {
        e.currStatusMsg.textContent = 'Enable at least 1 math skill above.';
        e.currStatusMsg.className = 'inline-msg is-error';
      } else if (e.currStatusMsg.classList.contains('is-error')) {
        e.currStatusMsg.textContent = '';
      }
    }

    async _saveCurriculum(launchNow) {
      const d = this.curriculumDraft;
      if (!d || !d.enabledTopics.length) return;
      const existing = this.profiles.find((p) => p.id === d.id);
      if (!existing) return;

      const updated = await this.storage.saveProfile(
        Object.assign({}, existing, {
          difficulty: d.difficulty,
          dailyCount: d.dailyCount,
          enabledTopics: d.enabledTopics.slice(),
          focusSubskills: Array.isArray(d.focusSubskills) ? d.focusSubskills.slice() : [],
          includeCustomQuestions: d.includeCustomQuestions,
          maxCustomPerSession: d.maxCustomPerSession
        })
      );

      this.profiles = await this.storage.getAllProfiles();
      await this.onProfilesChanged(this.profiles);
      this._renderProfilesTab();

      if (launchNow) {
        this.els.dashModal.hidden = true;
        await this.onLaunchDailyPractice(updated, launchNow === 'ixl-only' ? { includeCustomQuestions: false } : undefined);
      } else {
        const focusNote = updated.focusSubskills && updated.focusSubskills.length
          ? ` + ${updated.focusSubskills.length} IXL focus ${updated.focusSubskills.length === 1 ? 'skill' : 'skills'}`
          : '';
        this.els.currStatusMsg.textContent = `Saved ${updated.name}'s curriculum (${d.enabledTopics.length} skills${focusNote}, ${d.dailyCount} Qs/day).`;
        this.els.currStatusMsg.className = 'inline-msg is-ok';
      }
    }

    // ---- IXL Skill Recommendation Matcher ----

    _renderFocusSkillsBar() {
      const d = this.curriculumDraft;
      const e = this.els;
      const list = (d && Array.isArray(d.focusSubskills) ? d.focusSubskills : [])
        .map((id) => this.engine.getSubskill(id))
        .filter(Boolean);

      if (!list.length) {
        e.activeFocusSkillsBar.hidden = true;
        e.activeFocusSkillsPills.innerHTML = '';
        return;
      }

      e.activeFocusSkillsBar.hidden = false;
      e.activeFocusSkillsPills.innerHTML = '';
      list.forEach((sub) => {
        const pill = document.createElement('span');
        pill.className = 'focus-pill';
        pill.innerHTML = `<span>${sub.grade}th · ${this._escape(sub.name)}</span>`;
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'focus-pill-remove';
        rm.title = 'Remove focus skill';
        rm.setAttribute('aria-label', `Remove ${sub.name}`);
        rm.textContent = '×';
        rm.addEventListener('click', () => {
          this.curriculumDraft.focusSubskills = this.curriculumDraft.focusSubskills.filter((x) => x !== sub.id);
          this._renderFocusSkillsBar();
        });
        pill.appendChild(rm);
        e.activeFocusSkillsPills.appendChild(pill);
      });
    }

    _runIxlMatch() {
      const raw = this.els.ixlSkillsInput.value.trim();
      const box = this.els.ixlMatchResults;
      if (!raw) {
        this.ixlMatchState = [];
        box.innerHTML = '<div class="inline-msg is-error">Paste at least one IXL skill name above first.</div>';
        box.hidden = false;
        return;
      }

      const profile = this.profiles.find((p) => p.id === this.curriculumProfileId);
      const prefGrade = profile && profile.grade !== 'all' ? profile.grade : null;
      const results = MathPad.IXLMatcher.matchSkillsFromText(raw, prefGrade);
      this.ixlMatchState = results;
      this._renderIxlMatchResults();
    }

    _renderIxlMatchResults() {
      const box = this.els.ixlMatchResults;
      const diff = (this.curriculumDraft && this.curriculumDraft.difficulty) || 'standard';
      box.innerHTML = '';
      box.hidden = false;

      if (!this.ixlMatchState.length) {
        box.innerHTML = '<div class="inline-msg is-error">No skill lines found.</div>';
        return;
      }

      this.ixlMatchState.forEach((row, rowIdx) => {
        const card = document.createElement('div');
        card.className = 'ixl-match-row';

        const best = row.matches[0] || null;
        const confClass = best ? `is-${best.confidence}` : 'is-none';
        const confText = best
          ? best.confidence === 'exact'
            ? 'Exact Match'
            : best.confidence === 'strong'
            ? 'Strong Match'
            : 'Related Match'
          : 'No Built-In Match';

        const header = document.createElement('div');
        header.className = 'ixl-match-header';
        header.innerHTML = `
          <span class="ixl-input-quote">“${this._escape(row.cleanedLine)}”</span>
          <span class="ixl-confidence ${confClass}">${confText}</span>
        `;
        card.appendChild(header);

        if (row.matches.length) {
          const controls = document.createElement('div');
          controls.className = 'ixl-match-controls';

          const select = document.createElement('select');
          select.className = 'text-input';
          row.matches.forEach((m) => {
            const opt = document.createElement('option');
            opt.value = m.subskill.id;
            opt.textContent = `${m.subskill.grade}th Grade · ${m.subskill.name}`;
            select.appendChild(opt);
          });
          // Also allow choosing any other sub-skill or skipping
          const skipOpt = document.createElement('option');
          skipOpt.value = '';
          skipOpt.textContent = '— Skip this skill —';
          select.appendChild(skipOpt);
          select.value = row.selectedSubskillId || '';

          const refreshBtn = document.createElement('button');
          refreshBtn.type = 'button';
          refreshBtn.className = 'ghost-btn btn-compact';
          refreshBtn.textContent = '↻ New Sample';

          controls.appendChild(select);
          controls.appendChild(refreshBtn);
          card.appendChild(controls);

          const sampleBox = document.createElement('div');
          sampleBox.className = 'ixl-sample-box';

          const renderSample = () => {
            const sid = row.selectedSubskillId;
            if (!sid) {
              sampleBox.innerHTML = '<span class="ixl-sample-text">Skipped — will not be added to this practice set.</span>';
              return;
            }
            const sample = this.engine.generateSubskillQuestion(sid, `preview_${rowIdx}_${Date.now()}`, { difficulty: diff });
            sampleBox.innerHTML = `
              <span class="ixl-sample-text"><strong>Sample question:</strong> ${this._escape(sample.promptText)} &nbsp;→&nbsp; <strong>Ans:</strong> ${this._escape(sample.displayAnswer)}</span>
            `;
          };

          select.addEventListener('change', () => {
            row.selectedSubskillId = select.value || null;
            renderSample();
            this._syncIxlFooterButtons();
          });
          refreshBtn.addEventListener('click', () => renderSample());

          renderSample();
          card.appendChild(sampleBox);
        } else {
          const fallback = document.createElement('div');
          fallback.className = 'ixl-sample-box';
          fallback.innerHTML = `
            <span class="ixl-sample-text">This skill doesn't have a procedural generator yet — you can add a custom problem for it!</span>
          `;
          const customBtn = document.createElement('button');
          customBtn.type = 'button';
          customBtn.className = 'ghost-btn btn-compact';
          customBtn.textContent = 'Add as Custom Problem →';
          customBtn.addEventListener('click', () => {
            this._resetCustomForm();
            this.els.customTopicInput.value = row.cleanedLine.slice(0, 48);
            const curProf = this.profiles.find((p) => p.id === this.curriculumProfileId);
            if (curProf) {
              this.els.customAssignSelect.value = `profile:${curProf.id}`;
            }
            this.activeTab = 'custom';
            this._syncDashTabs();
            this.els.customPromptInput.focus();
          });
          fallback.appendChild(customBtn);
          card.appendChild(fallback);
        }

        box.appendChild(card);
      });

      const footer = document.createElement('div');
      footer.className = 'ixl-results-footer';
      footer.innerHTML = `
        <span id="ixlMatchedCountNote" class="setup-note"></span>
        <div class="form-actions">
          <button type="button" id="applyIxlToCurriculumBtn" class="ghost-btn btn-compact">Apply to Child's Curriculum</button>
          <button type="button" id="launchIxlFocusBtn" class="success-btn btn-compact">Launch Focused IXL Practice</button>
        </div>
      `;
      box.appendChild(footer);

      footer.querySelector('#applyIxlToCurriculumBtn').addEventListener('click', () => this._applyIxlMatches(false));
      footer.querySelector('#launchIxlFocusBtn').addEventListener('click', () => this._applyIxlMatches(true));
      this._syncIxlFooterButtons();
    }

    _getSelectedIxlSubskills() {
      const ids = [];
      this.ixlMatchState.forEach((row) => {
        if (row.selectedSubskillId && !ids.includes(row.selectedSubskillId)) {
          ids.push(row.selectedSubskillId);
        }
      });
      return ids;
    }

    _syncIxlFooterButtons() {
      const ids = this._getSelectedIxlSubskills();
      const note = document.getElementById('ixlMatchedCountNote');
      const applyBtn = document.getElementById('applyIxlToCurriculumBtn');
      const launchBtn = document.getElementById('launchIxlFocusBtn');
      if (note) {
        note.textContent = ids.length
          ? `${ids.length} matched IXL ${ids.length === 1 ? 'skill' : 'skills'} ready`
          : 'No skills selected';
      }
      if (applyBtn) applyBtn.disabled = ids.length === 0;
      if (launchBtn) launchBtn.disabled = ids.length === 0;
    }

    async _applyIxlMatches(launchNow) {
      const ids = this._getSelectedIxlSubskills();
      if (!ids.length || !this.curriculumDraft) return;

      // Enable the corresponding parent topic(s) and set focusSubskills to the exact matched IXL skills
      const topicSet = new Set(this.curriculumDraft.enabledTopics);
      ids.forEach((sid) => {
        const sub = this.engine.getSubskill(sid);
        if (sub && sub.topicId) topicSet.add(sub.topicId);
      });

      this.curriculumDraft.enabledTopics = Array.from(topicSet);
      this.curriculumDraft.focusSubskills = ids.slice();
      this._renderCurriculumEditor();
      await this._saveCurriculum(launchNow ? 'ixl-only' : false);
    }

    // ---- Tab 3: Custom Question Editor ----

    _renderCustomAssignOptions() {
      const sel = this.els.customAssignSelect;
      const prev = sel.value;
      sel.innerHTML = `
        <option value="all">All Kids (4th &amp; 5th)</option>
        <option value="grade:4">All 4th Graders</option>
        <option value="grade:5">All 5th Graders</option>
      `;
      this.profiles.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = `profile:${p.id}`;
        opt.textContent = `Only ${p.avatar || '🚀'} ${p.name}`;
        sel.appendChild(opt);
      });
      if (prev && Array.from(sel.options).some((o) => o.value === prev)) {
        sel.value = prev;
      }
    }

    _updateCustomAnswerPreview() {
      const type = this.els.customAnswerTypeSelect.value;
      const raw = this.els.customAnswerInput.value;
      const el = this.els.customAnswerPreview;
      if (!raw.trim()) {
        el.textContent = 'Live check: type an expected answer to verify how MathPad grades it.';
        el.className = 'answer-parse-preview';
        return;
      }
      const parsed = this.engine.parseCustomAnswer(type, raw);
      if (parsed.valid) {
        el.textContent = `✓ ${parsed.summary}`;
        el.className = 'answer-parse-preview is-ok';
      } else {
        el.textContent = `✗ ${parsed.error}`;
        el.className = 'answer-parse-preview is-error';
      }
    }

    _resetCustomForm() {
      const e = this.els;
      this.editingCustomId = null;
      e.customFormTitle.textContent = 'Add Custom Math / Word Problem';
      e.customAssignSelect.value = 'all';
      e.customTopicInput.value = 'Custom Word Problem';
      e.customPromptInput.value = '';
      e.customAnswerTypeSelect.value = 'integer';
      e.customAnswerInput.value = '';
      e.customUnitsInput.value = '';
      e.customHintInput.value = '';
      e.cancelCustomEditBtn.hidden = true;
      this._updateCustomAnswerPreview();
    }

    _loadCustomForEdit(item) {
      const e = this.els;
      this.editingCustomId = item.id;
      e.customFormTitle.textContent = 'Edit Custom Problem';
      if (item.profileId && item.profileId !== 'all') {
        e.customAssignSelect.value = `profile:${item.profileId}`;
      } else if (item.grade === '4' || item.grade === '5') {
        e.customAssignSelect.value = `grade:${item.grade}`;
      } else {
        e.customAssignSelect.value = 'all';
      }
      e.customTopicInput.value = item.topic || 'Custom Problem';
      e.customPromptInput.value = item.promptText || '';
      e.customAnswerTypeSelect.value = item.answerType || 'integer';
      e.customAnswerInput.value = item.expectedAnswerRaw || item.displayAnswer || '';
      e.customUnitsInput.value = Array.isArray(item.units) ? item.units.join(', ') : '';
      e.customHintInput.value = item.hint || '';
      e.cancelCustomEditBtn.hidden = false;
      this._updateCustomAnswerPreview();
      e.customPromptInput.focus();
    }

    async _saveCustomQuestion() {
      const e = this.els;
      const promptText = e.customPromptInput.value.trim();
      const answerType = e.customAnswerTypeSelect.value;
      const expectedAnswerRaw = e.customAnswerInput.value.trim();

      if (!promptText) {
        e.customAnswerPreview.textContent = '✗ Please type the math problem prompt first.';
        e.customAnswerPreview.className = 'answer-parse-preview is-error';
        return;
      }

      const parsed = this.engine.parseCustomAnswer(answerType, expectedAnswerRaw);
      if (!parsed.valid) {
        e.customAnswerPreview.textContent = `✗ ${parsed.error}`;
        e.customAnswerPreview.className = 'answer-parse-preview is-error';
        return;
      }

      const assignVal = e.customAssignSelect.value;
      let grade = 'all';
      let profileId = 'all';
      if (assignVal.startsWith('grade:')) {
        grade = assignVal.slice(6);
      } else if (assignVal.startsWith('profile:')) {
        profileId = assignVal.slice(8);
        const target = this.profiles.find((p) => p.id === profileId);
        grade = target ? target.grade : 'all';
      }

      const units = e.customUnitsInput.value
        .split(',')
        .map((u) => u.trim())
        .filter(Boolean);

      const existing = this.editingCustomId
        ? this.customQuestions.find((q) => q.id === this.editingCustomId)
        : null;

      await this.storage.saveCustomQuestion({
        id: existing ? existing.id : undefined,
        createdAt: existing ? existing.createdAt : Date.now(),
        enabled: existing ? existing.enabled !== false : true,
        grade,
        profileId,
        topic: e.customTopicInput.value.trim() || 'Custom Problem',
        promptText,
        answerType,
        expectedAnswerRaw,
        answer: parsed.answer,
        displayAnswer: parsed.displayAnswer,
        units,
        hint: e.customHintInput.value.trim()
      });

      this.customQuestions = await this.storage.getAllCustomQuestions();
      this._resetCustomForm();
      this._renderCustomQuestionsList();
      e.customAnswerPreview.textContent = '✓ Custom question saved! It will be included in matching practice sets.';
      e.customAnswerPreview.className = 'answer-parse-preview is-ok';
    }

    _renderCustomQuestionsList() {
      const list = this.els.customList;
      this.els.customListCount.textContent = String(this.customQuestions.length);
      list.innerHTML = '';

      if (!this.customQuestions.length) {
        list.innerHTML = '<div class="saved-empty">No custom questions yet. Add homework problems or personalized word problems above!</div>';
        return;
      }

      this.customQuestions.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'parent-list-row' + (item.enabled === false ? ' is-muted' : '');

        let targetLabel = 'All Kids';
        if (item.profileId && item.profileId !== 'all') {
          const found = this.profiles.find((p) => p.id === item.profileId);
          targetLabel = found ? `${found.avatar || ''} ${found.name}` : 'Specific Child';
        } else if (item.grade === '4' || item.grade === '5') {
          targetLabel = `${item.grade}th Grade`;
        }

        card.innerHTML = `
          <div class="parent-row-left">
            <div>
              <div class="parent-row-title">${this._escape(item.promptText)}</div>
              <div class="parent-row-sub">
                <span class="mini-badge">${this._escape(targetLabel)}</span>
                <span>${this._escape(item.topic || 'Custom')}</span> ·
                <strong>Ans: ${this._escape(item.displayAnswer || item.expectedAnswerRaw)}</strong>
                ${item.hint ? ' · Hint included' : ''}
              </div>
            </div>
          </div>
          <div class="parent-row-actions">
            <button type="button" class="ghost-btn btn-toggle">${item.enabled === false ? 'Enable' : 'Pause'}</button>
            <button type="button" class="ghost-btn btn-edit">Edit</button>
            <button type="button" class="danger-ghost-btn btn-del">Delete</button>
          </div>
        `;

        card.querySelector('.btn-toggle').addEventListener('click', async () => {
          await this.storage.saveCustomQuestion(Object.assign({}, item, { enabled: item.enabled === false }));
          this.customQuestions = await this.storage.getAllCustomQuestions();
          this._renderCustomQuestionsList();
        });

        card.querySelector('.btn-edit').addEventListener('click', () => this._loadCustomForEdit(item));

        card.querySelector('.btn-del').addEventListener('click', async () => {
          await this.storage.deleteCustomQuestion(item.id);
          this.customQuestions = await this.storage.getAllCustomQuestions();
          if (this.editingCustomId === item.id) this._resetCustomForm();
          this._renderCustomQuestionsList();
        });

        list.appendChild(card);
      });
    }

    _escape(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  }

  MathPad.ParentDashboard = ParentDashboard;
})(window);
