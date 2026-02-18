// WakeFlow - Modern Mobile App JavaScript

class WakeFlowApp {
  constructor() {
    this.currentScreen = 'home';
    this.alarms = [];
    this.routines = [];
    this.activeRoutine = null;
    this.activeAlarm = null;
    this.currentTheme = localStorage.getItem('theme') || 'light';
    this.routineStepTimers = {};
    this.alarmSoundInterval = null;
    this.snoozeTimeout = null;
    
    // Motivational quotes
    this.motivationalQuotes = [
      "Every morning is a fresh start.",
      "Today is your opportunity to build the tomorrow you want.",
      "Wake up with determination. Go to bed with satisfaction.",
      "The way you start your day determines how you live your day.",
      "Mornings are for coffee and contemplation.",
      "Each day is a new beginning. Take a deep breath and start again.",
      "Rise up, start fresh, see the bright opportunity in each new day.",
      "Morning is wonderful. Its only drawback is that it comes at such an inconvenient time of day.",
      "The early morning has gold in its mouth.",
      "Every sunrise is an invitation for us to brighten someone's day."
    ];
    
    // Achievements system
    this.achievements = {
      earlyBird: { name: "Early Bird", description: "Wake up before 6 AM for a week", unlocked: false },
      routineMaster: { name: "Routine Master", description: "Complete 7 days of routines", unlocked: false },
      consistentSleeper: { name: "Consistent Sleeper", description: "Maintain regular sleep schedule", unlocked: false },
      morningChampion: { name: "Morning Champion", description: "30 days of successful wake-ups", unlocked: false }
    };
    
    this.init();
  }

  init() {
    this.loadStoredData();
    this.setupEventListeners();
    this.updateTime();
    this.applyTheme();
    this.renderAlarms();
    this.renderRoutines();
    this.renderCalendar();
    this.updateStats();
    
    // Initialize mobile-specific features
    this.initMobileFeatures();
    
    // Update time every second
    setInterval(() => this.updateTime(), 1000);
    
    // Check for alarms every minute
    setInterval(() => this.checkAlarms(), 60000);
    
    // Request notification permissions
    this.requestNotificationPermission();
  }

  initMobileFeatures() {
    // Add mobile-specific event listeners
    this.setupMobileEventListeners();
    
    // Check if running as PWA
    if (window.matchMedia('(display-mode: standalone)').matches) {
      console.log('Running as PWA');
      this.isPWA = true;
    }
    
    // Handle online/offline status
    window.addEventListener('online', () => {
      this.showNotification('Back online', 'success');
    });
    
    window.addEventListener('offline', () => {
      this.showNotification('Offline mode', 'warning');
    });
    
    // Handle visibility change (app going to background)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.appInBackground = true;
      } else {
        this.appInBackground = false;
        this.updateTime(); // Update time when returning to app
      }
    });
    
    // Add touch feedback for mobile
    if ('ontouchstart' in window) {
      document.addEventListener('touchstart', this.addTouchFeedback.bind(this), { passive: true });
    }
  }

  setupMobileEventListeners() {
    // Handle device orientation changes
    window.addEventListener('orientationchange', () => {
      setTimeout(() => {
        this.adjustLayoutForOrientation();
      }, 100); // Small delay for orientation change to complete
    });
    
    // Handle resize events
    window.addEventListener('resize', this.debounce(() => {
      this.adjustLayoutForOrientation();
    }, 250));
    
    // Handle battery level changes for alarm optimization
    if ('getBattery' in navigator) {
      navigator.getBattery().then(battery => {
        this.updateAlarmSettingsForBattery(battery.level);
        
        battery.addEventListener('levelchange', () => {
          this.updateAlarmSettingsForBattery(battery.level);
        });
      });
    }
  }

  addTouchFeedback(event) {
    // Add subtle haptic feedback for touch interactions
    if (navigator.vibrate && event.target.closest('.action-btn, .nav-btn, .setting-btn, .add-btn')) {
      navigator.vibrate(10); // Very short vibration for feedback
    }
  }

  adjustLayoutForOrientation() {
    const isLandscape = window.innerWidth > window.innerHeight;
    const alarmScreen = document.getElementById('alarm-active-screen');
    
    if (alarmScreen && alarmScreen.classList.contains('active')) {
      if (isLandscape) {
        alarmScreen.style.padding = '20px';
      } else {
        alarmScreen.style.padding = '40px 20px';
      }
    }
  }

  updateAlarmSettingsForBattery(level) {
    // Optimize alarm behavior based on battery level
    if (level < 0.2) {
      // Low battery - reduce vibration intensity
      this.lowBatteryMode = true;
      console.log('Low battery mode activated');
    } else {
      this.lowBatteryMode = false;
    }
  }

  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  loadStoredData() {
    const storedAlarms = localStorage.getItem('wakeflow_alarms');
    const storedRoutines = localStorage.getItem('wakeflow_routines');
    
    if (storedAlarms) {
      this.alarms = JSON.parse(storedAlarms);
    } else {
      // Default alarms for everyday use
      this.alarms = [
        {
          id: Date.now(),
          time: '06:30',
          label: 'Wake Up - Work Day',
          enabled: true,
          repeat: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          sound: 'gentle',
          vibration: true,
          gradualVolume: true
        },
        {
          id: Date.now() + 1,
          time: '08:00',
          label: 'Wake Up - Weekend',
          enabled: false,
          repeat: ['Sat', 'Sun'],
          sound: 'nature',
          vibration: true,
          gradualVolume: true
        },
        {
          id: Date.now() + 2,
          time: '22:00',
          label: 'Bedtime Reminder',
          enabled: true,
          repeat: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'],
          sound: 'gentle',
          vibration: false,
          gradualVolume: false
        }
      ];
    }
    
    if (storedRoutines) {
      this.routines = JSON.parse(storedRoutines);
    } else {
      // Practical routine templates
      this.routines = [
        {
          id: Date.now(),
          name: 'Quick Morning (15 min)',
          steps: [
            { id: 1, title: 'Drink Water', duration: 1, reminder: 'Start hydrated', motivation: 'Water kickstarts your metabolism!' },
            { id: 2, title: 'Brush Teeth', duration: 2, reminder: 'Fresh start', motivation: 'Clean teeth, clean mind!' },
            { id: 3, title: 'Get Dressed', duration: 3, reminder: 'Ready for the day', motivation: 'Look good, feel good!' },
            { id: 4, title: 'Quick Breakfast', duration: 5, reminder: 'Fuel up', motivation: 'Breakfast powers your morning!' },
            { id: 5, title: 'Review Schedule', duration: 4, reminder: 'Plan your day', motivation: 'Preparation prevents poor performance!' }
          ],
          enabled: true
        },
        {
          id: Date.now() + 1,
          name: 'Full Morning Routine (45 min)',
          steps: [
            { id: 1, title: 'Wake Up & Stretch', duration: 5, reminder: 'Gentle awakening', motivation: 'Stretching releases tension!' },
            { id: 2, title: 'Drink Water', duration: 2, reminder: 'Hydrate first', motivation: 'Water is life!' },
            { id: 3, title: 'Meditation', duration: 10, reminder: 'Center your mind', motivation: 'Peace within, peace throughout!' },
            { id: 4, title: 'Exercise', duration: 15, reminder: 'Move your body', motivation: 'Movement is medicine!' },
            { id: 5, title: 'Shower', duration: 8, reminder: 'Refresh and cleanse', motivation: 'Wash away yesterday!' },
            { id: 6, title: 'Healthy Breakfast', duration: 5, reminder: 'Nourish yourself', motivation: 'Fuel for success!' }
          ],
          enabled: false
        },
        {
          id: Date.now() + 2,
          name: 'Evening Wind Down (20 min)',
          steps: [
            { id: 1, title: 'Tidy Up', duration: 5, reminder: 'Clear your space', motivation: 'Clean space, clear mind!' },
            { id: 2, title: 'Prepare Tomorrow', duration: 5, reminder: 'Set yourself up for success', motivation: 'Tomorrow starts tonight!' },
            { id: 3, title: 'Journal', duration: 5, reminder: 'Reflect on your day', motivation: 'Writing brings clarity!' },
            { id: 4, title: 'Read or Relax', duration: 5, reminder: 'Wind down peacefully', motivation: 'Rest is productive!' }
          ],
          enabled: false
        }
      ];
    }
  }

  saveData() {
    localStorage.setItem('wakeflow_alarms', JSON.stringify(this.alarms));
    localStorage.setItem('wakeflow_routines', JSON.stringify(this.routines));
  }

  setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => this.switchScreen(btn.dataset.screen));
    });

    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());

    // Quick actions
    document.getElementById('quick-alarm').addEventListener('click', () => this.showQuickAlarmModal());
    document.getElementById('start-routine').addEventListener('click', () => this.startRoutine(this.routines[0]));

    // Test alarm button (for debugging)
    document.getElementById('test-alarm').addEventListener('click', () => this.testAlarm());

    // Add buttons
    document.getElementById('add-alarm').addEventListener('click', () => this.showAlarmModal());
    document.getElementById('add-routine').addEventListener('click', () => this.showRoutineModal());

    // Modals
    this.setupModalListeners();

    // Calendar navigation
    document.getElementById('prev-month').addEventListener('click', () => this.changeMonth(-1));
    document.getElementById('next-month').addEventListener('click', () => this.changeMonth(1));

    // Alarm controls
    document.getElementById('snooze-btn').addEventListener('click', () => this.snoozeAlarm());
    document.getElementById('stop-alarm-btn').addEventListener('click', () => this.stopAlarm());

    // Routine controls
    document.getElementById('pause-routine').addEventListener('click', () => this.pauseRoutine());
    document.getElementById('complete-step').addEventListener('click', () => this.completeCurrentStep());
  }

  setupModalListeners() {
    // Alarm modal
    document.getElementById('close-alarm-modal').addEventListener('click', () => this.closeAlarmModal());
    document.getElementById('cancel-alarm').addEventListener('click', () => this.closeAlarmModal());
    document.getElementById('save-alarm').addEventListener('click', () => this.saveAlarm());

    // Routine modal
    document.getElementById('close-routine-modal').addEventListener('click', () => this.closeRoutineModal());
    document.getElementById('cancel-routine').addEventListener('click', () => this.closeRoutineModal());
    document.getElementById('save-routine').addEventListener('click', () => this.saveRoutine());
    document.getElementById('add-step').addEventListener('click', () => this.addRoutineStep());

    // Repeat days
    document.querySelectorAll('.day-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.classList.toggle('active');
      });
    });
  }

  switchScreen(screenName) {
    // Update navigation (only for main screens)
    if (['home', 'alarms', 'routines', 'calendar', 'stats'].includes(screenName)) {
      document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
      });
      const navBtn = document.querySelector(`[data-screen="${screenName}"]`);
      if (navBtn) navBtn.classList.add('active');
    }

    // Update screens
    document.querySelectorAll('.screen').forEach(screen => {
      screen.classList.remove('active');
    });
    
    // Handle special cases for screen IDs
    let screenId;
    if (screenName === 'alarm-active-screen') {
      screenId = 'alarm-active-screen';
    } else if (screenName === 'active-routine') {
      screenId = 'active-routine-screen';
    } else {
      screenId = `${screenName}-screen`;
    }
    
    const screenElement = document.getElementById(screenId);
    if (screenElement) {
      screenElement.classList.add('active');
    }

    this.currentScreen = screenName;
  }

  updateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      second: '2-digit',
      hour12: true 
    });
    
    const dateString = now.toLocaleDateString('en-US', { 
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    document.getElementById('current-time').textContent = timeString;
    document.getElementById('current-date').textContent = dateString;
    
    // Update next alarm display
    this.updateNextAlarm();
    
    // Update motivational quote every hour
    if (now.getMinutes() === 0 && now.getSeconds() === 0) {
      this.updateMotivationalQuote();
    }
  }

  updateMotivationalQuote() {
    const randomQuote = this.motivationalQuotes[Math.floor(Math.random() * this.motivationalQuotes.length)];
    const quoteElement = document.getElementById('motivational-quote');
    if (quoteElement) {
      quoteElement.innerHTML = `
        <p>"${randomQuote}"</p>
        <span>- Daily Motivation</span>
      `;
    }
  }

  toggleTheme() {
    this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    this.applyTheme();
    localStorage.setItem('theme', this.currentTheme);
  }

  applyTheme() {
    if (this.currentTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }

  updateNextAlarm() {
    const now = new Date();
    const currentTime = now.toTimeString().slice(0, 5);
    const currentDay = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][now.getDay()];
    
    let nextAlarm = null;
    let minDiff = Infinity;
    
    this.alarms.forEach(alarm => {
      if (!alarm.enabled) return;
      
      // Check if alarm is for today or future days
      if (alarm.repeat.length === 0 || alarm.repeat.includes(currentDay)) {
        const [hours, minutes] = alarm.time.split(':');
        const alarmTime = new Date();
        alarmTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        
        // If alarm time has passed today, check next occurrence
        if (alarmTime <= now) {
          if (alarm.repeat.length > 0) {
            // Find next day in repeat cycle
            const dayIndex = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(currentDay);
            let nextDayIndex = (dayIndex + 1) % 7;
            let daysToAdd = 1;
            
            while (!alarm.repeat.includes(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][nextDayIndex]) && daysToAdd < 7) {
              nextDayIndex = (nextDayIndex + 1) % 7;
              daysToAdd++;
            }
            
            alarmTime.setDate(alarmTime.getDate() + daysToAdd);
          } else {
            // One-time alarm has passed
            return;
          }
        }
        
        const diff = alarmTime - now;
        if (diff < minDiff) {
          minDiff = diff;
          nextAlarm = alarm;
        }
      }
    });
    
    if (nextAlarm) {
      const timeUntil = this.formatTimeUntil(minDiff);
      document.getElementById('next-alarm-time').textContent = this.formatTime(nextAlarm.time);
      document.getElementById('next-alarm-label').textContent = `${nextAlarm.label} • ${timeUntil}`;
    } else {
      document.getElementById('next-alarm-time').textContent = 'No alarms set';
      document.getElementById('next-alarm-label').textContent = 'Set an alarm to start your day';
    }
  }

  formatTimeUntil(milliseconds) {
    const hours = Math.floor(milliseconds / (1000 * 60 * 60));
    const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `in ${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `in ${minutes}m`;
    } else {
      return 'soon';
    }
  }

  // Alarm Management
  showAlarmModal(alarm = null) {
    const modal = document.getElementById('alarm-modal');
    modal.classList.add('active');
    
    if (alarm) {
      document.getElementById('alarm-time').value = alarm.time;
      document.getElementById('alarm-label').value = alarm.label;
      document.getElementById('alarm-sound').value = alarm.sound;
      document.getElementById('vibration').checked = alarm.vibration;
      document.getElementById('gradual-volume').checked = alarm.gradualVolume;
      
      // Set repeat days
      document.querySelectorAll('.day-btn').forEach(btn => {
        btn.classList.toggle('active', alarm.repeat.includes(btn.dataset.day));
      });
    } else {
      // Reset form
      document.getElementById('alarm-time').value = '07:00';
      document.getElementById('alarm-label').value = '';
      document.getElementById('alarm-sound').value = 'gentle';
      document.getElementById('vibration').checked = true;
      document.getElementById('gradual-volume').checked = true;
      document.querySelectorAll('.day-btn').forEach(btn => btn.classList.remove('active'));
    }
  }

  closeAlarmModal() {
    document.getElementById('alarm-modal').classList.remove('active');
  }

  saveAlarm() {
    const time = document.getElementById('alarm-time').value;
    const label = document.getElementById('alarm-label').value || 'Alarm';
    const sound = document.getElementById('alarm-sound').value;
    const vibration = document.getElementById('vibration').checked;
    const gradualVolume = document.getElementById('gradual-volume').checked;
    
    const repeatDays = [];
    document.querySelectorAll('.day-btn.active').forEach(btn => {
      repeatDays.push(btn.dataset.day);
    });

    const alarm = {
      id: Date.now(),
      time,
      label,
      sound,
      vibration,
      gradualVolume,
      repeat: repeatDays,
      enabled: true
    };

    this.alarms.push(alarm);
    this.saveData();
    this.renderAlarms();
    this.closeAlarmModal();
    this.showNotification('Alarm saved successfully!');
  }

  renderAlarms() {
    const container = document.getElementById('alarms-list');
    container.innerHTML = '';

    this.alarms.forEach(alarm => {
      const alarmEl = document.createElement('div');
      alarmEl.className = 'alarm-item';
      alarmEl.innerHTML = `
        <div class="alarm-info">
          <div class="alarm-time-display">${this.formatTime(alarm.time)}</div>
          <div class="alarm-label-display">${alarm.label}</div>
          <div class="alarm-repeat">${alarm.repeat.join(', ') || 'Once'}</div>
        </div>
        <button class="alarm-toggle ${alarm.enabled ? 'active' : ''}" data-id="${alarm.id}"></button>
      `;

      alarmEl.querySelector('.alarm-toggle').addEventListener('click', () => {
        alarm.enabled = !alarm.enabled;
        this.saveData();
        this.renderAlarms();
      });

      container.appendChild(alarmEl);
    });
  }

  checkAlarms() {
    const now = new Date();
    const currentTime = now.toTimeString().slice(0, 5);
    const currentDay = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][now.getDay()];
    const currentSeconds = now.getSeconds();

    this.alarms.forEach(alarm => {
      if (alarm.enabled && alarm.time === currentTime && currentSeconds === 0 && 
          (alarm.repeat.length === 0 || alarm.repeat.includes(currentDay))) {
        this.triggerAlarm(alarm);
      }
    });
  }

  triggerAlarm(alarm) {
    this.activeAlarm = alarm;
    this.switchScreen('alarm-active-screen');
    document.getElementById('active-alarm-time').textContent = this.formatTime(alarm.time);
    document.getElementById('active-alarm-label').textContent = alarm.label;

    // Enhanced vibration patterns for mobile
    if (alarm.vibration && navigator.vibrate) {
      // Different vibration patterns for different alarm types
      let vibrationPattern;
      switch(alarm.sound) {
        case 'gentle':
          vibrationPattern = [200, 100, 200, 100, 200]; // Gentle pulses
          break;
        case 'classic':
          vibrationPattern = [500, 200, 500, 200, 500]; // Classic alarm pulses
          break;
        case 'nature':
          vibrationPattern = [100, 50, 100, 50, 100, 50, 100]; // Nature-like pulses
          break;
        case 'digital':
          vibrationPattern = [300, 100, 300]; // Digital beeps
          break;
        default:
          vibrationPattern = [200, 100, 200, 100, 200];
      }
      
      // Start continuous vibration pattern
      this.vibrationInterval = setInterval(() => {
        navigator.vibrate(vibrationPattern);
      }, 3000); // Repeat every 3 seconds
      
      // Initial vibration
      navigator.vibrate(vibrationPattern);
    }

    // Sound
    this.playAlarmSound(alarm.sound);

    // Show notification with mobile-specific options
    this.showNotification(`Alarm: ${alarm.label}`, { 
      requireInteraction: true,
      icon: '/icon-192.png',
      badge: '/icon-72.png',
      tag: 'wakeflow-alarm',
      renotify: true,
      silent: false
    });
    
    // Add vibrating class to alarm screen
    document.getElementById('alarm-active-screen').classList.add('vibrating');
    
    // Prevent screen from turning off on mobile
    this.keepScreenAwake();
  }

  keepScreenAwake() {
    // Prevent screen from turning off during alarm
    if ('wakeLock' in navigator) {
      navigator.wakeLock.request('screen').then(lock => {
        this.wakeLock = lock;
        console.log('Screen wake lock acquired');
      }).catch(err => {
        console.log('Wake lock failed:', err);
      });
    }
  }

  playAlarmSound(soundType) {
    // Create audio context for alarm sounds
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Different sounds for different alarm types - optimized for mobile speakers
      switch(soundType) {
        case 'gentle':
          oscillator.frequency.value = 800;
          gainNode.gain.value = 0.15; // Slightly louder for mobile
          break;
        case 'classic':
          oscillator.frequency.value = 1000;
          gainNode.gain.value = 0.25;
          break;
        case 'nature':
          oscillator.frequency.value = 600;
          gainNode.gain.value = 0.2;
          break;
        case 'digital':
          oscillator.frequency.value = 1200;
          gainNode.gain.value = 0.3;
          break;
        default:
          oscillator.frequency.value = 800;
          gainNode.gain.value = 0.15;
      }
      
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.5);
      
      // Repeat sound with mobile-optimized intervals
      this.alarmSoundInterval = setInterval(() => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.frequency.value = oscillator.frequency.value;
        gain.gain.value = gainNode.gain.value;
        osc.start();
        osc.stop(audioContext.currentTime + 0.5);
      }, 1500); // Slightly longer interval for mobile
      
    } catch (error) {
      console.log('Audio not supported, using fallback');
      // Fallback: use system beep with mobile vibration
      this.playMobileBeep();
    }
  }

  playMobileBeep() {
    // Mobile-optimized beep using Web Audio API
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 1000;
      gainNode.gain.value = 0.3;
      
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.2);
      
      // Create beep pattern
      this.alarmSoundInterval = setInterval(() => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.frequency.value = 1000;
        gain.gain.value = 0.3;
        osc.start();
        osc.stop(audioContext.currentTime + 0.2);
      }, 1000);
    } catch (error) {
      // Final fallback - try HTML5 audio
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT');
      audio.play().catch(() => {});
    }
  }

  snoozeAlarm() {
    if (this.activeAlarm) {
      // Clear alarm sound
      this.stopAlarmSound();
      
      // Remove vibration effect
      document.getElementById('alarm-active-screen').classList.remove('vibrating');
      
      this.showNotification('Alarm snoozed for 5 minutes');
      
      // Store the alarm and go back to home
      const snoozedAlarm = this.activeAlarm;
      this.activeAlarm = null;
      this.switchScreen('home');
      
      // Set snooze timer
      this.snoozeTimeout = setTimeout(() => {
        this.triggerAlarm(snoozedAlarm);
      }, 5 * 60 * 1000); // 5 minutes
    }
  }

  stopAlarm() {
    // Clear alarm sound
    this.stopAlarmSound();
    
    // Clear vibration intervals
    if (this.vibrationInterval) {
      clearInterval(this.vibrationInterval);
      this.vibrationInterval = null;
    }
    
    // Stop vibration
    if (navigator.vibrate) {
      navigator.vibrate(0); // Stop any ongoing vibration
    }
    
    // Release wake lock
    if (this.wakeLock) {
      this.wakeLock.release();
      this.wakeLock = null;
      console.log('Screen wake lock released');
    }
    
    // Clear snooze timeout if exists
    if (this.snoozeTimeout) {
      clearTimeout(this.snoozeTimeout);
      this.snoozeTimeout = null;
    }
    
    // Remove vibration effect
    document.getElementById('alarm-active-screen').classList.remove('vibrating');
    
    this.activeAlarm = null;
    this.switchScreen('home');
    
    // Start routine if available
    if (this.routines.length > 0 && this.routines[0].enabled) {
      setTimeout(() => {
        this.startRoutine(this.routines[0]);
      }, 1000);
    }
  }

  stopAlarmSound() {
    if (this.alarmSoundInterval) {
      clearInterval(this.alarmSoundInterval);
      this.alarmSoundInterval = null;
    }
  }

  // Routine Management
  showRoutineModal() {
    const modal = document.getElementById('routine-modal');
    modal.classList.add('active');
    document.getElementById('routine-steps-list').innerHTML = '';
  }

  closeRoutineModal() {
    document.getElementById('routine-modal').classList.remove('active');
  }

  addRoutineStep() {
    const stepsList = document.getElementById('routine-steps-list');
    const stepId = Date.now();
    
    const stepEl = document.createElement('div');
    stepEl.className = 'step-item';
    stepEl.innerHTML = `
      <input type="text" placeholder="Step name" data-step-id="${stepId}" data-field="title">
      <input type="number" placeholder="Duration (min)" min="1" data-step-id="${stepId}" data-field="duration" style="width: 80px;">
      <button class="step-remove" data-step-id="${stepId}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    `;
    
    stepEl.querySelector('.step-remove').addEventListener('click', () => {
      stepEl.remove();
    });
    
    stepsList.appendChild(stepEl);
  }

  saveRoutine() {
    const name = document.getElementById('routine-name').value || 'New Routine';
    const steps = [];
    
    document.querySelectorAll('#routine-steps-list .step-item').forEach(stepEl => {
      const title = stepEl.querySelector('[data-field="title"]').value;
      const duration = parseInt(stepEl.querySelector('[data-field="duration"]').value) || 5;
      
      if (title) {
        steps.push({
          id: Date.now() + Math.random(),
          title,
          duration,
          reminder: '',
          motivation: ''
        });
      }
    });

    if (steps.length === 0) {
      this.showNotification('Please add at least one step', 'error');
      return;
    }

    const routine = {
      id: Date.now(),
      name,
      steps,
      enabled: true
    };

    this.routines.push(routine);
    this.saveData();
    this.renderRoutines();
    this.closeRoutineModal();
    this.showNotification('Routine saved successfully!');
  }

  renderRoutines() {
    const container = document.getElementById('routines-list');
    container.innerHTML = '';

    this.routines.forEach(routine => {
      const routineEl = document.createElement('div');
      routineEl.className = 'routine-item';
      routineEl.innerHTML = `
        <div class="routine-info">
          <div class="routine-name">${routine.name}</div>
          <div class="routine-description">${routine.steps.length} steps • ${this.getTotalDuration(routine)} min</div>
        </div>
        <button class="routine-toggle ${routine.enabled ? 'active' : ''}" data-id="${routine.id}"></button>
      `;

      routineEl.querySelector('.routine-toggle').addEventListener('click', () => {
        routine.enabled = !routine.enabled;
        this.saveData();
        this.renderRoutines();
      });

      routineEl.addEventListener('click', (e) => {
        if (!e.target.classList.contains('routine-toggle')) {
          this.startRoutine(routine);
        }
      });

      container.appendChild(routineEl);
    });
  }

  getTotalDuration(routine) {
    return routine.steps.reduce((total, step) => total + step.duration, 0);
  }

  startRoutine(routine) {
    this.activeRoutine = {
      ...routine,
      currentStepIndex: 0,
      completedSteps: [],
      isPaused: false,
      stepStartTime: Date.now()
    };

    this.switchScreen('active-routine');
    this.renderActiveRoutine();
    this.startCurrentStepTimer();
  }

  renderActiveRoutine() {
    if (!this.activeRoutine) return;

    document.getElementById('active-routine-name').textContent = this.activeRoutine.name;
    
    const progress = (this.activeRoutine.completedSteps.length / this.activeRoutine.steps.length) * 100;
    document.getElementById('routine-progress-bar').style.width = `${progress}%`;
    document.getElementById('routine-progress-text').textContent = `${Math.round(progress)}%`;

    const container = document.getElementById('active-routine-steps');
    container.innerHTML = '';

    this.activeRoutine.steps.forEach((step, index) => {
      const stepEl = document.createElement('div');
      
      if (index < this.activeRoutine.currentStepIndex) {
        stepEl.className = 'completed-step';
        stepEl.innerHTML = `
          <div class="step-header">
            <div class="step-title">✓ ${step.title}</div>
            <div class="step-timer">${step.duration} min</div>
          </div>
        `;
      } else if (index === this.activeRoutine.currentStepIndex) {
        stepEl.className = 'active-step';
        const remainingTime = this.getStepRemainingTime(step);
        stepEl.innerHTML = `
          <div class="step-header">
            <div class="step-title">${step.title}</div>
            <div class="step-timer" id="step-timer">${remainingTime}</div>
          </div>
          <div class="step-description">${step.reminder || 'Take your time and focus'}</div>
          <div class="step-motivation">${step.motivation || 'You\'re doing great!'}</div>
        `;
      } else {
        stepEl.className = 'completed-step';
        stepEl.style.opacity = '0.3';
        stepEl.innerHTML = `
          <div class="step-header">
            <div class="step-title">${step.title}</div>
            <div class="step-timer">${step.duration} min</div>
          </div>
        `;
      }

      container.appendChild(stepEl);
    });
  }

  startCurrentStepTimer() {
    if (!this.activeRoutine || this.activeRoutine.isPaused) return;

    const currentStep = this.activeRoutine.steps[this.activeRoutine.currentStepIndex];
    const stepId = `step-${currentStep.id}`;
    
    // Clear existing timer for this step
    if (this.routineStepTimers[stepId]) {
      clearInterval(this.routineStepTimers[stepId]);
    }

    this.routineStepTimers[stepId] = setInterval(() => {
      this.renderActiveRoutine();
    }, 1000);
  }

  getStepRemainingTime(step) {
    const elapsed = (Date.now() - this.activeRoutine.stepStartTime) / 1000;
    const remaining = Math.max(0, (step.duration * 60) - elapsed);
    
    const minutes = Math.floor(remaining / 60);
    const seconds = Math.floor(remaining % 60);
    
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  completeCurrentStep() {
    if (!this.activeRoutine) return;

    const currentStep = this.activeRoutine.steps[this.activeRoutine.currentStepIndex];
    this.activeRoutine.completedSteps.push(currentStep);
    
    // Clear timer for completed step
    const stepId = `step-${currentStep.id}`;
    if (this.routineStepTimers[stepId]) {
      clearInterval(this.routineStepTimers[stepId]);
      delete this.routineStepTimers[stepId];
    }

    if (this.activeRoutine.currentStepIndex < this.activeRoutine.steps.length - 1) {
      this.activeRoutine.currentStepIndex++;
      this.activeRoutine.stepStartTime = Date.now();
      this.renderActiveRoutine();
      this.startCurrentStepTimer();
      
      this.showNotification(`Completed: ${currentStep.title}`);
    } else {
      this.completeRoutine();
    }
  }

  pauseRoutine() {
    if (!this.activeRoutine) return;

    this.activeRoutine.isPaused = !this.activeRoutine.isPaused;
    const pauseBtn = document.getElementById('pause-routine');
    
    if (this.activeRoutine.isPaused) {
      pauseBtn.textContent = 'Resume';
      // Clear all timers
      Object.keys(this.routineStepTimers).forEach(timerId => {
        clearInterval(this.routineStepTimers[timerId]);
      });
    } else {
      pauseBtn.textContent = 'Pause';
      this.activeRoutine.stepStartTime = Date.now();
      this.startCurrentStepTimer();
    }
  }

  completeRoutine() {
    if (!this.activeRoutine) return;

    // Clear all timers
    Object.keys(this.routineStepTimers).forEach(timerId => {
      clearInterval(this.routineStepTimers[timerId]);
    });

    this.showNotification('🎉 Routine completed! Great job!', 'success');
    this.updateStats();
    
    setTimeout(() => {
      this.activeRoutine = null;
      this.switchScreen('home');
    }, 2000);
  }

  // Calendar
  renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    document.getElementById('current-month').textContent = 
      now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = now.getDate();

    grid.innerHTML = '';

    // Day headers
    const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayHeaders.forEach(day => {
      const headerEl = document.createElement('div');
      headerEl.className = 'calendar-day';
      headerEl.textContent = day;
      headerEl.style.fontWeight = '600';
      headerEl.style.fontSize = '12px';
      grid.appendChild(headerEl);
    });

    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      const emptyEl = document.createElement('div');
      grid.appendChild(emptyEl);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dayEl = document.createElement('div');
      dayEl.className = 'calendar-day';
      dayEl.textContent = day;
      
      if (day === today) {
        dayEl.classList.add('today');
      }
      
      // Add some sample events
      if (day === 15 || day === 20) {
        dayEl.classList.add('has-event');
      }
      
      grid.appendChild(dayEl);
    }
  }

  changeMonth(direction) {
    // This would typically update the calendar display
    // For simplicity, just re-render current month
    this.renderCalendar();
  }

  // Statistics
  updateStats() {
    // Sample stats - in real app would calculate from actual data
    document.getElementById('wake-consistency').textContent = '85%';
    document.getElementById('routine-progress').textContent = '3/5';
    document.getElementById('productivity-score').textContent = '92';
  }

  // Quick Alarm
  showQuickAlarmModal() {
    const time = prompt('Set quick alarm (e.g., 7:30 AM):');
    if (time) {
      const alarm = {
        id: Date.now(),
        time: this.parseTime(time),
        label: 'Quick Alarm',
        enabled: true,
        repeat: [],
        sound: 'gentle',
        vibration: true,
        gradualVolume: true
      };
      
      this.alarms.push(alarm);
      this.saveData();
      this.renderAlarms();
      this.showNotification('Quick alarm set!');
    }
  }

  // Test Alarm
  testAlarm() {
    const testAlarm = {
      id: Date.now(),
      time: '12:00',
      label: 'Test Alarm',
      enabled: true,
      repeat: [],
      sound: 'gentle',
      vibration: true,
      gradualVolume: true
    };
    
    this.showNotification('Testing alarm...', { requireInteraction: false });
    setTimeout(() => {
      this.triggerAlarm(testAlarm);
    }, 1000);
  }

  // Backup and Restore
  exportData() {
    const data = {
      alarms: this.alarms,
      routines: this.routines,
      achievements: this.achievements,
      theme: this.currentTheme,
      exportDate: new Date().toISOString(),
      version: '1.0'
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `wakeflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    this.showNotification('Data exported successfully!', 'success');
  }

  importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        
        // Validate data structure
        if (data.alarms && data.routines) {
          if (confirm('This will replace all your current alarms and routines. Continue?')) {
            this.alarms = data.alarms || [];
            this.routines = data.routines || [];
            this.achievements = data.achievements || this.achievements;
            
            if (data.theme) {
              this.currentTheme = data.theme;
              this.applyTheme();
            }
            
            this.saveData();
            this.renderAlarms();
            this.renderRoutines();
            this.updateStats();
            
            this.showNotification('Data imported successfully!', 'success');
          }
        } else {
          this.showNotification('Invalid backup file', 'error');
        }
      } catch (error) {
        this.showNotification('Error importing data', 'error');
        console.error('Import error:', error);
      }
    };
    
    reader.readAsText(file);
  }
  formatTime(time) {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  }

  parseTime(timeString) {
    // Simple time parsing - would need more robust implementation
    const match = timeString.match(/(\d{1,2}):?(\d{0,2})\s*(AM|PM)?/i);
    if (match) {
      let hours = parseInt(match[1]);
      const minutes = match[2] ? parseInt(match[2]) : 0;
      const period = match[3]?.toUpperCase();
      
      if (period === 'PM' && hours < 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;
      
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }
    
    return '07:00';
  }

  showNotification(message, options = {}) {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('WakeFlow', {
        body: message,
        icon: 'icon-192.png',
        ...options
      });
    } else {
      // Fallback to console or in-app notification
      console.log('Notification:', message);
    }
  }

  requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
  new WakeFlowApp();
});

// Service Worker for PWA functionality
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(console.error);
}
