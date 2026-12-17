
    const settings = document.getElementById('settings');
    const legalNotices = document.getElementById('legal-notices');
    document.querySelectorAll('[data-open-legal]').forEach(button => {
        button.addEventListener('click', () => legalNotices.showModal());
    });
    const themeOptions = document.querySelectorAll('#theme-options input');
    document.getElementById('btn-settings').addEventListener('click', () => settings.showModal());

    for (const option of themeOptions) {
        option.checked = option.value === themeChoice;
        option.addEventListener('change', () => {
            themeChoice = option.value;
            applyTheme();
            try {
                localStorage.setItem(themeStorageKey, themeChoice);
            } catch {
                // The current choice still applies for this visit.
            }
        });
    }







    const DEFAULT_LAT = POINTS[0].lat; 
    const DEFAULT_LNG = POINTS[0].lng;
    const PRECISE_ACCURACY = 75;
    const AUDIO_START_RADIUS = 100;
    const AUDIO_RESET_RADIUS = 150;
    const MAX_POSITION_AGE = 45000;
    const FALLBACK_DELAY = 8000;
    const RETRY_INTERVAL = 30000;

    // Фото: явная привязка файлов и подписей к точкам маршрута.
    const PHOTO_FOLDER = 'pic';

    function photoUrl(photo) { return PHOTO_FOLDER + '/' + encodeURIComponent(photo.file); }
    const PHOTO_START_RADIUS = 100;
    const PHOTO_RESET_RADIUS = 150;
    const PHOTO_DISPLAY_MS = 5000;

    let currentIndex = 0;
    let isAutoMode = true;
    let appStarted = false;
    let gpsTimer = null;
    let locationEnabled = false;
    let gpsWatchId = null;
    let gpsInitialPending = false;
    let gpsRequest = 0;
    let gpsStartedAt = 0;
    let nextFallbackAt = 0;
    let gpsPosition = null;
    let gpsError = '';
    let gpsBlocked = false;
    let centerOnLocation = true;
    let followStarted = false;
    let programmaticMove = false;
    let followCoords = null;
    let photoShownPoint = null;
    let photoTimer = null;
    let photoSession = 0;
    let photoPoint = null;
    let photoAutomatic = false;
    let photoIndex = 0;

    let map;
    let mapsLoading = false;
    const mapConsentKey = '343e-map-consent-v1';
    let mapConsent = false;
    let mapChoiceMade = false;
    try { const saved = localStorage.getItem(mapConsentKey); mapConsent = saved === 'yes'; mapChoiceMade = saved === 'yes' || saved === 'no'; } catch {}
    function saveMapConsent(value) { mapConsent = value; mapChoiceMade = true; try { localStorage.setItem(mapConsentKey,value?'yes':'no'); } catch {} }
    function clearMapConsent() { mapConsent=false; mapChoiceMade=false; try { localStorage.removeItem(mapConsentKey); } catch {} }
    function syncMapChoice() { document.getElementById('map-choice').hidden = mapConsent; document.getElementById('map-legacy-choice').hidden = mapChoiceMade; document.getElementById('map-settings-toggle').textContent = mapConsent ? 'Отключить карту и отозвать согласие' : 'Включить карту'; }
    function openMapConsent() { document.getElementById('map-consent').showModal(); }
    function startWithPreferences(useLocation, useMap) {
        saveMapConsent(useMap);
        startApp(useLocation);
    }
    document.getElementById('map-legacy-accept').addEventListener('click',()=>{ if(!appStarted || !acceptedAgreement) return; saveMapConsent(true); syncMapChoice(); loadMap(); });
    document.getElementById('map-settings-toggle').addEventListener('click',()=>{ if(mapConsent){ saveMapConsent(false); location.reload(); } else openMapConsent(); });
    document.getElementById('map-accept').addEventListener('click',()=>{ if(!appStarted || !acceptedAgreement) return; saveMapConsent(true); document.getElementById('map-consent').close(); syncMapChoice(); loadMap(); });
    let userPlacemark = null;
    
    const statusText = document.getElementById('status-text');
    const currentPoiText = document.getElementById('current-poi');
    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    const btnLocate = document.getElementById('btn-locate');
    const gpsStatusBar = document.getElementById('gps-status');
    const gpsIcon = document.getElementById('gps-icon');
    const gpsLabel = document.getElementById('gps-label');
    const audioPlayer = document.getElementById('audio-player');
    const audioTitle = document.getElementById('audio-title');
    const stopAudio = document.getElementById('stop-audio');
    const audioError = document.getElementById('audio-error');
    const stopSelect = document.getElementById('stop-select');
    const stopPlay = document.getElementById('stop-play');
    const audioRate = document.getElementById('audio-rate');
    for (const point of POINTS) { const opt = document.createElement('option'); opt.value = point.num; opt.textContent = point.num + '. ' + point.name + (STOP_AUDIO[point.num] ? '' : ' (без аудио)'); stopSelect.append(opt); }
    stopSelect.addEventListener('change',()=>{ const i = POINTS.findIndex(p=>p.num===stopSelect.value); if(i>=0) selectPoint(i); });
    stopPlay.addEventListener('click',()=>selectPoint(currentIndex));
    audioRate.addEventListener('change',()=>{stopAudio.playbackRate=Number(audioRate.value);});
    document.getElementById('audio-restart').addEventListener('click',()=>{ if(playingPoint){ if(stopAudio.error) playAudioTrack(playingPoint,playingTrackIndex); else { stopAudio.currentTime=0; resumeAudio(); } } });
    const audioRecovery = document.getElementById('audio-recovery');
    const audioSkip = document.getElementById('audio-skip');
    const photoPopup = document.getElementById('photo-popup');
    const photoImg = document.getElementById('photo-img');
    const photoCaption = document.getElementById('photo-caption');
    const photoNav = document.getElementById('photo-nav');
    const photoPrev = document.getElementById('photo-prev');
    const photoNext = document.getElementById('photo-next');
    const photoCount = document.getElementById('photo-count');
    let autoAudioPoint = null;
    const pendingAudioPoints = [];
    const automaticVisited = new Set();
    let playingPoint = null;
    let playingTrackIndex = 0;
    let audioRequest = 0;

    const svgGpsOn = '<svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>';
    const svgGpsOff = '<svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/><line x1="1" y1="1" x2="23" y2="23" stroke="white" stroke-width="3"/></svg>';

    function stopGps() {
        // Ignore callbacks from earlier location requests.
        gpsRequest++;
        gpsInitialPending = false;
        if (gpsWatchId !== null) {
            navigator.geolocation.clearWatch(gpsWatchId);
            gpsWatchId = null;
        }
    }

    function startGps(requestFirstFix = false) {
        if (!appStarted || !locationEnabled) return;
        stopGps();
        gpsBlocked = false;
        gpsError = '';

        if (!window.isSecureContext || !navigator.geolocation) {
            gpsBlocked = true;
            gpsError = 'Откройте аудиогид по HTTPS в браузере с поддержкой геолокации.';
            refreshLocation();
            return;
        }

        gpsStartedAt = Date.now();
        const request = gpsRequest;
        if (requestFirstFix) {
            gpsInitialPending = true;
            function finishInitialRequest() {
                if (request !== gpsRequest) return;
                gpsInitialPending = false;
                if (!document.hidden) startGpsWatch(request);
            }
            navigator.geolocation.getCurrentPosition(
                position => {
                    onGpsPosition(position, request);
                    finishInitialRequest();
                },
                error => {
                    onGpsError(error, request);
                    finishInitialRequest();
                },
                { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 }
            );
        } else {
            startGpsWatch(request);
        }
        refreshLocation();
    }

    function startGpsWatch(request) {
        nextFallbackAt = Date.now() + FALLBACK_DELAY;
        gpsWatchId = navigator.geolocation.watchPosition(
            position => onGpsPosition(position, request),
            error => onGpsError(error, request),
            { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
        );
    }

    function requestApproximatePosition() {
        nextFallbackAt = Date.now() + RETRY_INTERVAL;
        const request = gpsRequest;
        navigator.geolocation.getCurrentPosition(
            position => onGpsPosition(position, request),
            error => onGpsError(error, request),
            { enableHighAccuracy: false, maximumAge: 0, timeout: 12000 }
        );
    }

    const agreementKey='343e-agreement', agreementRevision='2026-12-03-active-1';
    const settingsAgreementStatus=document.getElementById('agreement-settings-status'), locationStatus=document.getElementById('location-settings-status'), locationToggle=document.getElementById('location-settings-toggle');
    let acceptedAgreement=null;
    const wasWithdrawn=location.hash==='#agreement-withdrawn';
    try { if(!wasWithdrawn){const saved=JSON.parse(localStorage.getItem(agreementKey)||'null'); if(saved && saved.revision===agreementRevision && typeof saved.acceptedAt==='string' && Number.isFinite(Date.parse(saved.acceptedAt))) acceptedAgreement=saved;} } catch {}
    function showWelcomeStep(id){for(const step of ['terms-step','location-step','declined-step']) document.getElementById(step).hidden=step!==id;}
    function syncAgreement(){
        settingsAgreementStatus.textContent=acceptedAgreement?'Условия приняты: '+new Date(acceptedAgreement.acceptedAt).toLocaleString('ru-RU'):'Условия не приняты.';
        locationStatus.textContent=locationEnabled?'Геолокация включена.':'Геолокация отключена.';
        locationToggle.textContent=locationEnabled?'Отключить геолокацию':'Включить геолокацию';
    }
    function removeAcceptance(){clearMapConsent();acceptedAgreement=null;try{localStorage.removeItem(agreementKey)}catch{} history.replaceState(null,'',location.pathname+location.search+'#agreement-withdrawn');syncAgreement();}
    function declineAgreement(){removeAcceptance();showWelcomeStep('declined-step');}
    // Persist the independent location choice alongside the current agreement.
    function saveLocationChoice(enabled) {
        if (!acceptedAgreement) return;
        acceptedAgreement.locationEnabled = enabled === true;
        try { localStorage.setItem(agreementKey,JSON.stringify(acceptedAgreement)); } catch {}
    }
    // Returning visitors with a saved agreement go straight to the map.
    // Keep the first-time location choice separate from the agreement.
    if (wasWithdrawn) showWelcomeStep('declined-step');
    else if (!acceptedAgreement) showWelcomeStep('terms-step');
    else if (typeof acceptedAgreement.locationEnabled !== 'boolean') showWelcomeStep('location-step');
    else showWelcomeStep(null);
    syncAgreement();
    document.getElementById('accept-agreement').addEventListener('click',()=>{acceptedAgreement={revision:agreementRevision,acceptedAt:new Date().toISOString()};try{localStorage.setItem(agreementKey,JSON.stringify(acceptedAgreement))}catch{} history.replaceState(null,'',location.pathname+location.search);syncAgreement();showWelcomeStep('location-step');});
    document.getElementById('decline-agreement').addEventListener('click',declineAgreement);
    document.getElementById('cancel-start').addEventListener('click',declineAgreement);
    document.getElementById('review-agreement').addEventListener('click',()=>showWelcomeStep('terms-step'));
    document.getElementById('start-with-location').addEventListener('click',()=>startWithPreferences(true,true));
    document.getElementById('start-without-location').addEventListener('click',()=>startWithPreferences(false,true));
    document.getElementById('start-without-map').addEventListener('click',()=>startWithPreferences(false,false));
    document.getElementById('withdraw-agreement').addEventListener('click',()=>{pendingAudioPoints.length=0;appStarted=false;locationEnabled=false;if(gpsTimer!==null)clearInterval(gpsTimer);gpsTimer=null;stopGps();gpsPosition=null;audioRequest++;playingPoint=null;stopAudio.pause();stopAudio.removeAttribute('src');stopAudio.load();removeAcceptance();location.reload();});
    function enableLocation(){if(!appStarted||!acceptedAgreement)return;if(!locationEnabled&&!window.confirm('Разрешить аудиогиду определять ваше местоположение для выбора остановок и отображения позиции на Яндекс Картах?'))return;locationEnabled=true;saveLocationChoice(true);isAutoMode=true;centerOnLocation=true;followStarted=false;syncAgreement();startGps(true);}
    function disableLocation(){pendingAudioPoints.length=0;automaticVisited.clear();locationEnabled=false;saveLocationChoice(false);stopGps();gpsPosition=null;autoAudioPoint=null;gpsBlocked=true;gpsError='Геолокация отключена. Выбирайте остановки вручную.';if(userPlacemark&&map){map.geoObjects.remove(userPlacemark);userPlacemark=null;}syncAgreement();refreshLocation();}
    locationToggle.addEventListener('click',()=>locationEnabled?disableLocation():enableLocation());
    function startApp(useLocation, userInitiated = true){
        if(appStarted||!acceptedAgreement)return;
        locationEnabled=useLocation===true;saveLocationChoice(locationEnabled);syncAgreement();
        appStarted = true;
        document.getElementById('start-screen').style.display = 'none';
        document.getElementById('app-container').style.display = 'flex';

        // Only try to unlock audio during a user gesture. On automatic entry,
        // browsers may require the listener to press Play in the audio player.
        if (userInitiated) {
            stopAudio.src = 'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
            stopAudio.play().catch(() => {});
        }
        if(locationEnabled)startGps(true);else{gpsBlocked=true;gpsError='Геолокация отключена. Выбирайте остановки вручную.';refreshLocation();}

        syncMapChoice();
        if (mapConsent) loadMap();
        gpsTimer = setInterval(checkGps, 4000);
    }

    function loadMap() {
        if (!appStarted || !mapConsent || map || mapsLoading) return;
        if (!navigator.onLine) { document.getElementById("map-message").hidden = false; return; }
        mapsLoading = true;
        const mapsScript = document.createElement('script');
        mapsScript.async = true;
        const mapMessage = document.getElementById('map-message');
        function showMapError() {
            mapsLoading = false;
            mapMessage.hidden = false;
        }

        function initializeMap() {
            if (!window.ymaps) {
                showMapError();
                return;
            }
            ymaps.ready(function () {
                map = new ymaps.Map("map", {
                    center: [DEFAULT_LAT, DEFAULT_LNG],
                    zoom: 10,
                    controls: ['zoomControl']
                });
                mapsLoading = false;
                mapMessage.hidden = true;
                // Навигатор: ручное перемещение карты ставит слежение на паузу.
                map.events.add('actionbegin', function () {
                    if (programmaticMove) return;
                    centerOnLocation = false;
                });
                map.events.add('actionend', function () {
                    programmaticMove = false;
                });
                drawMapRoute();
                refreshLocation();
                setTimeout(() => map.container.fitToViewport(), 300);
            }, showMapError);
        }

        if (window.ymaps) {
            initializeMap();
        } else {
            mapsScript.addEventListener('load', initializeMap, { once: true });
            mapsScript.addEventListener('error', showMapError, { once: true });
            mapsScript.src = document.getElementById('maps-api').dataset.src;
            document.head.appendChild(mapsScript);
        }

    }

    document.addEventListener('visibilitychange', function () {
        // Android can briefly hide the page while showing its permission prompt.
        if (!appStarted || !locationEnabled || gpsInitialPending) return;
        if (document.hidden) {
            stopGps();
            if (photoAutomatic) hidePhotoPopup();
        }
        else startGps();
    });
    window.addEventListener('online', () => {
        if (appStarted && mapConsent && !map) loadMap();
        if (appStarted && locationEnabled && !document.hidden && !gpsBlocked && !gpsInitialPending && !isPrecise(getFreshPosition())) startGps();
    });
    window.addEventListener('pagehide', stopGps);
    window.addEventListener('pageshow', event => {
        if (event.persisted && appStarted && locationEnabled && gpsWatchId === null && !gpsInitialPending && !document.hidden) startGps();
    });

    btnLocate.addEventListener('click', function () {
        if (!locationEnabled) { enableLocation(); return; }
        isAutoMode = true;
        centerOnLocation = true;
        followStarted = false;
        if (isPrecise(getFreshPosition())) refreshLocation();
        else if (!gpsInitialPending) startGps(true);
    });

    const btnPhoto = document.getElementById('btn-photo');
    btnPhoto.addEventListener('click', function () {
        const point = POINTS[currentIndex];
        if (!POINT_PHOTOS[point.num]) return;
        photoShownPoint = point;
        showPhotoPopup(point, false);
    });

    function selectPoint(index) {
        isAutoMode = false;
        centerOnLocation = false;
        currentIndex = index;
        pendingAudioPoints.length = 0;
        automaticVisited.clear();
        autoAudioPoint = null;
        updateUI(true);
        const point = POINTS[index];
        if (STOP_AUDIO[point.num]) {
            if (point !== playingPoint || stopAudio.ended || stopAudio.error) playAudioTrack(point, 0);
            else if (stopAudio.paused) resumeAudio();
        } else {
            clearAudio();
        }
    }

    function drawMapRoute() {
        const routeLine = new ymaps.Polyline(typeof ROUTE_COORDINATES === 'undefined' ? [] : ROUTE_COORDINATES, {}, {
            strokeColor: "#2563eb",
            strokeWidth: 5,
            strokeOpacity: 0.85,
            interactivityModel: "default#silent"
        });
        map.geoObjects.add(routeLine);

        const dotLayout = ymaps.templateLayoutFactory.createClass(
            '<div class="route-dot"></div>'
        );
        const dots = new ymaps.GeoObjectCollection();
        const numberedMarkers = new ymaps.GeoObjectCollection();

        POINTS.forEach(function (point, index) {
            const coordinates = [point.lat, point.lng];
            const dot = new ymaps.Placemark(coordinates, {
                hintContent: point.num + '. ' + point.name
            }, {
                iconLayout: dotLayout,
                iconShape: { type: 'Circle', coordinates: [0, 0], radius: 8 },
                hasBalloon: false
            });
            const marker = new ymaps.Placemark(coordinates, {
                iconContent: point.num,
                balloonContent: '<b>' + point.num + '. ' + point.name + '</b>',
                hintContent: point.name
            }, {
                preset: 'islands#blueIcon',
                hasBalloon: !POINT_PHOTOS[point.num]
            });

            const select = () => {
                hidePhotoPopup();
                selectPoint(index);
            };
            dot.events.add('click', select);
            marker.events.add('click', select);
            dots.add(dot);
            numberedMarkers.add(marker);
        });

        let visibleMarkers;
        function showMarkers(zoom) {
            const markers = zoom >= 14 ? numberedMarkers : dots;
            if (visibleMarkers === markers) return;
            if (visibleMarkers) map.geoObjects.remove(visibleMarkers);
            map.geoObjects.add(markers);
            visibleMarkers = markers;
        }

        showMarkers(map.getZoom());
        map.events.add('boundschange', event => showMarkers(event.get('newZoom')));
    }

    function getFreshPosition() {
        return gpsPosition && Date.now() - gpsPosition.timestamp <= MAX_POSITION_AGE ? gpsPosition : null;
    }

    function isPrecise(position) {
        return position !== null && position.coords.accuracy <= PRECISE_ACCURACY;
    }

    function onGpsPosition(position, request) {
        if (request !== gpsRequest) return;
        const { latitude, longitude, accuracy } = position.coords;
        if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
            !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
            !Number.isFinite(accuracy) || accuracy <= 0 ||
            !Number.isFinite(position.timestamp) ||
            Date.now() - position.timestamp > MAX_POSITION_AGE || position.timestamp > Date.now() + 5000) return;

        const previous = getFreshPosition();
        if (previous && (position.timestamp < previous.timestamp ||
            (isPrecise(previous) && !isPrecise(position)))) return;

        // Reject impossible isolated jumps; allow reacquisition after a stale fix.
        if (previous && isPrecise(previous) && isPrecise(position)) {
            const dt = Math.max(0, (position.timestamp - previous.timestamp) / 1000);
            const jump = getDistance(previous.coords.latitude, previous.coords.longitude, latitude, longitude);
            if (dt < 15 && jump > 55 * dt + accuracy + previous.coords.accuracy + 50) return;
        }
        gpsPosition = position;
        gpsError = '';
        refreshLocation();
    }

    function onGpsError(error, request) {
        if (request !== gpsRequest) return;
        if (error.code === 1) {
            stopGps();
            gpsPosition = null;
            gpsBlocked = true;
            gpsError = 'Разрешите местоположение для этого сайта. Инструкция — в настройках.';
        } else if (error.code === 3) {
            gpsError = 'Браузер не успел определить координаты. Поиск продолжается.';
        } else {
            gpsError = 'Браузер не получил координаты. Проверьте, включено ли местоположение на телефоне. Поиск продолжается.';
        }
        refreshLocation();
    }

    function checkGps() {
        if (!appStarted || !locationEnabled || document.hidden || gpsBlocked) return;
        const position = getFreshPosition();
        if (!position && Date.now() - gpsStartedAt >= MAX_POSITION_AGE) {
            startGps();
            return;
        }
        if (!gpsInitialPending && !isPrecise(position) && Date.now() >= nextFallbackAt) requestApproximatePosition();
        refreshLocation();
    }

    function refreshLocation() {
        const position = getFreshPosition();
        const precise = isPrecise(position);
        const accuracy = position ? Math.ceil(position.coords.accuracy) : null;
        const state = precise ? 'on' : gpsBlocked ? 'off' : 'searching';
        const label = precise ? 'Геолокация активна' : position ? 'Низкая точность' : !locationEnabled ? 'Геолокация отключена' : gpsBlocked ? 'Нет доступа к геолокации' : 'Поиск геолокации';
        const message = precise ? 'Точность около ' + accuracy + ' м.' : position
            ? 'Точность около ' + accuracy + ' м. Для автовыбора остановки включите точное местоположение в разрешениях браузера и дождитесь сигнала.'
            : gpsError || 'Определяем местоположение… Остановки можно выбирать вручную.';
        gpsStatusBar.className = 'gps-status ' + state;
        if (gpsLabel.textContent !== label) gpsLabel.textContent = label;
        if (statusText.textContent !== message) statusText.textContent = message;
        const icon = precise ? svgGpsOn : svgGpsOff;
        if (gpsIcon.dataset.state !== state) {
            gpsIcon.innerHTML = icon;
            gpsIcon.dataset.state = state;
        }

        if (isAutoMode) {
            if (precise) {
                const { latitude, longitude } = position.coords;
                currentIndex = findNearestPointIndex(latitude, longitude);
                if (!document.hidden) {
                    updateAutomaticAudio(latitude, longitude);
                    updatePhotoPopup(latitude, longitude);
                }
            }
            updateUI(false);
        }

        if (!map) return;
        if (!precise) {
            if (userPlacemark) userPlacemark.options.set('visible', false);
            return;
        }

        const coordinates = [position.coords.latitude, position.coords.longitude];
        if (userPlacemark) {
            userPlacemark.geometry.setCoordinates(coordinates);
            userPlacemark.options.set('visible', true);
        } else {
            userPlacemark = new ymaps.Placemark(coordinates, { hintContent: 'Вы здесь' }, {
                preset: 'islands#redDotIcon'
            });
            map.geoObjects.add(userPlacemark);
        }
        const coordsKey = coordinates.join(',');
        if (centerOnLocation && isAutoMode && coordsKey !== followCoords) {
            programmaticMove = true;
            if (!followStarted) {
                map.setCenter(coordinates, 16);
                followStarted = true;
            } else {
                // Плавное слежение: центр обновляется, масштаб не трогаем.
                map.setCenter(coordinates, undefined, { duration: 400 });
            }
            followCoords = coordsKey;
        }
    }

    function findNearestPointIndex(lat, lng) {
        let minDist = Infinity;
        let nearestIdx = 0;
        POINTS.forEach(function (p, idx) {
            const d = getDistance(lat, lng, p.lat, p.lng);
            if (d < minDist) { minDist = d; nearestIdx = idx; }
        });
        return nearestIdx;
    }

    function updateAudioRecovery() {
        document.getElementById('audio-queue').textContent = pendingAudioPoints.length ? 'В очереди: ' + pendingAudioPoints.length : '';
        audioRecovery.hidden = !playingPoint || !stopAudio.error;
        audioSkip.hidden = !playingPoint || (!pendingAudioPoints.length &&
            playingTrackIndex + 1 >= STOP_AUDIO[playingPoint.num].length);
    }

    function showAudioError(message) {
        audioError.textContent = message;
        audioError.hidden = false;
        updateAudioRecovery();
    }

    document.getElementById('audio-retry').addEventListener('click', () => {
        if (playingPoint && stopAudio.error) playAudioTrack(playingPoint, playingTrackIndex);
    });

    audioSkip.addEventListener('click', () => {
        if (playingPoint && stopAudio.error) advanceAudio();
    });

    stopAudio.addEventListener('error', () => {
        if (playingPoint && stopAudio.error) {
            showAudioError('Не удалось загрузить запись. Проверьте соединение и выберите остановку ещё раз.');
        }
    });

    stopAudio.addEventListener('playing', () => {
        audioError.hidden = true;
        updateAudioRecovery();
    });

    function advanceAudio() {
        if (!playingPoint) return;
        if (playingTrackIndex + 1 < STOP_AUDIO[playingPoint.num].length) {
            playAudioTrack(playingPoint, playingTrackIndex + 1);
        } else if (appStarted && locationEnabled && isAutoMode && pendingAudioPoints.length) {
            playAudioTrack(pendingAudioPoints.shift(), 0);
        }
    }

    stopAudio.addEventListener('ended', () => {
        if (stopAudio.ended) advanceAudio();
    });

    function resumeAudio() {
        const request = ++audioRequest;
        audioError.hidden = true;
        stopAudio.play().catch(error => {
            if (request !== audioRequest || error.name === 'AbortError' || stopAudio.error) return;
            showAudioError(error.name === 'NotAllowedError'
                ? 'Браузер заблокировал автоматический запуск. Нажмите ▶ в плеере.'
                : 'Не удалось запустить запись. Нажмите ▶ в плеере.');
        });
    }

    function updateAudioTitle() {
        if (!playingPoint) return;
        const track = STOP_AUDIO[playingPoint.num][playingTrackIndex];
        const title = track.label || playingPoint.name;
        audioTitle.textContent = title;
        audioTitle.hidden = false;
        stopAudio.setAttribute('aria-label', title);
    }

    function playAudioTrack(point, trackIndex) {
        playingPoint = point;
        playingTrackIndex = trackIndex;
        const track = STOP_AUDIO[point.num][trackIndex];
        audioPlayer.hidden = false;
        updateAudioTitle();
        stopAudio.src = track.path.split('/').map(encodeURIComponent).join('/');
        updateAudioRecovery();
        stopAudio.playbackRate = Number(audioRate.value);
        resumeAudio();
    }

    function clearAudio() {
        if (!playingPoint) return;
        audioRequest++;
        playingPoint = null;
        stopAudio.pause();
        stopAudio.removeAttribute('src');
        stopAudio.load();
        audioPlayer.hidden = true;
        audioError.hidden = true;
        audioRecovery.hidden = true;
        updateAudioRecovery();
    }

    function updateAutomaticAudio(lat, lng) {
        if (autoAudioPoint && getDistance(lat, lng, autoAudioPoint.lat, autoAudioPoint.lng) > AUDIO_RESET_RADIUS) {
            autoAudioPoint = null;
        }
        const point = POINTS[currentIndex];
        if (point === autoAudioPoint || automaticVisited.has(point.num) || !STOP_AUDIO[point.num] ||
            getDistance(lat, lng, point.lat, point.lng) > AUDIO_START_RADIUS) return;

        autoAudioPoint = point;
        automaticVisited.add(point.num);
        // Keep the current story intact, including a paused or failed story.
        // On a media error the listener can retry or explicitly skip.
        if (point === playingPoint || pendingAudioPoints.includes(point)) return;
        pendingAudioPoints.push(point);
        if (!playingPoint || stopAudio.ended) playAudioTrack(pendingAudioPoints.shift(), 0);
        else updateAudioRecovery();
    }

    function updatePhotoPopup(lat, lng) {
        if (document.hidden) return;
        const point = POINTS[currentIndex];
        if (photoShownPoint && getDistance(lat, lng, photoShownPoint.lat, photoShownPoint.lng) > PHOTO_RESET_RADIUS) {
            photoShownPoint = null;
        }
        if (!POINT_PHOTOS[point.num] || point === photoShownPoint ||
            getDistance(lat, lng, point.lat, point.lng) > PHOTO_START_RADIUS) return;

        if (photoPoint && !photoAutomatic) return;
        photoShownPoint = point;
        showPhotoPopup(point, true);
    }

    function showPhotoPopup(point, automatic = false) {
        hidePhotoPopup();
        if (!POINT_PHOTOS[point.num] || (automatic && document.hidden)) return;
        photoAutomatic = automatic;
        photoPopup.classList.toggle('automatic', automatic);
        photoPoint = point;
        photoIndex = 0;
        renderPhoto(automatic);
    }

    function renderPhoto(automatic = false) {
        if (!photoPoint) return;
        const photos = POINT_PHOTOS[photoPoint.num];
        const photo = photos[photoIndex];
        const session = ++photoSession;
        if (photoTimer) { clearTimeout(photoTimer); photoTimer = null; }
        photoImg.style.visibility = 'hidden';
        photoImg.onload = () => {
            if (session !== photoSession) return;
            if (automatic && document.hidden) { hidePhotoPopup(); return; }
            photoImg.style.visibility = 'visible';
            photoPopup.hidden = false;
            if (automatic) photoTimer = setTimeout(hidePhotoPopup, PHOTO_DISPLAY_MS);
        };
        photoImg.onerror = () => {
            if (session !== photoSession) return;
            photoCaption.textContent = photo.title + ' — не удалось загрузить фото';
            if (automatic) hidePhotoPopup();
        };
        photoCaption.textContent = photo.title + ' · ' + photoPoint.num + '. ' + photoPoint.name;
        photoImg.alt = photo.title;
        photoNav.hidden = automatic || photos.length < 2;
        photoCount.textContent = (photoIndex + 1) + ' / ' + photos.length;
        photoPrev.disabled = photoIndex === 0;
        photoNext.disabled = photoIndex === photos.length - 1;
        photoPopup.hidden = automatic;
        photoImg.src = photoUrl(photo);
    }

    function hidePhotoPopup() {
        ++photoSession;
        if (photoTimer) { clearTimeout(photoTimer); photoTimer = null; }
        photoPopup.hidden = true;
        photoImg.onload = null;
        photoImg.onerror = null;
        photoImg.removeAttribute('src');
        photoPoint = null;
        photoAutomatic = false;
        photoPopup.classList.remove('automatic');
    }

    photoNav.addEventListener('click', event => event.stopPropagation());
    photoPrev.addEventListener('click', () => {
        if (photoPoint && photoIndex > 0) { photoIndex--; renderPhoto(false); }
    });
    photoNext.addEventListener('click', () => {
        if (photoPoint && photoIndex + 1 < POINT_PHOTOS[photoPoint.num].length) { photoIndex++; renderPhoto(false); }
    });
    photoPopup.addEventListener('click', hidePhotoPopup);
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !photoPopup.hidden) hidePhotoPopup();
    });

    function updateUI(centerMap) {
        if (POINTS.length === 0) return;
        
        const point = POINTS[currentIndex];
        
        const position = getFreshPosition();
        const nearest = isAutoMode && isPrecise(position);
        const prefix = nearest ? 'Ближайшая остановка к вам: ' : 'Выбрана остановка: ';
        let distText = '';
        
        if (nearest) {
            const dist = getDistance(position.coords.latitude, position.coords.longitude, point.lat, point.lng);
            distText = ' (' + Math.round(dist) + ' м)';
        }

        if (point.isLandmark) {
            currentPoiText.innerHTML = '<span class="poi-title">' + point.name + distText + '</span>';
        } else {
            currentPoiText.innerHTML = '<span class="poi-title">' + prefix + point.num + '. ' + point.name + distText + '</span>';
        }
        
        updateAudioTitle();
        document.getElementById('transcript-text').textContent = point.transcript || 'Проверенный текст пока не добавлен.';
        stopSelect.value = point.num;
        stopPlay.disabled = !STOP_AUDIO[point.num];
        document.getElementById('stop-no-audio').hidden = !!STOP_AUDIO[point.num];
        btnPrev.disabled = (currentIndex === 0);
        btnNext.disabled = (currentIndex === POINTS.length - 1);
        btnPhoto.disabled = !POINT_PHOTOS[point.num];
        btnPhoto.title = btnPhoto.disabled ? 'Для этой точки нет фотографии' : 'Фото точки';
        
        if (centerMap && map) {
            map.setCenter([point.lat, point.lng], 15);
        }
    }

    btnNext.addEventListener('click', function () {
        if (currentIndex < POINTS.length - 1) selectPoint(currentIndex + 1);
    });

    btnPrev.addEventListener('click', function () {
        if (currentIndex > 0) selectPoint(currentIndex - 1);
    });

    function getDistance(lat1, lon1, lat2, lon2) {
        const R = 6371000; const dLat = (lat2 - lat1) * Math.PI / 180; const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); return R * c;
    }
    // Run after all UI handlers and constants have been initialized.
    if (!wasWithdrawn && acceptedAgreement && typeof acceptedAgreement.locationEnabled === 'boolean') {
        startApp(acceptedAgreement.locationEnabled, false);
    }
