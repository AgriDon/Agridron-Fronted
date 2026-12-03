import { markRaw } from 'vue'
import { MissionReportEntity } from '../domain/model/mission-report.entity.js'
import { SupplyUsageEntity } from '../domain/model/supply-usage.entity.js'
import { SavingsMetricEntity } from '../domain/model/savings-metric.entity.js'

/**
 * Assembler to convert AnalyticsReporting API responses into domain entities for Reporting.
 */
export class MissionReportAssembler {
  /**
   * Maps MissionReportResource items from /api/v1/mission-reports to MissionReportEntity instances.
   * @param {any[]} resources
   * @returns {MissionReportEntity[]}
   */
  toEntitiesFromMissionReports(resources = []) {
    return (resources || []).map(res => {
      const parcelName =
        res.parcelName && res.crop && !res.parcelName.includes(res.crop)
          ? `${res.parcelName} - ${res.crop}`
          : res.parcelName || ''

      return markRaw(
        new MissionReportEntity({
          id: res.id,
          code: res.code,
          missionId: res.missionId ?? res.id,
          farmName: res.farmName ?? '',
          parcelName,
          crop: res.crop ?? '',
          date: res.date ?? '',
          status: res.status ?? 'PLANNED',
          missionStatus: res.missionStatus ?? '',
          area: res.area ?? 0,
          operator: res.operator ?? '',
          treatmentType: res.treatmentType ?? '',
          product: res.product ?? '',
          dose: res.dose != null ? `${res.dose} L/ha` : '',
          appliedVolume: res.appliedVolume ?? 0,
          progress: res.progress ?? 0,
          observations: res.observations ?? '',
          startedAt: res.startedAt ?? null,
          completedAt: res.completedAt ?? null,
          flightHours: res.flightHours ?? 0
        })
      )
    })
  }

  /**
   * Maps SupplyUsageResource items from /api/v1/operational-metrics to SupplyUsageEntity instances.
   * @param {any[]} supplyUsageResources
   * @returns {SupplyUsageEntity[]}
   */
  toSupplyEntities(supplyUsageResources = []) {
    return (supplyUsageResources || []).map(chem =>
      markRaw(
        new SupplyUsageEntity({
          id: chem.id,
          name: chem.name ?? '',
          type: chem.type ?? '',
          appliedTotal: chem.appliedTotal ?? 0,
          stockLiters: chem.stockLiters ?? 0,
          minimumStockLiters: chem.minimumStockLiters ?? 0,
          expirationDate: chem.expirationDate ?? ''
        })
      )
    )
  }

  /**
   * Maps PerformanceIndicatorsResource from /api/v1/performance-indicators to SavingsMetricEntity.
   * @param {any} resource
   * @returns {SavingsMetricEntity}
   */
  toSavingsMetricEntity(resource = {}) {
    return new SavingsMetricEntity({
      treatedHectares: resource?.treatedHectares ?? 0,
      totalFlightHours: resource?.totalFlightHours ?? 0,
      waterSavedLiters: resource?.waterSavedLiters ?? 0,
      waterSavingsPercent: resource?.waterSavingsPercent ?? 0,
      chemicalSavedLiters: resource?.chemicalSavedLiters ?? 0,
      chemicalSavingsPercent: resource?.chemicalSavingsPercent ?? 0,
      costSavedUsd: resource?.costSavedUsd ?? 0,
      averageTimePerHectareMin: resource?.averageTimePerHectareMin ?? 0,
      completedMissionsCount: resource?.completedMissionsCount ?? 0
    })
  }
}
