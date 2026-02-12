import { RadioPlayerSettings } from "src/Types/Interfaces";

export const DEFAULT_SETTINGS: RadioPlayerSettings = {
    stations: [
        // Pre-populate with example stations
        {
            id: "example-1",
            name: "BBC Radio 1",
            url: "http://stream.live.vc.bbcmedia.co.uk/bbc_radio_one",
            genre: "Pop",
            country: "UK"
        }
    ],
    lastPlayedStationId: null,
    volume: 75,
    autoplay: false,
    showInStatusBar: true
};
