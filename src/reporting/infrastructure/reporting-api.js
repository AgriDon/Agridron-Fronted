import { BaseApi } from '@/shared/infrastructure/base-api.js'
import { ENDPOINTS, buildUrl } from '@/config/env.js'

/**
 * Infrastructure HTTP client for Reporting & Analytics Bounded Context.
 */
export class ReportingApi extends BaseApi {
  /**
   * Fetch all recorded missions
   * @returns {Promise<any[]>}
   */
  async getMissions() {
    const response = await this.http.get(buildUrl(ENDPOINTS.missions))
    return response.data
  }

  /**
   * Fetch all parcels for area and geometry enrichment
   * @returns {Promise<any[]>}
   */
  async getParcels() {
    const response = await this.http.get(buildUrl(ENDPOINTS.parcels))
    return response.data
  }

  /**
   * Fetch agrochemical inventory & usage data
   * @returns {Promise<any[]>}
   */
  async getChemicals() {
    const response = await this.http.get(buildUrl(ENDPOINTS.chemicals))
    return response.data
  }

  /**
   * Fetch performance and operational indicators
   * @param {Object} [params]
   * @returns {Promise<any>}
   */
  async getPerformanceIndicators(params = {}) {
    const response = await this.http.get(buildUrl(ENDPOINTS.performanceIndicators), { params })
    return response.data
  }

  /**
   * Fetch aggregated operational metrics and supply usage
   * @param {Object} [params]
   * @returns {Promise<any>}
   */
  async getOperationalMetrics(params = {}) {
    const response = await this.http.get(buildUrl(ENDPOINTS.operationalMetrics), { params })
    return response.data
  }

  /**
   * Fetch technical mission reports
   * @param {Object} [params]
   * @returns {Promise<any[]>}
   */
  async getMissionReports(params = {}) {
    const response = await this.http.get(buildUrl(ENDPOINTS.missionReports), { params })
    return response.data
  }

  /**
   * Fetch one technical mission report by mission ID
   * @param {number|string} missionId
   * @returns {Promise<any>}
   */
  async getMissionReportById(missionId) {
    const response = await this.http.get(`${buildUrl(ENDPOINTS.missionReports)}/${missionId}`)
    return response.data
  }
}
