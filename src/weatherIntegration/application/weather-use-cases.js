import { markRaw } from 'vue';

import { WeatherIntegrationApi } from '../infrastructure/weather-integration-api.js';
import { WeatherAlert } from '../domain/model/weather-alert.entity.js';
import { ALERT_RULES, isSuitable as isSuitableForSpraying } from '../domain/model/weather-rules.js';
import { getPolygonCenter } from '../domain/services/polygon-center.service.js';
import { ParcelaUseCases } from '../../fieldManagement/application/parcela-use-cases.js';
import { parsePolygonVertices } from '../../fieldManagement/domain/services/parcel-geometry.service.js';

export class WeatherUseCases {
    #api;
    #parcelUseCases;

    constructor(api = new WeatherIntegrationApi(), parcelUseCases = new ParcelaUseCases()) {
        this.#api = api;
        this.#parcelUseCases = parcelUseCases;
    }

    getWeatherCondition = async (latitude, longitude, location) => {
        const [condition, name] = await Promise.all([
            this.#api.getWeatherConditionByCoordinates(latitude, longitude),
            location,
        ]);
        condition.location = name;
        condition.alerts = this.evaluateConditions(condition);
        return condition;
    };

    getLocationName = (latitude, longitude) => {
        const coordinates = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
        return this.#api.getLocationName(latitude, longitude)
            .then(name => name || coordinates)
            .catch(() => coordinates);
    };

    evaluateConditions = (weather) =>
        ALERT_RULES.filter(rule => rule.applies(weather)).map((rule, index) =>
            markRaw(new WeatherAlert(index + 1, rule.severity, rule.message, weather.observedAt)));

    isSuitable = (weather) => isSuitableForSpraying(weather);

    /**
     * Saves in the backend the weather of the parcel of a mission that was just started.
     *
     * The parcel and its corners come from Field Management, which is only read here.
     * The weather is read from Open-Meteo for the center of the parcel.
     *
     * @param {import('../../flightOperations/domain/model/mission.entity.js').Mission} mission
     * @returns {Promise<import('../domain/model/weather-record.entity.js').WeatherRecord>}
     */
    async recordMissionWeather(mission) {
        if (!mission.parcelId) {
            throw new Error('The mission has no parcel.');
        }

        const parcel = await this.#parcelUseCases.getParcel(mission.parcelId);

        const polygon = parsePolygonVertices(parcel.geometry);
        if (!polygon.valid) {
            throw new Error('The parcel has no valid geometry.');
        }

        const center = getPolygonCenter(polygon.vertices);

        const condition = await this.#api.getWeatherConditionByCoordinates(center.latitude, center.longitude);

        return this.#api.createWeatherRecord(mission, parcel, center, condition);
    }

    /**
     * Lists the weather records saved when missions were started.
     *
     * @param {{ from?: string, to?: string, alertLevel?: string }} filters
     * @returns {Promise<import('../domain/model/weather-record.entity.js').WeatherRecord[]>}
     */
    getWeatherRecords(filters) {
        return this.#api.getWeatherRecords(filters);
    }
}
