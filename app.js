// AETHER DASHBOARD CORE LOGIC SYSTEM

document.addEventListener('DOMContentLoaded', () => {
  
  // ==========================================
  // STATE MANAGEMENT & STORAGE HELPER
  // ==========================================
  const State = {
    // Tasks List
    tasks: JSON.parse(localStorage.getItem('aether_tasks')) || [
      { id: 1, text: "Explore Aether dashboard layouts", priority: "medium", completed: false },
      { id: 2, text: "Configure your favorite ambient sounds", priority: "low", completed: false },
      { id: 3, text: "Set a 25-minute Pomodoro focus block", priority: "high", completed: false }
    ],
    
    // Notes Drawer
    notes: JSON.parse(localStorage.getItem('aether_notes')) || [
      { 
        id: 'note-1', 
        title: "Flow Log", 
        body: "Welcome to Aether. Use this notepad to drop quick thoughts, ideas, or study goals. It auto-saves to your local storage as you type.\n\nTips:\n- Use the drop-down menu to categorise your note.\n- Click '+ New' to start a fresh page.\n- Switch between logs using the quick switcher below.", 
        tag: "general",
        updated: Date.now() 
      }
    ],
    activeNoteId: localStorage.getItem('aether_active_note_id') || 'note-1',
    
    // Pomodoro Timer States
    pomo: {
      timeLeft: 1500, // 25 minutes
      totalTime: 1500,
      timerInterval: null,
      isRunning: false,
      currentMode: 'focus', // focus, short, long
      sessionsCount: 1,
      accumulatedFocusMinutes: parseInt(localStorage.getItem('aether_focus_minutes')) || 0
    },
    
    // Workspace Setup Theme Configurations
    customizer: JSON.parse(localStorage.getItem('aether_customizer')) || {
      preset: 'midnight',
      blur: '25px',
      glow: '40',
      animation: true,
      theme: 'dark'
    }
  };

  // Helper to save tasks to localstorage
  function saveTasks() {
    localStorage.setItem('aether_tasks', JSON.stringify(State.tasks));
    renderTasks();
    updateDashboardStats();
  }

  // Helper to save notes to localstorage
  function saveNotes() {
    localStorage.setItem('aether_notes', JSON.stringify(State.notes));
    renderNotesList();
  }

  // ==========================================
  // LIVE CLOCK, GREETINGS & PRODUCTIVITY QUOTES
  // ==========================================
  const MOTIVATIONAL_QUOTES = [
    "Focus is a muscle, and you are building it.",
    "Small steps lead to massive achievements. Keep moving.",
    "Your focus determines your reality. Choose wisely.",
    "Simplicity is the ultimate sophistication of productivity.",
    "Action cures fear. Start with one small task.",
    "Be present. Flow happens when you are fully here.",
    "Deep work is a superpower in a distracted world.",
    "Energy flows where attention goes. Focus on your goal."
  ];

  function initClockAndGreetings() {
    const clockTimeEl = document.getElementById('clock-time');
    const clockDateEl = document.getElementById('clock-date');
    const greetingTextEl = document.getElementById('greeting-text');
    const quoteEl = document.getElementById('motivational-quote');

    // Display random quote on load
    quoteEl.textContent = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];

    function updateClock() {
      const now = new Date();
      
      // Formatting time
      let hours = now.getHours();
      let minutes = now.getMinutes();
      let seconds = now.getSeconds();
      
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // 0 should be 12
      
      const pad = val => String(val).padStart(2, '0');
      clockTimeEl.textContent = `${pad(hours)}:${pad(minutes)}:${pad(seconds)} ${ampm}`;

      // Formatting date
      const options = { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' };
      clockDateEl.textContent = now.toLocaleDateString('en-US', options);

      // Adaptive greeting text
      const currentHour = now.getHours();
      let greeting = "Hello, Flow-state";
      if (currentHour >= 5 && currentHour < 12) {
        greeting = "Good Morning, Achiever";
      } else if (currentHour >= 12 && currentHour < 17) {
        greeting = "Good Afternoon, Focus";
      } else if (currentHour >= 17 && currentHour < 22) {
        greeting = "Good Evening, Thinker";
      } else {
        greeting = "Late Night, Builder";
      }
      
      if (greetingTextEl.textContent !== greeting) {
        greetingTextEl.textContent = greeting;
      }
    }

    updateClock();
    setInterval(updateClock, 1000);
  }

  // ==========================================
  // POMODORO FOCUS TIMER WIDGET
  // ==========================================
  const PomoTimer = {
    playPauseBtn: document.getElementById('pomo-play-pause'),
    playIcon: document.getElementById('pomo-play-icon'),
    pauseIcon: document.getElementById('pomo-pause-icon'),
    skipBtn: document.getElementById('pomo-skip'),
    resetBtn: document.getElementById('pomo-reset'),
    timeDisplay: document.getElementById('timer-time'),
    modeDisplay: document.getElementById('timer-mode'),
    sessionDisplay: document.getElementById('pomodoro-sessions'),
    progressFill: document.getElementById('progress-ring-fill'),
    modeBtns: document.querySelectorAll('.mode-btn'),
    
    // Circle progress properties
    strokeMax: 603, // 2 * Math.PI * 96

    init() {
      // Event listeners
      this.playPauseBtn.addEventListener('click', () => this.toggle());
      this.skipBtn.addEventListener('click', () => this.skip());
      this.resetBtn.addEventListener('click', () => this.reset());
      
      this.modeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          this.setMode(e.target.dataset.mode);
        });
      });

      this.updateDisplay();
    },

    setMode(mode) {
      this.pause();
      State.pomo.currentMode = mode;
      
      this.modeBtns.forEach(btn => {
        if (btn.dataset.mode === mode) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });

      if (mode === 'focus') {
        State.pomo.timeLeft = 1500; // 25m
        State.pomo.totalTime = 1500;
        this.modeDisplay.textContent = "Focus Time";
      } else if (mode === 'short') {
        State.pomo.timeLeft = 300; // 5m
        State.pomo.totalTime = 300;
        this.modeDisplay.textContent = "Short Break";
      } else if (mode === 'long') {
        State.pomo.timeLeft = 900; // 15m
        State.pomo.totalTime = 900;
        this.modeDisplay.textContent = "Long Break";
      }

      this.updateDisplay();
    },

    toggle() {
      if (State.pomo.isRunning) {
        this.pause();
      } else {
        this.start();
      }
    },

    start() {
      if (State.pomo.isRunning) return;
      
      State.pomo.isRunning = true;
      this.playIcon.classList.add('hidden');
      this.pauseIcon.classList.remove('hidden');

      State.pomo.timerInterval = setInterval(() => {
        State.pomo.timeLeft--;
        
        // Track completed focus time
        if (State.pomo.currentMode === 'focus' && (1500 - State.pomo.timeLeft) % 60 === 0) {
          State.pomo.accumulatedFocusMinutes++;
          localStorage.setItem('aether_focus_minutes', State.pomo.accumulatedFocusMinutes);
          updateDashboardStats();
        }

        if (State.pomo.timeLeft <= 0) {
          this.completeSession();
        } else {
          this.updateDisplay();
        }
      }, 1000);
    },

    pause() {
      if (!State.pomo.isRunning) return;
      State.pomo.isRunning = false;
      this.playIcon.classList.remove('hidden');
      this.pauseIcon.classList.add('hidden');
      clearInterval(State.pomo.timerInterval);
    },

    reset() {
      this.pause();
      this.setMode(State.pomo.currentMode);
    },

    skip() {
      this.pause();
      this.completeSession(true);
    },

    updateDisplay() {
      const mins = Math.floor(State.pomo.timeLeft / 60);
      const secs = State.pomo.timeLeft % 60;
      this.timeDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      
      // Update SVG circular bar
      const progressFraction = State.pomo.timeLeft / State.pomo.totalTime;
      const offset = this.strokeMax * (1 - progressFraction);
      this.progressFill.style.strokeDashoffset = offset;
      
      // Sync document title to show countdown
      document.title = `(${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}) Aether`;
    },

    completeSession(skipped = false) {
      this.pause();
      
      if (!skipped) {
        // Synthesise a gorgeous notification ring
        AudioSynth.playBellChime();
      }

      if (State.pomo.currentMode === 'focus') {
        State.pomo.sessionsCount++;
        this.sessionDisplay.textContent = `Session #${State.pomo.sessionsCount}`;
        
        // Auto transition to break
        if (State.pomo.sessionsCount % 4 === 0) {
          this.setMode('long');
        } else {
          this.setMode('short');
        }
      } else {
        // Break finished, go to focus
        this.setMode('focus');
      }
    }
  };


  // ==========================================
  // SOOTHING WEB AUDIO SYNTHESIS SOUND ENGINE
  // ==========================================
  // We use Web Audio API to create real-time synthesized relaxation sounds.
  // This is clean, needs no internet requests, and has rich control.
  const AudioSynth = {
    ctx: null,
    isPlaying: false,
    
    channels: {
      rain: {
        node: null,
        gainNode: null,
        filter: null,
        volume: 0.5,
        muted: true,
        btnEl: null,
        sliderEl: null
      },
      ocean: {
        node: null,
        gainNode: null,
        filter: null,
        lfo: null,
        volume: 0.4,
        muted: true,
        btnEl: null,
        sliderEl: null
      },
      static: {
        node: null,
        gainNode: null,
        volume: 0.3,
        muted: true,
        btnEl: null,
        sliderEl: null
      }
    },

    init() {
      // Find DOM controls
      const setupChannel = (key) => {
        const channelContainer = document.querySelector(`.sound-channel[data-sound="${key}"]`);
        this.channels[key].btnEl = channelContainer.querySelector('.channel-toggle-btn');
        this.channels[key].sliderEl = channelContainer.querySelector('.channel-volume');
        
        // Listeners
        this.channels[key].btnEl.addEventListener('click', () => this.toggleChannel(key));
        this.channels[key].sliderEl.addEventListener('input', (e) => this.setChannelVolume(key, parseFloat(e.target.value)));
      };

      setupChannel('rain');
      setupChannel('ocean');
      setupChannel('static');

      document.getElementById('sounds-play-all').addEventListener('click', () => this.playAll());
      document.getElementById('sounds-stop-all').addEventListener('click', () => this.stopAll());
    },

    initAudioContext() {
      if (this.ctx) return;
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    },

    // Generates a float buffer populated with high-quality pink noise approximation
    generatePinkNoiseBuffer() {
      const bufferSize = 4 * this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      
      let b0, b1, b2, b3, b4, b5, b6;
      b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0;
      
      for (let i = 0; i < bufferSize; i++) {
        let white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        data[i] *= 0.11; // normalise volume
        b6 = white * 0.115926;
      }
      
      return buffer;
    },

    // Create a loopable buffer source
    createBufferSource(buffer) {
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      return source;
    },

    startSoundSource(key) {
      this.initAudioContext();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const channel = this.channels[key];
      if (channel.node) return; // already running

      channel.gainNode = this.ctx.createGain();
      channel.gainNode.gain.setValueAtTime(channel.muted ? 0 : channel.volume, this.ctx.currentTime);

      const pinkNoiseBuffer = this.generatePinkNoiseBuffer();

      if (key === 'rain') {
        // Rain is pink noise with a bandpass filter around 1000hz + low shelf
        const source = this.createBufferSource(pinkNoiseBuffer);
        channel.filter = this.ctx.createBiquadFilter();
        channel.filter.type = 'lowpass';
        channel.filter.frequency.setValueAtTime(1200, this.ctx.currentTime);
        
        source.connect(channel.filter);
        channel.filter.connect(channel.gainNode);
        channel.gainNode.connect(this.ctx.destination);
        
        source.start(0);
        channel.node = source;
      } 
      else if (key === 'ocean') {
        // Ocean waves are modulated pink noise
        const source = this.createBufferSource(pinkNoiseBuffer);
        channel.filter = this.ctx.createBiquadFilter();
        channel.filter.type = 'lowpass';
        channel.filter.frequency.setValueAtTime(400, this.ctx.currentTime);

        // Modulate filter cutoff frequency slowly using LFO (Low Frequency Oscillator)
        // This gives the swelling rhythm of waves crashing on shore
        channel.lfo = this.ctx.createOscillator();
        channel.lfo.frequency.setValueAtTime(0.08, this.ctx.currentTime); // ~12 seconds wave cycles
        
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(250, this.ctx.currentTime); // modulation amplitude

        channel.lfo.connect(lfoGain);
        lfoGain.connect(channel.filter.frequency);
        
        source.connect(channel.filter);
        channel.filter.connect(channel.gainNode);
        channel.gainNode.connect(this.ctx.destination);

        channel.lfo.start(0);
        source.start(0);
        channel.node = source;
      }
      else if (key === 'static') {
        // Gentle cozy pink noise alone
        const source = this.createBufferSource(pinkNoiseBuffer);
        source.connect(channel.gainNode);
        channel.gainNode.connect(this.ctx.destination);
        
        source.start(0);
        channel.node = source;
      }
    },

    stopSoundSource(key) {
      const channel = this.channels[key];
      if (!channel.node) return;

      try {
        channel.node.stop();
        if (channel.lfo) {
          channel.lfo.stop();
        }
      } catch(e) {}

      channel.node = null;
      channel.lfo = null;
      channel.gainNode = null;
      channel.filter = null;
    },

    toggleChannel(key) {
      const channel = this.channels[key];
      channel.muted = !channel.muted;

      if (channel.muted) {
        channel.btnEl.textContent = "Muted";
        channel.btnEl.classList.remove('active');
        if (channel.gainNode) {
          channel.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
        }
      } else {
        channel.btnEl.textContent = "Active";
        channel.btnEl.classList.add('active');
        this.isPlaying = true;
        this.updateMasterGlow();
        
        if (!channel.node) {
          this.startSoundSource(key);
        } else {
          channel.gainNode.gain.setTargetAtTime(channel.volume, this.ctx.currentTime, 0.1);
        }
      }
    },

    setChannelVolume(key, volume) {
      const channel = this.channels[key];
      channel.volume = volume;
      
      if (!channel.muted && channel.gainNode) {
        channel.gainNode.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.1);
      }
    },

    playAll() {
      Object.keys(this.channels).forEach(key => {
        if (this.channels[key].muted) {
          this.toggleChannel(key);
        }
      });
    },

    stopAll() {
      this.isPlaying = false;
      this.updateMasterGlow();
      Object.keys(this.channels).forEach(key => {
        this.stopSoundSource(key);
        this.channels[key].muted = true;
        this.channels[key].btnEl.textContent = "Mute";
        this.channels[key].btnEl.classList.remove('active');
      });
    },

    updateMasterGlow() {
      const glowEl = document.getElementById('sound-active-glow');
      const activeChannelsCount = Object.values(this.channels).filter(c => !c.muted).length;
      if (activeChannelsCount > 0) {
        glowEl.classList.add('active');
      } else {
        glowEl.classList.remove('active');
      }
    },

    // Synthesizes a beautiful bell chime when pomodoro completes
    playBellChime() {
      try {
        this.initAudioContext();
        if (this.ctx.state === 'suspended') {
          this.ctx.resume();
        }

        const now = this.ctx.currentTime;
        
        // Bell base note oscillator
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(523.25, now); // C5
        
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(659.25, now); // E5

        // Envelope fade
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.35, now + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);

        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 2.1);
        osc2.stop(now + 2.1);
      } catch (e) {
        console.warn("Could not play synthesized chime: ", e);
      }
    }
  };


  // ==========================================
  // TASK BOARD FLOW MANAGER WIDGET
  // ==========================================
  const TaskBoard = {
    form: document.getElementById('add-task-form'),
    input: document.getElementById('task-input-field'),
    prioritySelect: document.getElementById('task-priority-select'),
    listEl: document.getElementById('task-list'),
    emptyEl: document.getElementById('tasks-empty-state'),
    filterBtns: document.querySelectorAll('.filter-btn'),
    clearCompletedBtn: document.getElementById('clear-completed'),
    progressFill: document.getElementById('tasks-progress-fill'),
    
    currentFilter: 'all',

    init() {
      // Form submit
      this.form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.addTask();
      });

      // Filter tabs switching
      this.filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          this.currentFilter = e.target.dataset.filter;
          this.filterBtns.forEach(b => b.classList.remove('active'));
          e.target.classList.add('active');
          this.render();
        });
      });

      // Clear completed button
      this.clearCompletedBtn.addEventListener('click', () => this.clearCompleted());

      this.render();
    },

    addTask() {
      const text = this.input.value.trim();
      const priority = this.prioritySelect.value;
      if (!text) return;

      const newTask = {
        id: Date.now(),
        text,
        priority,
        completed: false
      };

      State.tasks.push(newTask);
      this.input.value = '';
      this.prioritySelect.value = 'medium';
      
      saveTasks();
    },

    toggleTask(id) {
      State.tasks = State.tasks.map(t => {
        if (t.id === id) {
          return { ...t, completed: !t.completed };
        }
        return t;
      });
      saveTasks();
    },

    deleteTask(id) {
      // Find element and trigger slide out animation
      const itemEl = this.listEl.querySelector(`[data-id="${id}"]`);
      if (itemEl) {
        itemEl.style.opacity = '0';
        itemEl.style.transform = 'translateY(10px)';
        setTimeout(() => {
          State.tasks = State.tasks.filter(t => t.id !== id);
          saveTasks();
        }, 250);
      } else {
        State.tasks = State.tasks.filter(t => t.id !== id);
        saveTasks();
      }
    },

    clearCompleted() {
      State.tasks = State.tasks.filter(t => !t.completed);
      saveTasks();
    },

    render() {
      // Clear current list items (except empty state)
      const taskItems = this.listEl.querySelectorAll('.task-item');
      taskItems.forEach(el => el.remove());

      // Filter
      let filtered = State.tasks;
      if (this.currentFilter === 'active') {
        filtered = State.tasks.filter(t => !t.completed);
      } else if (this.currentFilter === 'completed') {
        filtered = State.tasks.filter(t => t.completed);
      }

      // Show/Hide empty state
      if (filtered.length === 0) {
        this.emptyEl.style.display = 'flex';
      } else {
        this.emptyEl.style.display = 'none';
        
        // Render items
        filtered.forEach(task => {
          const li = document.createElement('li');
          li.className = `task-item ${task.completed ? 'completed' : ''}`;
          li.setAttribute('data-id', task.id);
          
          li.innerHTML = `
            <div class="checkbox-custom" aria-label="Toggle task status">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
            </div>
            <span class="task-text">${this.escapeHTML(task.text)}</span>
            <span class="priority-badge priority-${task.priority}">${task.priority}</span>
            <button class="delete-task-btn" aria-label="Delete task">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          `;

          // Checkbox toggle click
          li.querySelector('.checkbox-custom').addEventListener('click', () => this.toggleTask(task.id));
          // Delete click
          li.querySelector('.delete-task-btn').addEventListener('click', () => this.deleteTask(task.id));

          this.listEl.appendChild(li);
        });
      }

      // Progress bar percentage calculate
      const total = State.tasks.length;
      const completed = State.tasks.filter(t => t.completed).length;
      const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
      this.progressFill.style.width = `${percent}%`;

      // Update counters
      document.getElementById('task-completed-count').textContent = completed;
      document.getElementById('task-total-count').textContent = total;
    },

    escapeHTML(str) {
      return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
      );
    }
  };


  // ==========================================
  // CREATIVE NOTEPAD MANAGER WIDGET
  // ==========================================
  const Notepad = {
    titleInput: document.getElementById('notes-title'),
    bodyArea: document.getElementById('notes-body'),
    tagSelect: document.getElementById('notes-tag'),
    saveStatusText: document.querySelector('#notes-save-status .status-text'),
    saveStatusDot: document.querySelector('#notes-save-status .status-dot'),
    newBtn: document.getElementById('btn-new-note'),
    notesListEl: document.getElementById('saved-notes-list'),
    
    saveDebounceTimer: null,

    init() {
      // Auto-save triggers
      this.titleInput.addEventListener('input', () => this.triggerAutoSave());
      this.bodyArea.addEventListener('input', () => this.triggerAutoSave());
      this.tagSelect.addEventListener('change', () => this.triggerAutoSave(true));
      
      this.newBtn.addEventListener('click', () => this.createNewNote());

      // Load active note
      this.loadNote(State.activeNoteId);
      this.renderList();
    },

    loadNote(id) {
      let note = State.notes.find(n => n.id === id);
      if (!note) {
        // fallback to first note
        note = State.notes[0];
        State.activeNoteId = note.id;
      }
      
      State.activeNoteId = note.id;
      localStorage.setItem('aether_active_note_id', note.id);

      this.titleInput.value = note.title;
      this.bodyArea.value = note.body;
      this.tagSelect.value = note.tag;

      this.setSavedStatus(true);
      this.renderList();
    },

    createNewNote() {
      const newNote = {
        id: 'note-' + Date.now(),
        title: "Untitled Note",
        body: "",
        tag: "general",
        updated: Date.now()
      };

      State.notes.unshift(newNote);
      saveNotes();
      this.loadNote(newNote.id);
    },

    triggerAutoSave(immediate = false) {
      this.setSavedStatus(false);
      clearTimeout(this.saveDebounceTimer);

      const delay = immediate ? 0 : 800;
      this.saveDebounceTimer = setTimeout(() => {
        this.saveCurrentNote();
      }, delay);
    },

    saveCurrentNote() {
      const currentNote = State.notes.find(n => n.id === State.activeNoteId);
      if (!currentNote) return;

      currentNote.title = this.titleInput.value.trim() || "Untitled Note";
      currentNote.body = this.bodyArea.value;
      currentNote.tag = this.tagSelect.value;
      currentNote.updated = Date.now();

      // Sort notes by last updated timestamp
      State.notes.sort((a, b) => b.updated - a.updated);

      saveNotes();
      this.setSavedStatus(true);
      this.renderList();
    },

    setSavedStatus(isSaved) {
      if (isSaved) {
        this.saveStatusText.textContent = "Saved";
        this.saveStatusDot.className = "status-dot green";
      } else {
        this.saveStatusText.textContent = "Typing...";
        this.saveStatusDot.className = "status-dot yellow";
      }
    },

    renderList() {
      this.notesListEl.innerHTML = '';
      
      State.notes.forEach(note => {
        const li = document.createElement('li');
        li.className = `note-mini-tab ${note.id === State.activeNoteId ? 'active' : ''}`;
        
        let emoji = "📁";
        if (note.tag === 'work') emoji = "💼";
        if (note.tag === 'personal') emoji = "🌱";
        if (note.tag === 'ideas') emoji = "💡";

        // Truncate title
        const displayTitle = note.title.length > 15 ? note.title.slice(0, 12) + '...' : note.title;

        li.innerHTML = `<span>${emoji}</span> ${displayTitle}`;
        li.addEventListener('click', () => this.loadNote(note.id));

        this.notesListEl.appendChild(li);
      });
    }
  };


  // ==========================================
  // DYNAMIC SIMULATED CLIMATE/WEATHER WIDGET
  // ==========================================
  const WeatherSystem = {
    form: document.getElementById('weather-search-form'),
    input: document.getElementById('weather-city-input'),
    tempValEl: document.getElementById('weather-temp-val'),
    cityNameEl: document.getElementById('weather-city-name'),
    descEl: document.getElementById('weather-desc'),
    humidityEl: document.getElementById('weather-humidity'),
    windEl: document.getElementById('weather-wind'),
    iconContainer: document.getElementById('weather-main-icon'),
    forecastContainer: document.getElementById('weather-forecast-list'),

    // Built-in weather presets
    presets: {
      "san francisco": { temp: 16, desc: "Coastal Breeze", icon: "cloud-wind", humidity: "78%", wind: "22 km/h" },
      "new york": { temp: 24, desc: "Partly Sunny", icon: "sun-cloud", humidity: "62%", wind: "10 km/h" },
      "london": { temp: 15, desc: "Light Drizzle", icon: "rain", humidity: "88%", wind: "16 km/h" },
      "tokyo": { temp: 21, desc: "Clear Calm", icon: "sun", humidity: "50%", wind: "8 km/h" },
      "paris": { temp: 18, desc: "Overcast skies", icon: "cloud", humidity: "70%", wind: "12 km/h" }
    },

    init() {
      this.form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.searchCity();
      });

      // Default load city
      this.loadWeather("san francisco");
    },

    searchCity() {
      const query = this.input.value.trim().toLowerCase();
      if (!query) return;
      this.loadWeather(query);
      this.input.value = '';
    },

    loadWeather(city) {
      // Check preset or construct deterministic random weather based on city string hash code
      let weather = this.presets[city];
      
      if (!weather) {
        // Generate pseudo-random weather based on city name string
        let hash = 0;
        for (let i = 0; i < city.length; i++) {
          hash = city.charCodeAt(i) + ((hash << 5) - hash);
        }
        
        const temp = Math.abs(hash % 26) + 10; // 10 to 35
        const humidity = Math.abs((hash >> 2) % 40) + 50; // 50 to 90
        const wind = Math.abs((hash >> 4) % 25) + 5; // 5 to 30
        
        const icons = ["sun", "sun-cloud", "cloud", "rain", "cloud-wind"];
        const descs = ["Sunny Horizon", "Scattered Clouds", "Overcast Gray", "Soothing Rainfall", "Gusty Zephyrs"];
        const idx = Math.abs(hash % icons.length);

        weather = {
          temp,
          desc: descs[idx],
          icon: icons[idx],
          humidity: `${humidity}%`,
          wind: `${wind} km/h`
        };
      }

      // Title-case city name
      const formattedCityName = city.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

      // Animate widget update
      const bodyContainer = document.getElementById('weather-body-container');
      bodyContainer.style.opacity = '0.3';
      bodyContainer.style.transform = 'scale(0.98)';
      
      setTimeout(() => {
        this.cityNameEl.textContent = formattedCityName;
        this.tempValEl.textContent = weather.temp;
        this.descEl.textContent = weather.desc;
        this.humidityEl.textContent = weather.humidity;
        this.windEl.textContent = weather.wind;
        
        this.updateWeatherIcon(weather.icon);
        this.generateForecast(weather.temp, weather.icon);
        
        bodyContainer.style.opacity = '1';
        bodyContainer.style.transform = 'scale(1)';
      }, 300);
    },

    updateWeatherIcon(type) {
      this.iconContainer.innerHTML = '';
      
      let svgMarkup = '';
      if (type === 'sun') {
        svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="weather-svg animated-float"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
      } else if (type === 'sun-cloud') {
        svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="weather-svg animated-float"><path d="M12 2v2M4.93 4.93l1.41 1.41M20 17.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"></path></svg>`;
      } else if (type === 'rain') {
        svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="weather-svg animated-float"><path d="M20 17.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"></path><line x1="8" y1="20" x2="8" y2="22"></line><line x1="12" y1="20" x2="12" y2="22"></line><line x1="16" y1="20" x2="16" y2="22"></line></svg>`;
      } else if (type === 'cloud-wind') {
        svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="weather-svg animated-float"><path d="M20 17.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"></path><path d="M2 10h10M2 14h6"></path></svg>`;
      } else { // cloud
        svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="weather-svg animated-float"><path d="M20 17.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"></path></svg>`;
      }
      
      this.iconContainer.innerHTML = svgMarkup;
    },

    generateForecast(baseTemp, type) {
      this.forecastContainer.innerHTML = '';
      
      const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      const currentDayIdx = new Date().getDay();
      
      for (let i = 1; i <= 3; i++) {
        const dayName = days[(currentDayIdx + i) % 7];
        
        // Vary temp slightly
        const tempVar = Math.sin(i) * 3;
        const temp = Math.round(baseTemp + tempVar);
        
        let emoji = "☁️";
        if (type === 'sun') emoji = (i === 2) ? "⛅" : "☀️";
        else if (type === 'sun-cloud') emoji = (i === 1) ? "☀️" : "⛅";
        else if (type === 'rain') emoji = (i === 3) ? "☁️" : "🌧️";
        else if (type === 'cloud-wind') emoji = (i === 2) ? "💨" : "☁️";

        const div = document.createElement('div');
        div.className = 'forecast-day';
        div.innerHTML = `
          <span class="day-name">${dayName}</span>
          <span class="day-icon">${emoji}</span>
          <span class="day-temp">${temp}°C</span>
        `;
        this.forecastContainer.appendChild(div);
      }
    }
  };


  // ==========================================
  // CUSTOMIZATION SETUP & STYLING CONTROLLER
  // ==========================================
  const WorkspaceSetup = {
    themeBtn: document.getElementById('theme-toggle'),
    sunIcon: document.getElementById('sun-icon'),
    moonIcon: document.getElementById('moon-icon'),
    
    ambientSelect: document.getElementById('ambient-bg-select'),
    blurSlider: document.getElementById('customizer-blur'),
    blurVal: document.getElementById('val-customizer-blur'),
    glowSlider: document.getElementById('customizer-glow'),
    glowVal: document.getElementById('val-customizer-glow'),
    animationToggle: document.getElementById('customizer-animation-toggle'),
    resetBtn: document.getElementById('btn-reset-customizer'),

    init() {
      // Light/Dark Theme toggle
      this.themeBtn.addEventListener('click', () => this.toggleTheme());
      
      // Preset Selection
      this.ambientSelect.addEventListener('change', (e) => this.setPreset(e.target.value));
      
      // Sliders
      this.blurSlider.addEventListener('input', (e) => this.setBlur(e.target.value));
      this.glowSlider.addEventListener('input', (e) => this.setGlow(e.target.value));
      
      // Animation Toggle
      this.animationToggle.addEventListener('change', (e) => this.setAnimation(e.target.checked));
      
      // Reset
      this.resetBtn.addEventListener('click', () => this.resetToDefaults());

      // Apply initial saved configurations
      this.applySaved();
    },

    toggleTheme() {
      const newTheme = State.customizer.theme === 'dark' ? 'light' : 'dark';
      State.customizer.theme = newTheme;
      document.documentElement.setAttribute('data-theme', newTheme);
      
      if (newTheme === 'dark') {
        this.sunIcon.classList.remove('hidden');
        this.moonIcon.classList.add('hidden');
      } else {
        this.sunIcon.classList.add('hidden');
        this.moonIcon.classList.remove('hidden');
      }

      this.saveCustomizer();
    },

    setPreset(preset) {
      State.customizer.preset = preset;
      document.documentElement.setAttribute('data-preset', preset);
      
      // Change color parameters of glowing blobs dynamically
      this.saveCustomizer();
    },

    setBlur(val) {
      State.customizer.blur = `${val}px`;
      document.documentElement.style.setProperty('--blur-intensity', `${val}px`);
      this.blurVal.textContent = `${val}px`;
      this.saveCustomizer();
    },

    setGlow(val) {
      State.customizer.glow = val;
      const opacity = val / 100;
      document.documentElement.style.setProperty('--blob-opacity', opacity);
      this.glowVal.textContent = `${val}%`;
      this.saveCustomizer();
    },

    setAnimation(active) {
      State.customizer.animation = active;
      const container = document.querySelector('.ambient-glow-container');
      if (active) {
        container.classList.remove('no-animation');
      } else {
        container.classList.add('no-animation');
      }
      this.saveCustomizer();
    },

    resetToDefaults() {
      State.customizer = {
        preset: 'midnight',
        blur: '25px',
        glow: '40',
        animation: true,
        theme: 'dark'
      };

      // Reset DOM fields
      this.ambientSelect.value = 'midnight';
      this.blurSlider.value = 25;
      this.glowSlider.value = 40;
      this.animationToggle.checked = true;
      
      this.applySaved();
      this.saveCustomizer();
    },

    applySaved() {
      const config = State.customizer;
      
      // Apply theme
      document.documentElement.setAttribute('data-theme', config.theme);
      if (config.theme === 'dark') {
        this.sunIcon.classList.remove('hidden');
        this.moonIcon.classList.add('hidden');
      } else {
        this.sunIcon.classList.add('hidden');
        this.moonIcon.classList.remove('hidden');
      }

      // Apply preset
      document.documentElement.setAttribute('data-preset', config.preset);
      this.ambientSelect.value = config.preset;

      // Apply blur
      const blurNumeric = parseInt(config.blur);
      this.blurSlider.value = blurNumeric;
      this.blurVal.textContent = config.blur;
      document.documentElement.style.setProperty('--blur-intensity', config.blur);

      // Apply glow
      this.glowSlider.value = config.glow;
      this.glowVal.textContent = `${config.glow}%`;
      document.documentElement.style.setProperty('--blob-opacity', config.glow / 100);

      // Apply animation
      this.animationToggle.checked = config.animation;
      const container = document.querySelector('.ambient-glow-container');
      if (config.animation) {
        container.classList.remove('no-animation');
      } else {
        container.classList.add('no-animation');
      }
    },

    saveCustomizer() {
      localStorage.setItem('aether_customizer', JSON.stringify(State.customizer));
    }
  };

  // ==========================================
  // CORE DASHBOARD STATS CALCULATOR
  // ==========================================
  function updateDashboardStats() {
    // Stat 1: Tasks completion progress percentage
    const totalTasks = State.tasks.length;
    const completedTasks = State.tasks.filter(t => t.completed).length;
    const taskPercent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
    
    document.getElementById('stats-tasks-progress').textContent = `${taskPercent}%`;

    // Stat 2: Pomodoro minutes focused
    document.getElementById('stats-focus-time').textContent = `${State.pomo.accumulatedFocusMinutes}m`;
    
    // Dynamically update TaskBoard stats as well
    const boardTotal = document.getElementById('task-total-count');
    const boardCompleted = document.getElementById('task-completed-count');
    if (boardTotal && boardCompleted) {
      boardTotal.textContent = totalTasks;
      boardCompleted.textContent = completedTasks;
    }
  }

  function initApp() {
    initClockAndGreetings();
    PomoTimer.init();
    AudioSynth.init();
    TaskBoard.init();
    Notepad.init();
    WeatherSystem.init();
    WorkspaceSetup.init();
    
    updateDashboardStats();
  }

  // Run app setup
  initApp();

});
