import { BaseApiEndpoint } from '../../shared/infrastructure/base-api-endpoint.js';
import { ENDPOINTS, buildUrl } from '../../config/env.js';
import { WeatherRecordAssembler } from './weather-record-assembler.js';

/**
 * Calls the backend endpoint /weather-records.
 */
export class WeatherRecordApiEndpoint extends BaseApiEndpoint {
    constructor(http) {
        super(http, buildUrl(ENDPOINTS.weatherRecords), new WeatherRecordAssembler());
    }

    /**
     * Saves the weather of a started mission.
     *
     * @param {import('../../flightOperations/domain/model/mission.entity.js').Mission} mission
     * @param {import('../../fieldManagement/domain/model/parcel.entity.js').Parcel} parcel
     * @param {{ latitude: number, longitude: number }} center - Center of the parcel.
     * @param {import('../domain/model/weather-condition.entity.js').WeatherCondition} condition
     * @returns {Promise<import('../domain/model/weather-record.entity.js').WeatherRecord>}
     */
    async createRecord(mission, parcel, center, condition) {
        const resource = this.assembler.toCreateResourceFrom(mission, parcel, center, condition);

        try {
            const response = await this.http.post(this.endpointUrl, resource, {
                headers: { 'Content-Type': 'application/json' },
            });

            return this.assembler.toEntityFromResource(response.data);
        } catch (error) {
            return this.handleError('Failed to create weather record')(error);
        }
    }

    /**
     * Lists the saved records, newest first. Empty filters are not sent.
     *
     * @param {{ from?: string, to?: string, alertLevel?: string }} filters - ISO dates and FAVORABLE, MEDIUM or HIGH.
     * @returns {Promise<import('../domain/model/weather-record.entity.js').WeatherRecord[]>}
     */
    async getFiltered(filters) {
        const params = {};

        if (filters.from) {
            params.from = filters.from;
        }

        if (filters.to) {
            params.to = filters.to;
        }

        if (filters.alertLevel) {
            params.alertLevel = filters.alertLevel;
        }

        try {
            const response = await this.http.get(this.endpointUrl, { params });

            return this.assembler.toEntitiesFromResources(response.data);
        } catch (error) {
            return this.handleError('Failed to fetch weather records')(error);
        }
    }
}
