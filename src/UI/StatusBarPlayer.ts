import { setIcon } from "obsidian";
import RadioPlayerPlugin from "main";
import { RadioStation } from "src/Types/Interfaces";

export class StatusBarPlayer {
    plugin: RadioPlayerPlugin;
    containerEl: HTMLElement;

    playButton: HTMLButtonElement;
    stopButton: HTMLButtonElement;
    stationSelect: HTMLSelectElement;
    nowPlayingText: HTMLSpanElement;
    volumeSlider: HTMLInputElement;
    volumeIcon: HTMLDivElement;

    constructor(plugin: RadioPlayerPlugin, containerEl: HTMLElement) {
        this.plugin = plugin;
        this.containerEl = containerEl;
        this.createUI();
    }

    createUI(): void {
        this.containerEl.addClass("radio-player-statusbar");

        // Play button
        this.playButton = this.containerEl.createEl("button", {
            cls: "radio-player-button"
        });
        setIcon(this.playButton, "play");
        this.playButton.onclick = () => this.plugin.play();

        // Stop button
        this.stopButton = this.containerEl.createEl("button", {
            cls: "radio-player-button"
        });
        setIcon(this.stopButton, "square");
        this.stopButton.onclick = () => this.plugin.stop();
        this.stopButton.hide();

        // Station selector dropdown
        const selectContainer = this.containerEl.createEl("div", {
            cls: "radio-player-station-selector"
        });
        this.stationSelect = selectContainer.createEl("select");
        this.stationSelect.addEventListener("change", (event) => {
            const stationId = (event.target as HTMLSelectElement).value;
            this.plugin.changeStation(stationId);
        });
        this.refreshStations();

        // Now playing text
        this.nowPlayingText = this.containerEl.createEl("span", {
            cls: "radio-player-nowplaying",
            text: "Not playing"
        });

        // Volume icon
        this.volumeIcon = this.containerEl.createEl("div", {
            cls: "radio-player-volume-icon"
        });
        setIcon(this.volumeIcon, "volume-2");

        // Volume slider
        this.volumeSlider = this.containerEl.createEl("input", {
            type: "range",
            cls: "radio-player-volume-slider",
            attr: {
                min: "0",
                max: "100",
                value: String(this.plugin.settings.volume)
            }
        });
        this.volumeSlider.addEventListener("input", (event) => {
            const volume = parseInt((event.target as HTMLInputElement).value);
            this.plugin.setVolume(volume);
            this.updateVolumeIcon(volume);
        });
    }

    refreshStations(): void {
        this.stationSelect.empty();

        // Add placeholder option
        this.stationSelect.createEl("option", {
            text: "Select Station...",
            value: "",
            attr: { disabled: "true", selected: "true" }
        });

        // Add stations
        this.plugin.settings.stations.forEach(station => {
            this.stationSelect.createEl("option", {
                text: station.name,
                value: station.id
            });
        });
    }

    updatePlayingState(isPlaying: boolean): void {
        if (isPlaying) {
            this.playButton.hide();
            this.stopButton.show();
        } else {
            this.playButton.show();
            this.stopButton.hide();
        }
    }

    updateNowPlaying(station: RadioStation | null): void {
        if (station) {
            this.nowPlayingText.setText(`Now playing: ${station.name}`);
            this.stationSelect.value = station.id;
        } else {
            this.nowPlayingText.setText("Not playing");
        }
    }

    updateVolumeIcon(volume: number): void {
        this.volumeIcon.empty();
        if (volume === 0) {
            setIcon(this.volumeIcon, "volume-x");
        } else if (volume < 50) {
            setIcon(this.volumeIcon, "volume-1");
        } else {
            setIcon(this.volumeIcon, "volume-2");
        }
    }

    show(): void {
        this.containerEl.show();
    }

    hide(): void {
        this.containerEl.hide();
    }
}
