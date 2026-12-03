import { BaseApi } from '../../shared/infrastructure/base-api.js';
import { WeatherCondition } from '../domain/model/weather-condition.entity.js';
import { WeatherConditionApiEndpoint } from './weather-condition-api-endpoint.js';
import { ReverseGeocodingApiEndpoint } from './reverse-geocoding-api-endpoint.js';
import { WeatherRecordApiEndpoint } from './weather-record-api-endpoint.js';

export class WeatherIntegrationApi extends BaseApi {
    #weatherConditionEndpoint;
    #reverseGeocodingEndpoint;
    #weatherRecordEndpoint;

    constructor() {
        super();

        const http = this.http;

        this.#weatherConditionEndpoint = new WeatherConditionApiEndpoint(http);
        this.#reverseGeocodingEndpoint = new ReverseGeocodingApiEndpoint(http);
        this.#weatherRecordEndpoint = new WeatherRecordApiEndpoint(http);
    }

    getWeatherConditionByCoordinates = (latitude, longitude) =>
        this.#weatherConditionEndpoint.getByCoordinates(latitude, longitude);

    getLocationName = (latitude, longitude) =>
        this.#reverseGeocodingEndpoint.getLocationName(latitude, longitude);

    /**
     * Saves in the backend the weather of a started mission.
     *
     * @param {import('../../flightOperations/domain/model/mission.entity.js').Mission} mission
     * @param {import('../../fieldManagement/domain/model/parcel.entity.js').Parcel} parcel
     * @param {{ latitude: number, longitude: number }} center - Center of the parcel.
     * @param {import('../domain/model/weather-condition.entity.js').WeatherCondition} condition
     * @returns {Promise<import('../domain/model/weather-record.entity.js').WeatherRecord>}
     */
    createWeatherRecord(mission, parcel, center, condition) {
        return this.#weatherRecordEndpoint.createRecord(mission, parcel, center, condition);
    }

    /**
     * Lists the weather records saved in the backend.
     *
     * @param {{ from?: string, to?: string, alertLevel?: string }} filters
     * @returns {Promise<import('../domain/model/weather-record.entity.js').WeatherRecord[]>}
     */
    getWeatherRecords(filters) {
        return this.#weatherRecordEndpoint.getFiltered(filters);
    }
}
