/**
 * Weather saved by the backend when a fumigation mission was started.
 *
 * A record never changes after it is created, so it only exposes getters.
 * The mission code and the parcel name are the ones the mission had at that moment.
 */
export class WeatherRecord {
    #id;
    #missionId;
    #missionCode;
    #parcelId;
    #parcelName;
    #latitude;
    #longitude;
    #temperature;
    #humidity;
    #windSpeed;
    #precipitation;
    #precipitationProbability;
    #observedAt;
    #recordedAt;
    #alertLevel;
    #alerts;

    /**
     * @param {{
     *     id: number,
     *     missionId: number,
     *     missionCode: string,
     *     parcelId: number,
     *     parcelName: string,
     *     latitude: number,
     *     longitude: number,
     *     temperature: number,
     *     humidity: number,
     *     windSpeed: number,
     *     precipitation: number,
     *     precipitationProbability: number,
     *     observedAt: string,
     *     recordedAt: string,
     *     alertLevel: string,
     *     alerts: import('./weather-alert.entity.js').WeatherAlert[]
     * }} values
     */
    constructor(values) {
        this.#id = values.id;
        this.#missionId = values.missionId;
        this.#missionCode = values.missionCode;
        this.#parcelId = values.parcelId;
        this.#parcelName = values.parcelName;
        this.#latitude = values.latitude;
        this.#longitude = values.longitude;
        this.#temperature = values.temperature;
        this.#humidity = values.humidity;
        this.#windSpeed = values.windSpeed;
        this.#precipitation = values.precipitation;
        this.#precipitationProbability = values.precipitationProbability;
        this.#observedAt = values.observedAt;
        this.#recordedAt = values.recordedAt;
        this.#alertLevel = values.alertLevel;
        this.#alerts = values.alerts;
    }

    get id() {
        return this.#id;
    }

    get missionId() {
        return this.#missionId;
    }

    get missionCode() {
        return this.#missionCode;
    }

    get parcelId() {
        return this.#parcelId;
    }

    get parcelName() {
        return this.#parcelName;
    }

    get latitude() {
        return this.#latitude;
    }

    get longitude() {
        return this.#longitude;
    }

    get temperature() {
        return this.#temperature;
    }

    get humidity() {
        return this.#humidity;
    }

    get windSpeed() {
        return this.#windSpeed;
    }

    get precipitation() {
        return this.#precipitation;
    }

    get precipitationProbability() {
        return this.#precipitationProbability;
    }

    get observedAt() {
        return this.#observedAt;
    }

    get recordedAt() {
        return this.#recordedAt;
    }

    /** @returns {string} FAVORABLE, MEDIUM or HIGH. */
    get alertLevel() {
        return this.#alertLevel;
    }

    get alerts() {
        return this.#alerts;
    }
}
