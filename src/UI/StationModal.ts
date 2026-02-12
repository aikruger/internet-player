import { App, Modal, Setting, Notice } from "obsidian";
import RadioPlayerPlugin from "main";
import { RadioStation } from "src/Types/Interfaces";
import { v4 as uuidv4 } from "uuid";

export class StationModal extends Modal {
    plugin: RadioPlayerPlugin;
    station: RadioStation | null;
    isEdit: boolean;

    tempName: string = "";
    tempUrl: string = "";
    tempGenre: string = "";
    tempCountry: string = "";

    constructor(app: App, plugin: RadioPlayerPlugin, station: RadioStation | null) {
        super(app);
        this.plugin = plugin;
        this.station = station;
        this.isEdit = station !== null;

        if (this.isEdit && this.station) {
            this.tempName = this.station.name;
            this.tempUrl = this.station.url;
            this.tempGenre = this.station.genre || "";
            this.tempCountry = this.station.country || "";
        }
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.empty();

        contentEl.createEl("h2", { text: this.isEdit ? "Edit Station" : "Add Station" });

        // Station name
        new Setting(contentEl)
            .setName("Station Name")
            .setDesc("Display name for the radio station")
            .addText(text => text
                .setPlaceholder("BBC Radio 1")
                .setValue(this.tempName)
                .onChange(value => {
                    this.tempName = value;
                }));

        // Stream URL
        new Setting(contentEl)
            .setName("Stream URL")
            .setDesc("Direct streaming URL (must start with http:// or https://)")
            .addText(text => text
                .setPlaceholder("http://stream.example.com/radio")
                .setValue(this.tempUrl)
                .onChange(value => {
                    this.tempUrl = value;
                }));

        // Genre (optional)
        new Setting(contentEl)
            .setName("Genre")
            .setDesc("Optional: Music genre")
            .addText(text => text
                .setPlaceholder("Pop, Rock, Jazz, etc.")
                .setValue(this.tempGenre)
                .onChange(value => {
                    this.tempGenre = value;
                }));

        // Country (optional)
        new Setting(contentEl)
            .setName("Country")
            .setDesc("Optional: Station country")
            .addText(text => text
                .setPlaceholder("UK, USA, etc.")
                .setValue(this.tempCountry)
                .onChange(value => {
                    this.tempCountry = value;
                }));

        // Save button
        new Setting(contentEl)
            .addButton(button => button
                .setButtonText("Save")
                .setCta()
                .onClick(async () => {
                    await this.saveStation();
                }))
            .addButton(button => button
                .setButtonText("Cancel")
                .onClick(() => {
                    this.close();
                }));
    }

    async saveStation() {
        // Validation
        if (!this.tempName.trim()) {
            new Notice("Station name is required");
            return;
        }

        if (!this.tempUrl.trim()) {
            new Notice("Stream URL is required");
            return;
        }

        if (!this.tempUrl.startsWith("http://") && !this.tempUrl.startsWith("https://")) {
            new Notice("Stream URL must start with http:// or https://");
            return;
        }

        if (this.isEdit && this.station) {
            // Update existing station
            this.station.name = this.tempName;
            this.station.url = this.tempUrl;
            this.station.genre = this.tempGenre || undefined;
            this.station.country = this.tempCountry || undefined;
            new Notice(`Station "${this.tempName}" updated`);
        } else {
            // Create new station
            const newStation: RadioStation = {
                id: uuidv4(),
                name: this.tempName,
                url: this.tempUrl,
                genre: this.tempGenre || undefined,
                country: this.tempCountry || undefined
            };
            this.plugin.settings.stations.push(newStation);
            new Notice(`Station "${this.tempName}" added`);
        }

        await this.plugin.saveSettings();
        this.plugin.refreshStationSelector();
        this.close();
    }

    onClose() {
        const { contentEl } = this;
        contentEl.empty();
    }
}
