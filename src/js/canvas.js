(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  class Scratchpad {
    constructor(options) {
      this.stage = options.stage;
      this.paperCanvas = options.paperCanvas;
      this.inkCanvas = options.inkCanvas;
      this.paperCtx = this.paperCanvas.getContext('2d');
      this.inkCtx = this.inkCanvas.getContext('2d');

      this.onHistoryChange = options.onHistoryChange || function () {};
      this.onStrokesChange = options.onStrokesChange || function () {};
      this.onInputEvent = options.onInputEvent || function () {};

      // Tool settings
      this.tool = 'pen'; // 'pen' | 'highlighter' | 'eraser'
      this.color = '#1E293B';
      this.size = 3.8;
      this.paperStyle = 'grid'; // 'grid' | 'wide-grid' | 'lined' | 'dots' | 'blank'
      this.palmReject = true;

      // Drawing state
      this.strokes = [];
      this.undoStack = [];
      this.redoStack = [];
      this.activeStroke = null;
      this.activePointerId = null;

      this.width = 0;
      this.height = 0;
      this.dpr = Math.min(global.devicePixelRatio || 1, 3);

      this._bindEvents();
      this.resize();
    }

    _bindEvents() {
      const c = this.inkCanvas;

      c.addEventListener('pointerdown', (e) => this._onPointerDown(e));
      c.addEventListener('pointermove', (e) => this._onPointerMove(e));
      c.addEventListener('pointerup', (e) => this._onPointerUp(e));
      c.addEventListener('pointercancel', (e) => this._onPointerUp(e));
      c.addEventListener('lostpointercapture', (e) => this._onPointerUp(e));

      // Prevent long-press right-click menu on Surface while writing
      c.addEventListener('contextmenu', (e) => e.preventDefault());

      if (typeof ResizeObserver !== 'undefined') {
        this._resizeObserver = new ResizeObserver(() => this.resize());
        this._resizeObserver.observe(this.stage);
      } else {
        global.addEventListener('resize', () => this.resize());
      }
    }

    resize() {
      const rect = this.stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      this.dpr = Math.min(global.devicePixelRatio || 1, 3);
      this.width = rect.width;
      this.height = rect.height;

      [this.paperCanvas, this.inkCanvas].forEach((canvas) => {
        canvas.width = Math.round(this.width * this.dpr);
        canvas.height = Math.round(this.height * this.dpr);
        canvas.style.width = `${this.width}px`;
        canvas.style.height = `${this.height}px`;
      });

      this.renderPaper();
      this.renderAllStrokes();
    }

    setTool(tool) {
      this.tool = tool;
      this.inkCanvas.classList.toggle('is-eraser', tool === 'eraser');
    }

    setColor(color) {
      this.color = color;
    }

    setSize(size) {
      this.size = Number(size) || 3.8;
    }

    setPaperStyle(style) {
      this.paperStyle = style || 'grid';
      this.renderPaper();
    }

    setPalmReject(enabled) {
      this.palmReject = Boolean(enabled);
    }

    loadStrokes(strokes) {
      this.strokes = Array.isArray(strokes) ? this._cloneStrokes(strokes) : [];
      this.undoStack = [];
      this.redoStack = [];
      this.activeStroke = null;
      this.activePointerId = null;
      this.renderAllStrokes();
      this._emitHistory();
    }

    getStrokes() {
      return this._cloneStrokes(this.strokes);
    }

    hasInk() {
      return this.strokes.length > 0;
    }

    canUndo() {
      return this.undoStack.length > 0;
    }

    canRedo() {
      return this.redoStack.length > 0;
    }

    undo() {
      if (!this.undoStack.length) return;
      this.redoStack.push(this._cloneStrokes(this.strokes));
      this.strokes = this.undoStack.pop();
      this.renderAllStrokes();
      this._emitHistory();
      this.onStrokesChange();
    }

    redo() {
      if (!this.redoStack.length) return;
      this.undoStack.push(this._cloneStrokes(this.strokes));
      this.strokes = this.redoStack.pop();
      this.renderAllStrokes();
      this._emitHistory();
      this.onStrokesChange();
    }

    clear() {
      if (!this.strokes.length) return;
      this._pushUndoSnapshot();
      this.strokes = [];
      this.renderAllStrokes();
      this._emitHistory();
      this.onStrokesChange();
    }

    exportSnapshot(maxWidth = 960) {
      const scale = this.width > maxWidth ? maxWidth / this.width : 1;
      const outW = Math.max(1, Math.round(this.width * scale));
      const outH = Math.max(1, Math.round(this.height * scale));

      const out = document.createElement('canvas');
      out.width = outW;
      out.height = outH;
      const ctx = out.getContext('2d');

      ctx.drawImage(this.paperCanvas, 0, 0, outW, outH);
      ctx.drawImage(this.inkCanvas, 0, 0, outW, outH);
      return out.toDataURL('image/png');
    }

    _pushUndoSnapshot() {
      this.undoStack.push(this._cloneStrokes(this.strokes));
      if (this.undoStack.length > 60) {
        this.undoStack.shift();
      }
      this.redoStack = [];
    }

    _cloneStrokes(list) {
      return list.map((s) => ({
        tool: s.tool,
        color: s.color,
        size: s.size,
        pointerType: s.pointerType,
        points: s.points.map((pt) => ({ x: pt.x, y: pt.y, p: pt.p }))
      }));
    }

    _emitHistory() {
      this.onHistoryChange({
        canUndo: this.canUndo(),
        canRedo: this.canRedo(),
        strokeCount: this.strokes.length
      });
    }

    _isHardwareEraser(e) {
      return e.pointerType === 'eraser' || e.button === 5 || (e.buttons & 32) !== 0;
    }

    _toCanvasPoint(e) {
      const rect = this.inkCanvas.getBoundingClientRect();
      const rawPressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
      return {
        x: Math.round((e.clientX - rect.left) * 10) / 10,
        y: Math.round((e.clientY - rect.top) * 10) / 10,
        p: Math.round(rawPressure * 100) / 100
      };
    }

    _onPointerDown(e) {
      // Only handle primary button or pen eraser tail
      const hardwareEraser = this._isHardwareEraser(e);
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      // Palm rejection: ignore touch when Palm Reject is ON (allows Surface Pen + desktop mouse)
      if (this.palmReject && e.pointerType === 'touch') {
        this.onInputEvent({ type: 'rejected', pointerType: 'touch' });
        return;
      }

      // If another pointer is already active, ignore secondary pointers
      if (this.activePointerId !== null) return;

      e.preventDefault();
      this.activePointerId = e.pointerId;
      try {
        this.inkCanvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }

      const effectiveTool = hardwareEraser ? 'eraser' : this.tool;
      this.onInputEvent({
        type: 'active',
        pointerType: e.pointerType,
        hardwareEraser,
        pressure: e.pressure
      });

      this._pushUndoSnapshot();

      const pt = this._toCanvasPoint(e);
      this.activeStroke = {
        tool: effectiveTool,
        color: this.color,
        size: this.size,
        pointerType: e.pointerType,
        points: [pt]
      };
      this.strokes.push(this.activeStroke);
      this._emitHistory();

      // Render initial dot immediately without redrawing the whole page (zero pen-down lag)
      this._drawInitialDot(this.activeStroke);
    }

    _onPointerMove(e) {
      if (this.activePointerId !== e.pointerId || !this.activeStroke) return;
      e.preventDefault();

      // Surface Pen digitizers deliver high-frequency coalesced events (120-240Hz)
      const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
      const list = events && events.length ? events : [e];

      const startIndex = this.activeStroke.points.length;
      for (let i = 0; i < list.length; i++) {
        const pt = this._toCanvasPoint(list[i]);
        const prev = this.activeStroke.points[this.activeStroke.points.length - 1];
        const dx = pt.x - prev.x;
        const dy = pt.y - prev.y;
        if (dx * dx + dy * dy >= 0.5) {
          this.activeStroke.points.push(pt);
        }
      }

      if (this.activeStroke.points.length > startIndex) {
        this._drawStrokeIncremental(this.activeStroke, startIndex);
      }
    }

    _onPointerUp(e) {
      if (this.activePointerId !== e.pointerId) return;
      this.activePointerId = null;

      if (this.activeStroke) {
        const finished = this.activeStroke;
        this.activeStroke = null;
        if (finished.tool === 'highlighter') {
          this.renderAllStrokes();
        } else {
          this._drawStrokeEndCap(finished);
        }
        this.onStrokesChange();
      }
    }

    renderPaper() {
      const ctx = this.paperCtx;
      const w = this.width;
      const h = this.height;

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Warm notebook paper base
      ctx.fillStyle = '#FFFEF9';
      ctx.fillRect(0, 0, w, h);

      if (this.paperStyle === 'grid' || this.paperStyle === 'wide-grid') {
        const step = this.paperStyle === 'wide-grid' ? 42 : 28;
        ctx.lineWidth = 1;

        for (let x = step, col = 1; x < w; x += step, col++) {
          ctx.beginPath();
          ctx.strokeStyle = col % 5 === 0 ? '#CBDDF0' : '#E6EFF8';
          ctx.moveTo(x + 0.5, 0);
          ctx.lineTo(x + 0.5, h);
          ctx.stroke();
        }
        for (let y = step, row = 1; y < h; y += step, row++) {
          ctx.beginPath();
          ctx.strokeStyle = row % 5 === 0 ? '#CBDDF0' : '#E6EFF8';
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(w, y + 0.5);
          ctx.stroke();
        }
      } else if (this.paperStyle === 'lined') {
        const step = 34;
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#DCE8F5';
        for (let y = step; y < h; y += step) {
          ctx.beginPath();
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(w, y + 0.5);
          ctx.stroke();
        }
        // Soft notebook margin line
        ctx.strokeStyle = '#F7C6CF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(64.5, 0);
        ctx.lineTo(64.5, h);
        ctx.stroke();
      } else if (this.paperStyle === 'dots') {
        const step = 28;
        ctx.fillStyle = '#B8CCE0';
        for (let y = step; y < h; y += step) {
          for (let x = step; x < w; x += step) {
            ctx.beginPath();
            ctx.arc(x, y, 1.35, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.restore();
    }

    renderAllStrokes() {
      const ctx = this.inkCtx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);

      for (let i = 0; i < this.strokes.length; i++) {
        this._drawFullStroke(ctx, this.strokes[i]);
      }
      ctx.restore();
    }

    _drawInitialDot(stroke) {
      if (!stroke || !stroke.points || !stroke.points.length) return;
      if (stroke.tool === 'highlighter') {
        this.renderAllStrokes();
        return;
      }
      const pt = stroke.points[0];
      const ctx = this.inkCtx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this._configureContextForStroke(ctx, stroke);
      const radius = Math.max(1.2, this._computeSegmentWidth(stroke, pt.p) / 2);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = stroke.tool === 'eraser' ? '#000' : stroke.color;
      ctx.fill();
      ctx.restore();
    }

    _drawStrokeIncremental(stroke, fromIndex) {
      // Highlighter looks cleaner when redrawn as a single transparent path (avoids overlapping blotches)
      if (stroke.tool === 'highlighter') {
        this.renderAllStrokes();
        return;
      }

      const pts = stroke.points;
      if (pts.length < 2) return;

      const ctx = this.inkCtx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this._configureContextForStroke(ctx, stroke);

      // Render EVERY newly added coalesced segment (prevents dotted gaps on 120-240Hz Surface Pen!)
      const start = Math.max(1, fromIndex || 1);
      for (let i = start; i < pts.length; i++) {
        const p0 = pts[Math.max(0, i - 2)];
        const p1 = pts[i - 1];
        const p2 = pts[i];

        const mid1x = (p0.x + p1.x) / 2;
        const mid1y = (p0.y + p1.y) / 2;
        const mid2x = (p1.x + p2.x) / 2;
        const mid2y = (p1.y + p2.y) / 2;

        ctx.lineWidth = this._computeSegmentWidth(stroke, p1.p);
        ctx.beginPath();
        if (i === 1) {
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(mid2x, mid2y);
        } else {
          ctx.moveTo(mid1x, mid1y);
          ctx.quadraticCurveTo(p1.x, p1.y, mid2x, mid2y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawStrokeEndCap(stroke) {
      const pts = stroke && stroke.points;
      if (!pts || pts.length < 2) return;
      const ctx = this.inkCtx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this._configureContextForStroke(ctx, stroke);

      const lastPrev = pts[pts.length - 2];
      const lastPt = pts[pts.length - 1];
      ctx.lineWidth = this._computeSegmentWidth(stroke, lastPt.p);
      ctx.beginPath();
      ctx.moveTo((lastPrev.x + lastPt.x) / 2, (lastPrev.y + lastPt.y) / 2);
      ctx.lineTo(lastPt.x, lastPt.y);
      ctx.stroke();
      ctx.restore();
    }

    _drawFullStroke(ctx, stroke) {
      const pts = stroke.points;
      if (!pts || !pts.length) return;

      ctx.save();
      this._configureContextForStroke(ctx, stroke);

      if (pts.length === 1) {
        const radius = Math.max(1.2, this._computeSegmentWidth(stroke, pts[0].p) / 2);
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, radius, 0, Math.PI * 2);
        ctx.fillStyle = stroke.tool === 'eraser' ? '#000' : stroke.color;
        ctx.fill();
        ctx.restore();
        return;
      }

      if (stroke.tool === 'highlighter') {
        ctx.lineWidth = Math.max(18, stroke.size * 4.8);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) / 2;
          const my = (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
        ctx.restore();
        return;
      }

      // Smooth variable-pressure path for Pen & Eraser
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[Math.max(0, i - 2)];
        const p1 = pts[i - 1];
        const p2 = pts[i];

        const mid1x = (p0.x + p1.x) / 2;
        const mid1y = (p0.y + p1.y) / 2;
        const mid2x = (p1.x + p2.x) / 2;
        const mid2y = (p1.y + p2.y) / 2;

        ctx.lineWidth = this._computeSegmentWidth(stroke, p1.p);
        ctx.beginPath();
        if (i === 1) {
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(mid2x, mid2y);
        } else {
          ctx.moveTo(mid1x, mid1y);
          ctx.quadraticCurveTo(p1.x, p1.y, mid2x, mid2y);
        }
        ctx.stroke();
      }

      // Finish cleanly to the final point so quick strokes (like minus signs) never clip short
      const lastPrev = pts[pts.length - 2];
      const lastPt = pts[pts.length - 1];
      ctx.lineWidth = this._computeSegmentWidth(stroke, lastPt.p);
      ctx.beginPath();
      ctx.moveTo((lastPrev.x + lastPt.x) / 2, (lastPrev.y + lastPt.y) / 2);
      ctx.lineTo(lastPt.x, lastPt.y);
      ctx.stroke();

      ctx.restore();
    }

    _configureContextForStroke(ctx, stroke) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (stroke.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else if (stroke.tool === 'highlighter') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = stroke.color;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.strokeStyle = stroke.color;
      }
    }

    _computeSegmentWidth(stroke, pressure) {
      if (stroke.tool === 'eraser') {
        return Math.max(18, stroke.size * 4.5);
      }
      if (stroke.tool === 'highlighter') {
        return Math.max(18, stroke.size * 4.8);
      }
      if (stroke.pointerType === 'pen') {
        const clamped = Math.max(0.15, Math.min(1, pressure || 0.5));
        return stroke.size * (0.55 + clamped * 0.9);
      }
      return stroke.size;
    }
  }

  MathPad.Scratchpad = Scratchpad;
})(window);
