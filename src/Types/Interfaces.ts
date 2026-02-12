export interface RadioStation {
    id: string;                // Unique identifier (UUID)
    name: string;              // Display name
    url: string;               // Streaming URL (http/https)
    genre?: string;            // Optional genre
    country?: string;          // Optional country
    bitrate?: number;          // Optional bitrate
    homepage?: string;         // Optional station homepage
    favicon?: string;          // Optional station icon URL
}

export interface PlayerState {
    isPlaying: boolean;
    currentStation: RadioStation | null;
    volume: number;            // 0-100
    isLoading: boolean;
    error: string | null;
}

export interface RadioPlayerSettings {
    stations: RadioStation[];
    lastPlayedStationId: string | null;
    volume: number;
    autoplay: boolean;
    showInStatusBar: boolean;
}
