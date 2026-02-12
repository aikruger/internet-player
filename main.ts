import { Plugin, Notice, debounce } from "obsidian";
import { DEFAULT_SETTINGS } from "src/Settings/Settings";
import { RadioPlayerSettingsTab } from "src/Settings/SettingsTab";
import { RadioPlayerSettings, RadioStation, PlayerState } from "src/Types/Interfaces";
import { PLAYER_STATE } from "src/Types/Enums";
import Observable from "src/Utils/Observable";
import { StatusBarPlayer } from "src/UI/StatusBarPlayer";
import { StationModal } from "src/UI/StationModal";

export default class RadioPlayerPlugin extends Plugin {
    settings: RadioPlayerSettings;
    settingsObservable: Observable<RadioPlayerSettings>;
    playerStateObservable: Observable<PlayerState>;

    audioPlayer: HTMLAudioElement;
    statusBarPlayer: StatusBarPlayer;
    statusBarContainer: HTMLElement;

    debouncedSaveSettings: Function;

    async onload() {
        console.log("Loading Radio Player plugin");

        // Load settings
        await this.loadSettings();

        // Initialize observables
        this.settingsObservable = new Observable(this.settings);
        this.playerStateObservable = new Observable({
            isPlaying: false,
            currentStation: null,
            volume: this.settings.volume,
            isLoading: false,
            error: null
        });

        // Debounced save
        this.debouncedSaveSettings = debounce(this.saveSettings.bind(this), 500, true);

        // Create HTML5 audio player
        this.createAudioPlayer();

        // Create status bar UI
        this.statusBarContainer = this.addStatusBarItem();
        this.statusBarPlayer = new StatusBarPlayer(this, this.statusBarContainer);
        this.updateStatusBarVisibility();

        // Add settings tab
        this.addSettingTab(new RadioPlayerSettingsTab(this.app, this));

        // Add commands
        this.addCommand({
            id: "play-pause-radio",
            name: "Play/Stop Radio",
            callback: () => {
                if (this.playerStateObservable.getValue().isPlaying) {
                    this.stop();
                } else {
                    this.play();
                }
            }
        });

        this.addCommand({
            id: "next-station",
            name: "Next Station",
            callback: () => {
                this.nextStation();
            }
        });

        this.addCommand({
            id: "previous-station",
            name: "Previous Station",
            callback: () => {
                this.previousStation();
            }
        });

        // Autoplay if enabled
        if (this.settings.autoplay && this.settings.lastPlayedStationId) {
            const station = this.settings.stations.find(
                s => s.id === this.settings.lastPlayedStationId
            );
            if (station) {
                setTimeout(() => {
                    this.playStation(station);
                }, 1000);
            }
        }
    }

    onunload() {
        console.log("Unloading Radio Player plugin");
        if (this.audioPlayer) {
            this.audioPlayer.pause();
            this.audioPlayer.src = "";
        }
    }

    createAudioPlayer(): void {
        this.audioPlayer = new Audio();
        this.audioPlayer.volume = this.settings.volume / 100;

        // Event listeners
        this.audioPlayer.addEventListener("play", () => {
            this.onPlayerStateChange(PLAYER_STATE.PLAYING);
        });

        this.audioPlayer.addEventListener("pause", () => {
            this.onPlayerStateChange(PLAYER_STATE.PAUSED);
        });

        this.audioPlayer.addEventListener("ended", () => {
            this.onPlayerStateChange(PLAYER_STATE.STOPPED);
        });

        this.audioPlayer.addEventListener("error", (e) => {
            console.error("Audio player error:", e);
            this.onPlayerStateChange(PLAYER_STATE.ERROR);
            new Notice("Error playing radio stream. Check the URL or your connection.");
        });

        this.audioPlayer.addEventListener("loadstart", () => {
            this.onPlayerStateChange(PLAYER_STATE.LOADING);
        });

        this.audioPlayer.addEventListener("canplay", () => {
            // Stream is ready to play
            const state = this.playerStateObservable.getValue();
            this.playerStateObservable.setValue({
                ...state,
                isLoading: false
            });
        });
    }

    play(): void {
        const state = this.playerStateObservable.getValue();

        if (state.currentStation) {
            // Resume current station
            this.audioPlayer.play();
        } else {
            // No station selected, play first available or last played
            let stationToPlay: RadioStation | null = null;

            if (this.settings.lastPlayedStationId) {
                stationToPlay = (this.settings.stations.find(
                    s => s.id === this.settings.lastPlayedStationId
                ) || null) as RadioStation | null;
            }

            if (!stationToPlay && this.settings.stations.length > 0) {
                const firstStation = this.settings.stations[0];
                if (firstStation) {
                    stationToPlay = firstStation;
                }
            }

            if (stationToPlay) {
                this.playStation(stationToPlay);
            } else {
                new Notice("No radio stations configured. Add stations in settings.");
            }
        }
    }

    stop(): void {
        this.audioPlayer.pause();
        this.audioPlayer.currentTime = 0;

        const state = this.playerStateObservable.getValue();
        this.playerStateObservable.setValue({
            ...state,
            isPlaying: false
        });

        this.statusBarPlayer.updatePlayingState(false);
    }

    playStation(station: RadioStation): void {
        console.log(`Playing station: ${station.name} (${station.url})`);

        this.audioPlayer.pause();
        this.audioPlayer.src = station.url;
        this.audioPlayer.load();
        this.audioPlayer.play();

        this.settings.lastPlayedStationId = station.id;
        this.saveSettings();

        const state = this.playerStateObservable.getValue();
        this.playerStateObservable.setValue({
            ...state,
            currentStation: station,
            isLoading: true,
            error: null
        });

        this.statusBarPlayer.updateNowPlaying(station);
    }

    changeStation(stationId: string): void {
        const station = this.settings.stations.find(s => s.id === stationId);
        if (station) {
            this.playStation(station);
        }
    }

    nextStation(): void {
        const state = this.playerStateObservable.getValue();
        const currentStation = state.currentStation;

        if (!currentStation) {
            this.play();
            return;
        }

        const currentIndex = this.settings.stations.findIndex(
            s => s.id === currentStation.id
        );

        const nextIndex = (currentIndex + 1) % this.settings.stations.length;
        const nextStation = this.settings.stations[nextIndex];
        if (nextStation) {
            this.playStation(nextStation);
        }
    }

    previousStation(): void {
        const state = this.playerStateObservable.getValue();
        const currentStation = state.currentStation;

        if (!currentStation) {
            this.play();
            return;
        }

        const currentIndex = this.settings.stations.findIndex(
            s => s.id === currentStation.id
        );

        const previousIndex = currentIndex === 0
            ? this.settings.stations.length - 1
            : currentIndex - 1;

        const prevStation = this.settings.stations[previousIndex];
        if (prevStation) {
            this.playStation(prevStation);
        }
    }

    setVolume(volume: number): void {
        this.settings.volume = volume;
        this.audioPlayer.volume = volume / 100;

        const state = this.playerStateObservable.getValue();
        this.playerStateObservable.setValue({
            ...state,
            volume: volume
        });

        this.debouncedSaveSettings();
    }

    onPlayerStateChange(newState: PLAYER_STATE): void {
        const state = this.playerStateObservable.getValue();

        switch (newState) {
            case PLAYER_STATE.PLAYING:
                this.playerStateObservable.setValue({
                    ...state,
                    isPlaying: true,
                    isLoading: false
                });
                this.statusBarPlayer.updatePlayingState(true);
                break;

            case PLAYER_STATE.PAUSED:
            case PLAYER_STATE.STOPPED:
                this.playerStateObservable.setValue({
                    ...state,
                    isPlaying: false,
                    isLoading: false
                });
                this.statusBarPlayer.updatePlayingState(false);
                break;

            case PLAYER_STATE.ERROR:
                this.playerStateObservable.setValue({
                    ...state,
                    isPlaying: false,
                    isLoading: false,
                    error: "Playback error"
                });
                this.statusBarPlayer.updatePlayingState(false);
                break;

            case PLAYER_STATE.LOADING:
                this.playerStateObservable.setValue({
                    ...state,
                    isLoading: true
                });
                break;
        }
    }

    openStationModal(station: RadioStation | null): void {
        new StationModal(this.app, this, station).open();
    }

    refreshStationSelector(): void {
        this.statusBarPlayer.refreshStations();
    }

    updateStatusBarVisibility(): void {
        if (this.settings.showInStatusBar) {
            this.statusBarPlayer.show();
        } else {
            this.statusBarPlayer.hide();
        }
    }

    async loadSettings() {
        const data = (await this.loadData()) || {};
        this.settings = Object.assign({}, DEFAULT_SETTINGS, data);
    }

    async saveSettings() {
        this.settingsObservable.setValue(this.settings);
        await this.saveData(this.settings);
    }
}
