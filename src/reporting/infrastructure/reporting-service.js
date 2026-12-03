import { ReportingApi } from './reporting-api.js'
import { MissionReportAssembler } from './mission-report-assembler.js'

/**
 * Service orchestrating reporting queries against AnalyticsReporting backend endpoints.
 */
export class ReportingService {
  /** @type {ReportingApi} */
  #api

  /** @type {MissionReportAssembler} */
  #assembler

  constructor() {
    this.#api = new ReportingApi()
    this.#assembler = new MissionReportAssembler()
  }

  /**
   * Fetch all technical mission reports from /api/v1/mission-reports
   * @param {Object} [params]
   * @returns {Promise<import('../domain/model/mission-report.entity.js').MissionReportEntity[]>}
   */
  async getMissionHistory(params = {}) {
    const reports = await this.#api.getMissionReports(params)
    return this.#assembler.toEntitiesFromMissionReports(reports)
  }

  /**
   * Fetch agrochemical consumption records from /api/v1/operational-metrics
   * @param {Object} [params]
   * @returns {Promise<import('../domain/model/supply-usage.entity.js').SupplyUsageEntity[]>}
   */
  async getSupplyUsage(params = {}) {
    const metrics = await this.#api.getOperationalMetrics(params)
    return this.#assembler.toSupplyEntities(metrics?.supplyUsage || [])
  }

  /**
   * Fetch operational and efficiency savings indicators from /api/v1/performance-indicators
   * @param {Object} [params]
   * @returns {Promise<import('../domain/model/savings-metric.entity.js').SavingsMetricEntity>}
   */
  async getSavingsMetrics(params = {}) {
    const indicators = await this.#api.getPerformanceIndicators(params)
    return this.#assembler.toSavingsMetricEntity(indicators)
  }
}
