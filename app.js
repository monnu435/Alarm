document.addEventListener('DOMContentLoaded', () => {
    // -----------------------------------------
    // 1. DOM Elements & State Setup
    // -----------------------------------------
    
    // Tab Elements
    const navItems = document.querySelectorAll('.nav-item');
    const tabContents = document.querySelectorAll('.tab-content');
    
    // Clock Elements
    const digitalClock = document.getElementById('main-digital-clock');
    const dateDisplay = document.getElementById('main-date-display');
    const miniDateDisplay = document.querySelector('.current-mini-date');
    
    // Alarm Elements
    const btnAddAlarm = document.getElementById('btn-add-alarm');
    const alarmModal = document.getElementById('alarm-modal');
    const btnCloseAlarmModal = document.getElementById('btn-close-alarm-modal');
    const btnCancelAlarm = document.getElementById('btn-cancel-alarm');
    const btnSaveAlarm = document.getElementById('btn-save-alarm');
    const alarmsContainer = document.getElementById('alarms-container');
    
    // Alarm Form inputs
    const alarmTimeInput = document.getElementById('alarm-time-input');
    const alarmLabelInput = document.getElementById('alarm-label-input');
    const weekdayBtns = document.querySelectorAll('.weekday-btn');
    const alarmSnoozeToggle = document.getElementById('alarm-snooze-toggle');
    
    // Alarm Ring Overlay Elements
    const alarmTriggerOverlay = document.getElementById('alarm-trigger-overlay');
    const ringOverlayTime = document.getElementById('ring-overlay-time');
    const ringOverlayLabel = document.getElementById('ring-overlay-label');
    const btnRingSnooze = document.getElementById('btn-ring-snooze');
    const btnRingDismiss = document.getElementById('btn-ring-dismiss');
    
    // Timer Elements
    const timerText = document.getElementById('timer-text');
    const timerStatusLabel = document.getElementById('timer-status-label');
    const timerSetup = document.getElementById('timer-setup');
    const timerProgress = document.querySelector('.timer-progress');
    const timerInputHours = document.getElementById('timer-input-hours');
    const timerInputMinutes = document.getElementById('timer-input-minutes');
    const timerInputSeconds = document.getElementById('timer-input-seconds');
    const timerPresets = document.querySelectorAll('.btn-preset');
    const btnTimerStart = document.getElementById('btn-timer-start');
    const btnTimerPause = document.getElementById('btn-timer-pause');
    const btnTimerReset = document.getElementById('btn-timer-reset');
    
    // Stopwatch Elements
    const swTimeDisplay = document.getElementById('sw-time');
    const btnSwStart = document.getElementById('btn-sw-start');
    const btnSwPause = document.getElementById('btn-sw-pause');
    const btnSwLap = document.getElementById('btn-sw-lap');
    const btnSwReset = document.getElementById('btn-sw-reset');
    const swLapList = document.getElementById('sw-lap-list');

    // State Variables
    let alarms = JSON.parse(localStorage.getItem('win_alarms')) || [];
    let editingAlarmId = null;
    let selectedDays = [];
    
    // Active Ringing Alarm state
    let activeRingingAlarm = null;
    let audioCtx = null;
    let alarmSoundInterval = null;
    
    // Timer state
    let timerInterval = null;
    let timerTotalSeconds = 0;
    let timerRemainingSeconds = 0;
    let isTimerPaused = false;
    
    // Stopwatch state
    let swInterval = null;
    let swStartTime = 0;
    let swElapsedTime = 0;
    let swLaps = [];
    let swLastLapTime = 0;

    // -----------------------------------------
    // 2. Navigation & Utility Functions
    // -----------------------------------------
    
    // Switch Tabs
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetTab = item.getAttribute('data-tab');
            
            navItems.forEach(nav => nav.classList.remove('active'));
            tabContents.forEach(tab => tab.classList.remove('active'));
            
            item.classList.add('active');
            document.getElementById(`tab-${targetTab}`).classList.add('active');
        });
    });

    // Format numbers with leading zero
    const formatZero = (num) => String(num).padStart(2, '0');

    // -----------------------------------------
    // 3. Realtime Clock Module
    // -----------------------------------------
    
    function updateClock() {
        const now = new Date();
        
        // Digital clock time
        const hours = formatZero(now.getHours());
        const minutes = formatZero(now.getMinutes());
        const seconds = formatZero(now.getSeconds());
        digitalClock.textContent = `${hours}:${minutes}:${seconds}`;
        
        // Full Date representation
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const date = now.getDate();
        const daysOfWeek = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
        const dayName = daysOfWeek[now.getDay()];
        
        dateDisplay.textContent = `${year}년 ${month}월 ${date}일 ${dayName}`;
        miniDateDisplay.textContent = `${year}-${formatZero(month)}-${formatZero(date)}`;
        
        // Check Alarms every second
        checkAlarms(now);
    }
    
    setInterval(updateClock, 1000);
    updateClock(); // Initial run

    // -----------------------------------------
    // 4. Web Audio API Alarm Sound Synthesizer
    // -----------------------------------------
    
    function startAlarmSound() {
        if (audioCtx) return;
        
        // Create audio context
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        
        let beat = 0;
        // Alarm sound loop (Elegant Windows-like synthesized alert melody)
        alarmSoundInterval = setInterval(() => {
            if (!audioCtx) return;
            
            // Resume context if suspended (browser security autoplay policies)
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            const playNote = (freq, startTime, duration, volume = 0.25) => {
                const osc = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();
                
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, startTime);
                
                // Volume envelope to avoid clicking sounds and make it sound elegant
                gainNode.gain.setValueAtTime(0, startTime);
                gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.05);
                gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
                
                osc.connect(gainNode);
                gainNode.connect(audioCtx.destination);
                
                osc.start(startTime);
                osc.stop(startTime + duration);
            };

            const now = audioCtx.currentTime;
            
            // Clean chime chime beat
            if (beat % 2 === 0) {
                // Harmonic Chime (Chord C Major 9)
                playNote(523.25, now, 0.4, 0.15); // C5
                playNote(659.25, now + 0.08, 0.4, 0.15); // E5
                playNote(783.99, now + 0.16, 0.4, 0.15); // G5
                playNote(1046.50, now + 0.24, 0.6, 0.2); // C6
            } else {
                // Secondary response chime
                playNote(587.33, now, 0.4, 0.15); // D5
                playNote(698.46, now + 0.08, 0.4, 0.15); // F5
                playNote(880.00, now + 0.16, 0.4, 0.15); // A5
                playNote(1174.66, now + 0.24, 0.6, 0.2); // D6
            }
            
            beat++;
        }, 1200);
    }
    
    function stopAlarmSound() {
        if (alarmSoundInterval) {
            clearInterval(alarmSoundInterval);
            alarmSoundInterval = null;
        }
        if (audioCtx) {
            audioCtx.close();
            audioCtx = null;
        }
    }

    // -----------------------------------------
    // 5. Alarm Module Logic
    // -----------------------------------------
    
    // Render Alarms
    function renderAlarms() {
        alarmsContainer.innerHTML = '';
        
        if (alarms.length === 0) {
            alarmsContainer.innerHTML = `
                <div class="empty-state">
                    <i data-lucide="bell-off"></i>
                    <p>등록된 알람이 없습니다.</p>
                </div>
            `;
            lucide.createIcons();
            return;
        }
        
        // Sort alarms chronologically
        alarms.sort((a, b) => a.time.localeCompare(b.time));
        
        alarms.forEach(alarm => {
            const [hours, minutes] = alarm.time.split(':');
            const hourNum = parseInt(hours);
            const ampm = hourNum >= 12 ? '오후' : '오전';
            const displayHour = hourNum % 12 === 0 ? 12 : hourNum % 12;
            const displayTime = `${formatZero(displayHour)}:${minutes}`;
            
            // Format days display
            let daysLabel = '한 번만';
            if (alarm.days.length === 7) {
                daysLabel = '매일';
            } else if (alarm.days.length > 0) {
                const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
                daysLabel = '매주 (' + alarm.days.map(d => dayNames[d]).join(', ') + ')';
            }
            
            const alarmCard = document.createElement('div');
            alarmCard.className = `alarm-card ${alarm.active ? '' : 'inactive'}`;
            alarmCard.dataset.id = alarm.id;
            
            alarmCard.innerHTML = `
                <div class="alarm-time-info">
                    <div class="alarm-time-row">
                        <span class="alarm-ampm">${ampm}</span>
                        <span class="alarm-time">${displayTime}</span>
                    </div>
                    <span class="alarm-label">${alarm.label || '알람'}</span>
                    <span class="alarm-repeat">${daysLabel}</span>
                </div>
                <div class="alarm-controls">
                    <label class="win-switch">
                        <input type="checkbox" class="alarm-toggle" ${alarm.active ? 'checked' : ''}>
                        <span class="win-slider"></span>
                    </label>
                    <button class="btn-delete-alarm" aria-label="Delete Alarm">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            `;
            
            // Setup card interactions
            // Toggle active state
            const toggle = alarmCard.querySelector('.alarm-toggle');
            toggle.addEventListener('change', (e) => {
                alarm.active = e.target.checked;
                saveAlarms();
            });
            
            // Click to Edit
            alarmCard.addEventListener('click', (e) => {
                // Avoid triggers when clicking delete btn or toggle switch
                if (e.target.closest('.btn-delete-alarm') || e.target.closest('.win-switch')) {
                    return;
                }
                openAlarmModal(alarm);
            });
            
            // Delete action
            const deleteBtn = alarmCard.querySelector('.btn-delete-alarm');
            deleteBtn.addEventListener('click', () => {
                deleteAlarm(alarm.id);
            });
            
            alarmsContainer.appendChild(alarmCard);
        });
        
        lucide.createIcons();
    }
    
    function saveAlarms() {
        localStorage.setItem('win_alarms', JSON.stringify(alarms));
        renderAlarms();
    }
    
    function deleteAlarm(id) {
        alarms = alarms.filter(a => a.id !== id);
        saveAlarms();
    }
    
    // Modal controls
    function openAlarmModal(alarm = null) {
        if (alarm) {
            // Edit mode
            editingAlarmId = alarm.id;
            document.getElementById('modal-title').textContent = '알람 편집';
            alarmTimeInput.value = alarm.time;
            alarmLabelInput.value = alarm.label;
            alarmSnoozeToggle.checked = alarm.snooze;
            selectedDays = [...alarm.days];
        } else {
            // New alarm mode
            editingAlarmId = null;
            document.getElementById('modal-title').textContent = '새 알람 추가';
            
            // Set current time as default
            const now = new Date();
            alarmTimeInput.value = `${formatZero(now.getHours())}:${formatZero(now.getMinutes())}`;
            alarmLabelInput.value = '알람';
            alarmSnoozeToggle.checked = true;
            selectedDays = [];
        }
        
        // Reset and apply selected days visual
        weekdayBtns.forEach(btn => {
            const dayVal = parseInt(btn.dataset.day);
            if (selectedDays.includes(dayVal)) {
                btn.classList.add('selected');
            } else {
                btn.classList.remove('selected');
            }
        });
        
        alarmModal.classList.add('active');
    }
    
    function closeAlarmModal() {
        alarmModal.classList.remove('active');
        editingAlarmId = null;
    }
    
    // Weekday multi-selector
    weekdayBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const dayVal = parseInt(btn.dataset.day);
            if (selectedDays.includes(dayVal)) {
                selectedDays = selectedDays.filter(d => d !== dayVal);
                btn.classList.remove('selected');
            } else {
                selectedDays.push(dayVal);
                btn.classList.add('selected');
            }
        });
    });
    
    btnAddAlarm.addEventListener('click', () => openAlarmModal());
    btnCloseAlarmModal.addEventListener('click', closeAlarmModal);
    btnCancelAlarm.addEventListener('click', closeAlarmModal);
    
    // Save Alarm
    btnSaveAlarm.addEventListener('click', () => {
        const timeVal = alarmTimeInput.value;
        const labelVal = alarmLabelInput.value.trim() || '알람';
        const snoozeVal = alarmSnoozeToggle.checked;
        
        if (!timeVal) return;
        
        if (editingAlarmId) {
            // Update
            const idx = alarms.findIndex(a => a.id === editingAlarmId);
            if (idx !== -1) {
                alarms[idx] = {
                    ...alarms[idx],
                    time: timeVal,
                    label: labelVal,
                    days: selectedDays,
                    snooze: snoozeVal,
                    active: true // reactivate updated alarm
                };
            }
        } else {
            // Add New
            const newAlarm = {
                id: Date.now().toString(),
                time: timeVal,
                label: labelVal,
                days: selectedDays,
                snooze: snoozeVal,
                active: true
            };
            alarms.push(newAlarm);
        }
        
        saveAlarms();
        closeAlarmModal();
    });
    
    // Check alarms loop
    function checkAlarms(now) {
        // Only run check at the beginning of a second (seconds = 0)
        if (now.getSeconds() !== 0) return;
        
        const currentHourMin = `${formatZero(now.getHours())}:${formatZero(now.getMinutes())}`;
        const currentDay = now.getDay();
        
        alarms.forEach(alarm => {
            if (!alarm.active) return;
            
            // Check time match
            if (alarm.time === currentHourMin) {
                // Check day match (if repeating)
                if (alarm.days.length === 0 || alarm.days.includes(currentDay)) {
                    triggerAlarm(alarm);
                }
            }
        });
    }
    
    // Trigger Alarm Ringing
    function triggerAlarm(alarm) {
        activeRingingAlarm = alarm;
        
        // Show trigger overlay
        ringOverlayTime.textContent = alarm.time;
        ringOverlayLabel.textContent = alarm.label || '알람이 울리는 중...';
        
        // Show/hide snooze button based on alarm config
        if (alarm.snooze) {
            btnRingSnooze.style.display = 'flex';
        } else {
            btnRingSnooze.style.display = 'none';
        }
        
        alarmTriggerOverlay.classList.add('active');
        
        // Trigger Audio Chime
        startAlarmSound();
        
        // Trigger Browser System Notification if permission granted
        if (Notification.permission === 'granted') {
            new Notification(`Windows Alarm: ${alarm.label || '알람'}`, {
                body: `${alarm.time} 알람 시간입니다!`,
                icon: 'https://unpkg.com/lucide-static@latest/icons/clock.png'
            });
        }
    }
    
    // Snooze Alarm (postpone for 5 minutes)
    btnRingSnooze.addEventListener('click', () => {
        if (!activeRingingAlarm) return;
        
        stopAlarmSound();
        alarmTriggerOverlay.classList.remove('active');
        
        // Calculate snooze time (5 minutes from now)
        const now = new Date();
        const snoozeDate = new Date(now.getTime() + 5 * 60 * 1000);
        const snoozeTime = `${formatZero(snoozeDate.getHours())}:${formatZero(snoozeDate.getMinutes())}`;
        
        // Create an ephemeral active alarm for snooze
        const snoozeAlarm = {
            id: 'snooze_' + Date.now(),
            time: snoozeTime,
            label: `[스누즈] ${activeRingingAlarm.label}`,
            days: [], // Trigger once
            snooze: true,
            active: true
        };
        
        alarms.push(snoozeAlarm);
        
        // Turn off normal alarm if it's one-shot, to prevent redundant fires
        if (activeRingingAlarm.days.length === 0) {
            const idx = alarms.findIndex(a => a.id === activeRingingAlarm.id);
            if (idx !== -1) {
                alarms[idx].active = false;
            }
        }
        
        saveAlarms();
        activeRingingAlarm = null;
        
        alert('알람이 5분 뒤로 미뤄졌습니다.');
    });
    
    // Dismiss Alarm
    btnRingDismiss.addEventListener('click', () => {
        if (!activeRingingAlarm) return;
        
        stopAlarmSound();
        alarmTriggerOverlay.classList.remove('active');
        
        // Turn off if one-shot alarm
        if (activeRingingAlarm.days.length === 0) {
            const idx = alarms.findIndex(a => a.id === activeRingingAlarm.id);
            if (idx !== -1) {
                alarms[idx].active = false;
            }
            saveAlarms();
        }
        
        // If it was an ephemeral snooze alarm, clean it up
        if (activeRingingAlarm.id.startsWith('snooze_')) {
            alarms = alarms.filter(a => a.id !== activeRingingAlarm.id);
            saveAlarms();
        }
        
        activeRingingAlarm = null;
    });

    // Request Notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }

    // -----------------------------------------
    // 6. Timer Module Logic
    // -----------------------------------------
    
    // Update Timer SVG Progress Circle
    function updateTimerCircle(percent) {
        // total dasharray is 565.48 (r=90, 2*pi*r)
        const offset = 565.48 - (565.48 * percent);
        timerProgress.style.strokeDashoffset = offset;
    }
    
    function updateTimerDisplay() {
        const hours = Math.floor(timerRemainingSeconds / 3600);
        const minutes = Math.floor((timerRemainingSeconds % 3600) / 60);
        const seconds = timerRemainingSeconds % 60;
        
        let timeStr = '';
        if (hours > 0) {
            timeStr = `${formatZero(hours)}:${formatZero(minutes)}:${formatZero(seconds)}`;
        } else {
            timeStr = `${formatZero(minutes)}:${formatZero(seconds)}`;
        }
        
        timerText.textContent = timeStr;
        
        // Circle percentage update
        const percent = timerTotalSeconds > 0 ? timerRemainingSeconds / timerTotalSeconds : 0;
        updateTimerCircle(percent);
    }
    
    function startTimer() {
        if (timerInterval) return;
        
        if (!isTimerPaused) {
            // Get inputs
            const h = parseInt(timerInputHours.value) || 0;
            const m = parseInt(timerInputMinutes.value) || 0;
            const s = parseInt(timerInputSeconds.value) || 0;
            
            timerTotalSeconds = h * 3600 + m * 60 + s;
            timerRemainingSeconds = timerTotalSeconds;
            
            if (timerTotalSeconds <= 0) {
                alert('타이머 시간을 설정해 주세요.');
                return;
            }
        }
        
        // Hide inputs and presets, show status
        timerSetup.style.display = 'none';
        timerStatusLabel.textContent = '타이머 동작 중...';
        timerProgress.style.stroke = 'var(--accent-color)';
        
        // Toggle buttons
        btnTimerStart.style.display = 'none';
        btnTimerPause.style.display = 'inline-flex';
        btnTimerReset.removeAttribute('disabled');
        
        isTimerPaused = false;
        
        // Start Interval
        timerInterval = setInterval(() => {
            timerRemainingSeconds--;
            updateTimerDisplay();
            
            if (timerRemainingSeconds <= 0) {
                timerFinished();
            }
        }, 1000);
        
        updateTimerDisplay();
    }
    
    function pauseTimer() {
        if (!timerInterval) return;
        
        clearInterval(timerInterval);
        timerInterval = null;
        isTimerPaused = true;
        
        timerStatusLabel.textContent = '일시정지됨';
        btnTimerStart.style.display = 'inline-flex';
        btnTimerPause.style.display = 'none';
    }
    
    function resetTimer() {
        clearInterval(timerInterval);
        timerInterval = null;
        isTimerPaused = false;
        timerRemainingSeconds = 0;
        timerTotalSeconds = 0;
        
        // Show setup inputs again
        timerSetup.style.display = 'flex';
        timerStatusLabel.textContent = '타이머가 준비되었습니다';
        timerText.textContent = '00:00';
        updateTimerCircle(1);
        timerProgress.style.stroke = 'var(--accent-color)';
        
        // Button toggles
        btnTimerStart.style.display = 'inline-flex';
        btnTimerPause.style.display = 'none';
        btnTimerReset.setAttribute('disabled', 'true');
        
        // Stop audio if it was triggering from timer end
        stopAlarmSound();
    }
    
    function timerFinished() {
        clearInterval(timerInterval);
        timerInterval = null;
        
        timerStatusLabel.textContent = '타이머가 종료되었습니다!';
        timerProgress.style.stroke = 'var(--color-danger)';
        
        btnTimerStart.style.display = 'inline-flex';
        btnTimerPause.style.display = 'none';
        
        // Synthesize alert sound
        startAlarmSound();
        
        // Timeout alert modal
        setTimeout(() => {
            alert('설정한 타이머 시간이 다 되었습니다!');
            stopAlarmSound();
            resetTimer();
        }, 50);
    }
    
    // Preset timer buttons click
    timerPresets.forEach(btn => {
        btn.addEventListener('click', () => {
            const secs = parseInt(btn.dataset.seconds);
            const hours = Math.floor(secs / 3600);
            const minutes = Math.floor((secs % 3600) / 60);
            const seconds = secs % 60;
            
            timerInputHours.value = hours;
            timerInputMinutes.value = minutes;
            timerInputSeconds.value = seconds;
        });
    });
    
    btnTimerStart.addEventListener('click', startTimer);
    btnTimerPause.addEventListener('click', pauseTimer);
    btnTimerReset.addEventListener('click', resetTimer);

    // -----------------------------------------
    // 7. Stopwatch Module Logic
    // -----------------------------------------
    
    function formatStopwatch(ms) {
        const totalSecs = Math.floor(ms / 1000);
        const hours = Math.floor(totalSecs / 3600);
        const minutes = Math.floor((totalSecs % 3600) / 60);
        const seconds = totalSecs % 60;
        const miliseconds = Math.floor((ms % 1000) / 10);
        
        if (hours > 0) {
            return `${formatZero(hours)}:${formatZero(minutes)}:${formatZero(seconds)}.${formatZero(miliseconds)}`;
        }
        return `${formatZero(minutes)}:${formatZero(seconds)}.${formatZero(miliseconds)}`;
    }
    
    function updateStopwatch() {
        const now = performance.now();
        swElapsedTime = now - swStartTime;
        swTimeDisplay.textContent = formatStopwatch(swElapsedTime);
    }
    
    function startStopwatch() {
        if (swInterval) return;
        
        // Calculate offset if we are resuming from pause
        swStartTime = performance.now() - swElapsedTime;
        
        swInterval = setInterval(updateStopwatch, 10); // Update every 10ms for smooth rendering
        
        // Toggle buttons
        btnSwStart.style.display = 'none';
        btnSwPause.style.display = 'inline-flex';
        btnSwLap.removeAttribute('disabled');
        btnSwReset.removeAttribute('disabled');
    }
    
    function pauseStopwatch() {
        if (!swInterval) return;
        
        clearInterval(swInterval);
        swInterval = null;
        
        btnSwStart.style.display = 'inline-flex';
        btnSwPause.style.display = 'none';
        btnSwLap.setAttribute('disabled', 'true');
    }
    
    function resetStopwatch() {
        clearInterval(swInterval);
        swInterval = null;
        swElapsedTime = 0;
        swLaps = [];
        swLastLapTime = 0;
        
        swTimeDisplay.textContent = '00:00.00';
        swLapList.innerHTML = '<div class="empty-laps">기록된 랩 타임이 없습니다.</div>';
        
        btnSwStart.style.display = 'inline-flex';
        btnSwPause.style.display = 'none';
        btnSwLap.setAttribute('disabled', 'true');
        btnSwReset.setAttribute('disabled', 'true');
    }
    
    function recordSwLap() {
        const currentLapTotal = swElapsedTime;
        const currentLapDuration = currentLapTotal - swLastLapTime;
        swLastLapTime = currentLapTotal;
        
        const lapNum = swLaps.length + 1;
        swLaps.push({
            num: lapNum,
            duration: currentLapDuration,
            total: currentLapTotal
        });
        
        // Render Laps list
        if (swLaps.length === 1) {
            swLapList.innerHTML = '';
        }
        
        const lapDiv = document.createElement('div');
        lapDiv.className = 'lap-item';
        lapDiv.innerHTML = `
            <span class="lap-number">랩 ${lapNum}</span>
            <span class="lap-duration">+${formatStopwatch(currentLapDuration)}</span>
            <span class="lap-total">${formatStopwatch(currentLapTotal)}</span>
        `;
        
        // Insert new lap at the top
        swLapList.insertBefore(lapDiv, swLapList.firstChild);
    }
    
    btnSwStart.addEventListener('click', startStopwatch);
    btnSwPause.addEventListener('click', pauseStopwatch);
    btnSwReset.addEventListener('click', resetStopwatch);
    btnSwLap.addEventListener('click', recordSwLap);

    // -----------------------------------------
    // 8. Initialization
    // -----------------------------------------
    renderAlarms();
});
