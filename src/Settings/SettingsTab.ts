import { App, PluginSettingTab, Setting, Notice } from "obsidian";
import RadioPlayerPlugin from "main";
import { RadioStation } from "src/Types/Interfaces";

export class RadioPlayerSettingsTab extends PluginSettingTab {
    plugin: RadioPlayerPlugin;

    constructor(app: App, plugin: RadioPlayerPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        // Heading
        containerEl.createEl("h2", { text: "Radio Player Settings" });

        // Autoplay toggle
        new Setting(containerEl)
            .setName("Autoplay")
            .setDesc("Automatically play last station on startup")
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.autoplay)
                .onChange(async (value) => {
                    this.plugin.settings.autoplay = value;
                    await this.plugin.saveSettings();
                }));

        // Show in status bar toggle
        new Setting(containerEl)
            .setName("Show in status bar")
            .setDesc("Display player controls in status bar")
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.showInStatusBar)
                .onChange(async (value) => {
                    this.plugin.settings.showInStatusBar = value;
                    await this.plugin.saveSettings();
                    this.plugin.updateStatusBarVisibility();
                }));

        // Stations section
        containerEl.createEl("h3", { text: "Radio Stations" });

        // Add station button
        new Setting(containerEl)
            .setName("Add new station")
            .addButton(button => button
                .setButtonText("Add Station")
                .onClick(() => {
                    this.plugin.openStationModal(null);
                }));

        // List existing stations
        this.plugin.settings.stations.forEach((station, index) => {
            new Setting(containerEl)
                .setName(station.name)
                .setDesc(`${station.url}${station.genre ? ` | ${station.genre}` : ""}`)
                .addButton(button => button
                    .setButtonText("Edit")
                    .onClick(() => {
                        this.plugin.openStationModal(station);
                    }))
                .addButton(button => button
                    .setButtonText("Delete")
                    .setWarning()
                    .onClick(async () => {
                        this.plugin.settings.stations.splice(index, 1);
                        await this.plugin.saveSettings();
                        this.display(); // Refresh settings display
                        new Notice(`Station "${station.name}" deleted`);
                    }));
        });
    }
}
