import { markRaw } from 'vue';

import { WeatherAlert } from '../domain/model/weather-alert.entity.js';
import { WeatherRecord } from '../domain/model/weather-record.entity.js';

/**
 * Converts between the backend weather record resource and the domain entities.
 */
export class WeatherRecordAssembler {

    /**
     * Builds an entity from one resource returned by the backend.
     *
     * The alerts have no id in the backend, so their position is used as id
     * because the widget needs a key for each one.
     *
     * @param {object} resource - WeatherRecordResource as returned by the API.
     * @returns {WeatherRecord}
     */
    toEntityFromResource(resource) {
        const alerts = [];

        resource.alerts.forEach(function (alert, index) {
            alerts.push(markRaw(new WeatherAlert(index + 1, alert.severity, alert.message, resource.observedAt)));
        });

        return markRaw(new WeatherRecord({
            id: resource.id,
            missionId: resource.missionId,
            missionCode: resource.missionCode,
            parcelId: resource.parcelId,
            parcelName: resource.parcelName,
            latitude: resource.latitude,
            longitude: resource.longitude,
            temperature: resource.temperature,
            humidity: resource.humidity,
            windSpeed: resource.windSpeed,
            precipitation: resource.precipitation,
            precipitationProbability: resource.precipitationProbability,
            observedAt: resource.observedAt,
            recordedAt: resource.recordedAt,
            alertLevel: resource.alertLevel,
            alerts,
        }));
    }

    /**
     * Builds the entities from the list returned by the backend.
     *
     * @param {object[]} resources
     * @returns {WeatherRecord[]}
     */
    toEntitiesFromResources(resources) {
        const records = [];

        for (const resource of resources) {
            records.push(this.toEntityFromResource(resource));
        }

        return records;
    }

    /**
     * Builds the body of the POST that saves the weather of a started mission.
     *
     * Open-Meteo returns its time without offset, so it is turned into ISO 8601
     * with offset before it is sent. If it cannot be read, the current time is used.
     *
     * @param {import('../../flightOperations/domain/model/mission.entity.js').Mission} mission
     * @param {import('../../fieldManagement/domain/model/parcel.entity.js').Parcel} parcel
     * @param {{ latitude: number, longitude: number }} center - Center of the parcel.
     * @param {import('../domain/model/weather-condition.entity.js').WeatherCondition} condition
     * @returns {object} CreateWeatherRecordResource.
     */
    toCreateResourceFrom(mission, parcel, center, condition) {
        let observedAt = new Date(condition.observedAt);

        if (Number.isNaN(observedAt.getTime())) {
            observedAt = new Date();
        }

        return {
            missionId: mission.id,
            missionCode: mission.code,
            parcelId: parcel.id,
            parcelName: parcel.name,
            latitude: center.latitude,
            longitude: center.longitude,
            temperature: condition.temperature,
            humidity: condition.humidity,
            windSpeed: condition.windSpeed,
            precipitation: condition.precipitation,
            precipitationProbability: condition.precipitationProbability,
            observedAt: observedAt.toISOString(),
        };
    }
}
