(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  class SessionManager {
    constructor(storage, engine, validator) {
      this.storage = storage;
      this.engine = engine;
      this.validator = validator;
      this.session = null;
      this.activeProfile = null;
    }

    async initOrResumeForProfile(profile) {
      this.activeProfile = profile || null;
      const profileId = profile ? profile.id : null;
      const prefs = this.storage.getPrefs();

      if (profileId) {
        const mappedId = prefs.activeSessionByProfile && prefs.activeSessionByProfile[profileId];
        if (mappedId) {
          const existing = await this.storage.getSession(mappedId);
          if (existing && Array.isArray(existing.questions) && existing.questions.length) {
            this.session = existing;
            return this.session;
          }
        }

        const profileSessions = await this.storage.getAllSessions(profileId);
        const recentActive = profileSessions.find(
          (s) => s.status === 'active' && Array.isArray(s.questions) && s.questions.length
        );
        if (recentActive) {
          this.session = recentActive;
          this.storage.savePrefs({
            activeSessionId: recentActive.id,
            activeSessionByProfile: { [profileId]: recentActive.id }
          });
          return this.session;
        }

        return await this.startDailyPractice(profile);
      }

      // Fallback when no profile specified
      const all = await this.storage.getAllSessions();
      const recentActive = all.find((s) => s.status === 'active' && Array.isArray(s.questions) && s.questions.length);
      if (recentActive) {
        this.session = recentActive;
        return this.session;
      }

      return await this.startNewSession({
        grade: prefs.lastGrade || '4',
        count: prefs.lastCount || 8,
        topicIds: Array.isArray(prefs.lastTopics) && prefs.lastTopics.length ? prefs.lastTopics : null
      });
    }

    async startDailyPractice(profile, overrides) {
      const p = profile || this.activeProfile;
      const ov = overrides || {};
      const grade = ov.grade || (p ? p.grade : '4');
      const count = ov.count || (p ? p.dailyCount : 8) || 8;
      const difficulty = ov.difficulty || (p ? p.difficulty : 'standard') || 'standard';
      const topicIds =
        Array.isArray(ov.topicIds) && ov.topicIds.length
          ? ov.topicIds
          : p && Array.isArray(p.enabledTopics) && p.enabledTopics.length
          ? p.enabledTopics
          : this.engine.getTopicsByGrade(grade).map((t) => t.id);

      const subskillIds =
        Array.isArray(ov.subskillIds)
          ? ov.subskillIds
          : p && Array.isArray(p.focusSubskills) && p.focusSubskills.length
          ? p.focusSubskills
          : [];

      const includeCustom =
        typeof ov.includeCustomQuestions === 'boolean'
          ? ov.includeCustomQuestions
          : p
          ? p.includeCustomQuestions !== false
          : true;

      let customQuestions = [];
      let maxCustomPerSession = 0;
      if (includeCustom) {
        customQuestions = await this.storage.getCustomQuestionsForProfile(p);
        maxCustomPerSession =
          ov.maxCustomPerSession !== undefined
            ? ov.maxCustomPerSession
            : p && p.maxCustomPerSession !== undefined
            ? p.maxCustomPerSession
            : 2;
      }

      return await this.startNewSession({
        profile: p,
        grade,
        count,
        difficulty,
        topicIds,
        subskillIds,
        customQuestions,
        maxCustomPerSession
      });
    }

    async startNewSession(config) {
      const profile = config.profile || this.activeProfile || null;
      const grade = String(config.grade || (profile ? profile.grade : '4'));
      const count = Math.max(1, Math.min(30, Number(config.count) || 8));
      const difficulty = config.difficulty || (profile ? profile.difficulty : 'standard') || 'standard';
      const sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      const topicIds =
        Array.isArray(config.topicIds) && config.topicIds.length
          ? config.topicIds.slice()
          : this.engine.getTopicsByGrade(grade).map((t) => t.id);

      let customQuestions = Array.isArray(config.customQuestions) ? config.customQuestions : [];
      let maxCustomPerSession = config.maxCustomPerSession !== undefined ? config.maxCustomPerSession : 0;

      // If caller asked to include custom questions without passing array explicitly
      if (config.includeCustomQuestions && !customQuestions.length) {
        customQuestions = await this.storage.getCustomQuestionsForProfile(profile);
        if (!maxCustomPerSession) maxCustomPerSession = 2;
      }

      const subskillIds = Array.isArray(config.subskillIds) ? config.subskillIds.slice() : [];

      const generated = this.engine.generateSessionQuestions({
        grade,
        count,
        difficulty,
        topicIds,
        subskillIds,
        customQuestions,
        maxCustomPerSession,
        sessionId
      });

      const items = generated.map((q, idx) => ({
        question: q,
        index: idx,
        status: 'unanswered', // 'unanswered' | 'in-progress' | 'attempted' | 'correct'
        answerInput: '',
        attempts: 0,
        usedHint: false,
        answeredAt: null,
        hasInk: false
      }));

      const gradeLabel = grade === 'all' ? '4th & 5th Mix' : `${grade}th Grade`;
      const namePrefix = profile ? `${profile.name} · ` : '';
      const focusLabel = subskillIds.length ? 'IXL Focus' : gradeLabel;

      const session = {
        id: sessionId,
        profileId: profile ? profile.id : null,
        profileName: profile ? profile.name : null,
        profileAvatar: profile ? profile.avatar : null,
        profileColor: profile ? profile.color : null,
        title: `${namePrefix}${focusLabel} Practice (${items.length} Questions)`,
        grade,
        difficulty,
        topicIds,
        subskillIds,
        questionCount: items.length,
        currentIndex: 0,
        status: 'active',
        startedAt: Date.now(),
        completedAt: null,
        elapsedMs: 0,
        questions: items,
        score: {
          correct: 0,
          attempted: 0,
          answered: 0,
          total: items.length
        }
      };

      this.session = session;
      const prefUpdate = {
        lastGrade: grade,
        lastCount: count,
        lastTopics: topicIds,
        activeSessionId: sessionId
      };
      if (profile && profile.id) {
        prefUpdate.activeSessionByProfile = { [profile.id]: sessionId };
      }
      this.storage.savePrefs(prefUpdate);

      await this.storage.saveSession(session);
      return session;
    }

    async loadSessionById(sessionId, jumpToQuestionId) {
      const loaded = await this.storage.getSession(sessionId);
      if (!loaded) return null;
      this.session = loaded;
      if (jumpToQuestionId) {
        const idx = loaded.questions.findIndex((item) => item.question.id === jumpToQuestionId);
        if (idx >= 0) {
          loaded.currentIndex = idx;
        }
      }
      const prefUpdate = { activeSessionId: loaded.id };
      if (loaded.profileId) {
        prefUpdate.activeSessionByProfile = { [loaded.profileId]: loaded.id };
      }
      this.storage.savePrefs(prefUpdate);
      await this.storage.saveSession(loaded);
      return loaded;
    }

    getCurrentItem() {
      if (!this.session || !this.session.questions.length) return null;
      const idx = Math.max(0, Math.min(this.session.currentIndex || 0, this.session.questions.length - 1));
      this.session.currentIndex = idx;
      return this.session.questions[idx];
    }

    async setCurrentIndex(index) {
      if (!this.session || !this.session.questions.length) return null;
      const len = this.session.questions.length;
      this.session.currentIndex = Math.max(0, Math.min(len - 1, index));
      await this.storage.saveSession(this.session);
      return this.getCurrentItem();
    }

    async recordWorkMeta({ hasInk, answerInput }) {
      const item = this.getCurrentItem();
      if (!item) return;
      item.hasInk = Boolean(hasInk);
      if (typeof answerInput === 'string') {
        item.answerInput = answerInput;
      }
      if (item.status === 'unanswered' && (item.hasInk || item.answerInput.trim())) {
        item.status = 'in-progress';
      } else if (item.status === 'in-progress' && !item.hasInk && !item.answerInput.trim() && item.attempts === 0) {
        item.status = 'unanswered';
      }
      this._recomputeScore();
      await this.storage.saveSession(this.session);
    }

    async markHintUsed() {
      const item = this.getCurrentItem();
      if (!item) return;
      if (!item.usedHint) {
        item.usedHint = true;
        await this.storage.saveSession(this.session);
      }
    }

    async submitAnswer(rawInput) {
      const item = this.getCurrentItem();
      if (!item) return { isEmpty: true, isCorrect: false, feedback: '' };

      const result = this.validator.checkAnswer(item.question, rawInput);
      if (result.isEmpty) {
        return result;
      }

      item.answerInput = String(rawInput).trim();
      item.attempts = (item.attempts || 0) + 1;
      item.answeredAt = Date.now();

      if (result.isCorrect) {
        item.status = 'correct';
      } else {
        item.status = 'attempted';
      }

      this._recomputeScore();
      await this.storage.saveSession(this.session);
      return result;
    }

    async completeSession() {
      if (!this.session) return null;
      this._recomputeScore();
      if (!this.session.completedAt) {
        this.session.completedAt = Date.now();
        this.session.elapsedMs = Math.max(1000, this.session.completedAt - (this.session.startedAt || this.session.completedAt));
      }
      this.session.status = 'completed';
      await this.storage.saveSession(this.session);
      return this.getSummary();
    }

    getSummary() {
      if (!this.session) return null;
      this._recomputeScore();
      const s = this.session;
      const elapsedMs = s.elapsedMs || Math.max(1000, Date.now() - (s.startedAt || Date.now()));

      const byTopicMap = {};
      s.questions.forEach((item) => {
        const tid = item.question.topicId || 'other';
        const label = item.question.topicShortName || item.question.topic || 'Math';
        if (!byTopicMap[tid]) {
          byTopicMap[tid] = { topicId: tid, label, correct: 0, total: 0, missed: 0 };
        }
        byTopicMap[tid].total += 1;
        if (item.status === 'correct') {
          byTopicMap[tid].correct += 1;
        } else {
          byTopicMap[tid].missed += 1;
        }
      });

      const topicBreakdown = Object.values(byTopicMap).map((row) => ({
        topicId: row.topicId,
        label: row.label,
        correct: row.correct,
        total: row.total,
        missed: row.missed,
        accuracy: row.total ? Math.round((row.correct / row.total) * 100) : 0
      }));

      const missedTopicIds = topicBreakdown
        .filter((r) => r.missed > 0 && r.topicId !== 'custom')
        .map((r) => r.topicId);
      const pct = s.score.total ? Math.round((s.score.correct / s.score.total) * 100) : 0;

      return {
        session: s,
        correct: s.score.correct,
        attempted: s.score.attempted,
        total: s.score.total,
        percent: pct,
        elapsedMs,
        topicBreakdown,
        missedTopicIds
      };
    }

    _recomputeScore() {
      if (!this.session) return;
      let correct = 0;
      let attempted = 0;
      let answered = 0;
      this.session.questions.forEach((item) => {
        if (item.status === 'correct') {
          correct++;
          answered++;
        } else if (item.status === 'attempted') {
          attempted++;
          answered++;
        }
      });
      this.session.score = {
        correct,
        attempted,
        answered,
        total: this.session.questions.length
      };
    }
  }

  MathPad.SessionManager = SessionManager;
})(window);
