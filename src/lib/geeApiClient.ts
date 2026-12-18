// ============================================================================
// GEE API v2.1.0 Client - Unified Endpoint Architecture
// ============================================================================
// Complete client for Google Earth Engine API with RUSLE calculations,
// CSB field boundaries, terrain analysis, NDVI, drought assessment, and more.
// Reference: archived Property_Panel_Guide/gee-api-docs/nextjs-erosion-module/

import axios, { AxiosInstance, AxiosError } from 'axios'
import type { DroughtAssessmentRequest, DroughtAssessmentResponse } from '@/types/drought'
import type {
  RUSLECalculateRequest,
  RUSLEResponse,
  RFactorRequest,
  RFactorResponse,
  LSFactorRequest,
  LSFactorResponse,
  TerrainRequest,
  TerrainResponse,
  SentinelRequest,
  SentinelResponse,
  ClimateRequest,
  ClimateResponse,
  ResourceConcernRequest,
  ComprehensiveAssessment,
  ErosionAssessment,
  PondingAssessment,
  ProductivityAssessment,
  ComprehensiveFieldAssessment,
  ComprehensiveAssessmentRequest,
  CoreAssessmentResponse,
  MultitemporalAssessmentResponse,
  ProductivityCropSpecificRequest,
  ProductivityCropSpecificResponse,
  ClimateHistoryRequest,
  ClimateHistoryResponse,
  ZoneOptimizationRequest,
  ZoneOptimizationResponse,
  ZoneDelineationRequest,
  ZoneDelineationResponse,
} from '#types/geeApi'

// ============================================================================
// Configuration
// ============================================================================

export interface GEEClientConfig {
  baseURL?: string
  timeout?: number
}

interface AssessmentWktRequest {
  wkt: string
  year?: number
}

// ============================================================================
// Error Handling
// ============================================================================

export class GEEAPIError extends Error {
  constructor(
    message: string,
    public status?: number,
    public data?: any
  ) {
    super(message)
    this.name = 'GEEAPIError'
  }
}

function handleAPIError(error: unknown): never {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    const data = error.response?.data
    
    // Log full error details for debugging
    console.error('[GEE API Error]:', data)
    
    // Extract error message
    let message = 'API request failed'
    
    if (data?.detail) {
      if (Array.isArray(data.detail)) {
        // FastAPI validation errors
        message = data.detail.map((err: any) => 
          `${err.loc?.join('.') || 'Field'}: ${err.msg}`
        ).join('; ')
      } else if (typeof data.detail === 'string') {
        message = data.detail
      } else {
        message = JSON.stringify(data.detail)
      }
    } else if (error.message) {
      message = error.message
    }
    
    throw new GEEAPIError(message, status, data)
  }
  throw new GEEAPIError('An unexpected error occurred')
}

// ============================================================================
// Main API Client
// ============================================================================

class GEEAPIClient {
  private client: AxiosInstance

  constructor(config: GEEClientConfig = {}) {
    // Use local Next.js API routes as proxy to avoid CORS issues
    const baseURL = config.baseURL || 
      (typeof window !== 'undefined' ? '/api/gee' : 
        process.env.NEXT_PUBLIC_GEE_API_URL || 
        'https://gee-api-production.up.railway.app')
    
    this.client = axios.create({
      baseURL,
      timeout: config.timeout || 150000, // 150s for multi-scenario RUSLE processing
      headers: { 'Content-Type': 'application/json' },
    })

    // Request interceptor
    this.client.interceptors.request.use((config) => {
      console.log(`[GEE API] ${config.method?.toUpperCase()} ${config.url}`)
      return config
    })

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('[GEE API Error]:', error.response?.data || error.message)
        return Promise.reject(error)
      }
    )
  }

  // ==========================================================================
  // RUSLE v2.1.0 - Unified Endpoint (PRIMARY METHOD)
  // ==========================================================================

  /**
   * Calculate complete RUSLE analysis with all factors and statistics
   * This is the RECOMMENDED method - replaces old multi-endpoint approach
   * 
   * @param request - RUSLE calculation parameters including geometry and dates
   * @returns Complete RUSLE response with spatial statistics for all factors
   */
  async calculateRUSLE(request: RUSLECalculateRequest): Promise<RUSLEResponse> {
    try {
      // Log the request as-is (year should already be a number from frontend)
      console.log('[GEE API] Sending request:', {
        year: request.year,
        yearType: typeof request.year,
        startDate: request.start_date,
        endDate: request.end_date,
        wktLength: request.wkt?.length || 0,
        practices: request.conservation_practices,
        detectTerraces: request.detect_terraces,
        detectContours: request.detect_contours,
        includeScenarios: request.include_scenarios,
        includeFactorMaps: request.include_factor_maps,
        includeUncertainty: request.include_uncertainty,
        includeEvents: request.include_events,
      })
      
      const { data } = await this.client.post<RUSLEResponse>(
        '/api/rusle/calculate',
        request  // Send as-is, backend will validate
      )
      
      console.log('[GEE API] Success! Received response with soil_loss_rate:', data.soil_loss_rate_tons_acre_yr)
      
      return data
    } catch (error) {
      console.error('[GEE API] Request failed. Error details:', {
        message: (error as any)?.message,
        response: (error as any)?.response?.data,
        status: (error as any)?.response?.status,
      })
      return handleAPIError(error)
    }
  }

  // ==========================================================================
  // Individual Factor Endpoints (Optional - for specialized use)
  // ==========================================================================

  async getRFactor(request: RFactorRequest): Promise<RFactorResponse> {
    try {
      const { data } = await this.client.post<RFactorResponse>(
        '/api/rusle/r-factor',
        request
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  async getLSFactor(request: LSFactorRequest): Promise<LSFactorResponse> {
    try {
      const { data } = await this.client.post<LSFactorResponse>(
        '/api/rusle/ls-factor',
        request
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  // ==========================================================================
  // Drought Assessment (GRIDMET)
  // ==========================================================================

  async getDroughtAssessment(request: DroughtAssessmentRequest): Promise<DroughtAssessmentResponse> {
    try {
      // Send data in the request BODY, not query params
      const { data } = await this.client.post<DroughtAssessmentResponse>(
        '/api/climate/drought-assessment',
        {
          wkt: request.wkt,
          date: request.date,
          soil_awc: request.soil_awc,
          soil_texture: request.soil_texture,
          include_technical: request.include_technical ?? false,
          auto_adjust_date: request.auto_adjust_date ?? true
        }
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  // ==========================================================================
  // Resource Concerns
  // ==========================================================================

  async getResourceConcernAssessment(
    request: ResourceConcernRequest
  ): Promise<ComprehensiveAssessment> {
    try {
      const params = new URLSearchParams()
      if (request.year) params.append('year', request.year.toString())
      if (request.include_geojson !== undefined) {
        params.append('include_geojson', request.include_geojson.toString())
      }

      const { data } = await this.client.post<ComprehensiveAssessment>(
        `/api/resource-concerns/comprehensive?${params}`,
        { wkt: request.wkt }
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  async getErosionConcern(wkt: string, year?: number): Promise<ErosionAssessment> {
    try {
      const params = year ? `?year=${year}` : ''
      const { data } = await this.client.post<ErosionAssessment>(
        `/api/resource-concerns/erosion${params}`,
        { wkt }
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  async getPondingConcern(wkt: string): Promise<PondingAssessment> {
    try {
      const { data } = await this.client.post<PondingAssessment>(
        '/api/resource-concerns/ponding',
        { wkt }
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  async getProductivityConcern(wkt: string, year?: number): Promise<ProductivityAssessment> {
    try {
      const params = year ? `?year=${year}` : ''
      const { data } = await this.client.post<ProductivityAssessment>(
        `/api/resource-concerns/productivity${params}`,
        { wkt }
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  async getConcentratedFlowAssessment(request: AssessmentWktRequest): Promise<any> {
    try {
      const { data } = await this.client.post('/api/assessment/concentrated-flow', request)
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  async getSVIAssessment(request: AssessmentWktRequest): Promise<any> {
    try {
      const { data } = await this.client.post('/api/assessment/svi', request)
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  // ==========================================================================
  // Terrain Analysis
  // ==========================================================================

  async getTerrainAnalysis(request: TerrainRequest): Promise<TerrainResponse> {
    try {
      const { data } = await this.client.post<TerrainResponse>(
        '/api/terrain/polygon',
        request
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  // ==========================================================================
  // Vegetation / Sentinel-2 NDVI
  // ==========================================================================

  async getSentinelNDVI(request: SentinelRequest): Promise<SentinelResponse> {
    try {
      const { data } = await this.client.post<SentinelResponse>(
        '/api/sentinel/polygon',
        request
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  async getSentinelPointNDVI(
    lat: number,
    lon: number,
    start_date: string,
    end_date: string
  ): Promise<SentinelResponse> {
    try {
      const { data } = await this.client.get<SentinelResponse>('/api/sentinel/point', {
        params: { lat, lon, start_date, end_date },
      })
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  // ==========================================================================
  // Climate Data
  // ==========================================================================

  async getClimateAnalysis(request: ClimateRequest): Promise<ClimateResponse> {
    try {
      const { data } = await this.client.post<ClimateResponse>(
        '/api/climate/polygon',
        request
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  async getClimateHistory(request: ClimateHistoryRequest): Promise<ClimateHistoryResponse> {
    try {
      const { data } = await this.client.post<ClimateHistoryResponse>(
        '/api/climate/comprehensive',
        request,
        { timeout: 300000 }
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  async getClimatePoint(
    lat: number,
    lon: number,
    start_year: number,
    end_year: number
  ): Promise<ClimateResponse> {
    try {
      const { data } = await this.client.get<ClimateResponse>('/api/climate/point', {
        params: { lat, lon, start_year, end_year },
      })
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  // ==========================================================================
  // Comprehensive Field Assessment
  // ==========================================================================

  /**
   * Get comprehensive field assessment with all resource concerns.
   *
   * API v2.1+ serves this data from two endpoints:
   * - /api/assessment/core (non-multitemporal concerns)
   * - /api/assessment/multitemporal (soil quality + productivity)
   *
   * This method merges both responses into the legacy comprehensive shape
   * expected by existing field-analysis components.
   * @param request - WKT geometry and optional parameters
   * @returns Complete assessment with erosion, ponding, drought, productivity, SVI
   */
  async getComprehensiveAssessment(
    request: ComprehensiveAssessmentRequest
  ): Promise<ComprehensiveFieldAssessment> {
    try {
      const body: any = {
        wkt: request.wkt,
        year: request.year || new Date().getFullYear()
      }
      
      if (request.include_visualizations !== undefined) {
        body.include_visualizations = request.include_visualizations
        // Backward/forward compatibility: some API versions use include_map_layer.
        body.include_map_layer = request.include_visualizations
      }

      const [coreResult, multitemporalResult] = await Promise.allSettled([
        this.client.post<CoreAssessmentResponse>(
          '/api/assessment/core',
          body,
          { timeout: 300000 }
        ),
        this.client.post<MultitemporalAssessmentResponse>(
          '/api/assessment/multitemporal',
          body,
          { timeout: 300000 }
        )
      ])

      const core = coreResult.status === 'fulfilled' ? coreResult.value.data : null
      const multitemporal = multitemporalResult.status === 'fulfilled' ? multitemporalResult.value.data : null

      if (!core && !multitemporal) {
        const rejectionReason =
          coreResult.status === 'rejected'
            ? coreResult.reason
            : multitemporalResult.status === 'rejected'
              ? multitemporalResult.reason
              : new Error('Assessment endpoints returned no data')
        throw rejectionReason
      }

      if (!core) {
        console.warn('[GEE API] Core assessment unavailable; returning multitemporal-only merged assessment')
      }

      if (!multitemporal) {
        console.warn('[GEE API] Multitemporal assessment unavailable; returning core-only merged assessment')
      }

      const emptySoilProductivity = {
        all_crops: { mean: 0, min: 0, max: 0, std: 0 },
        corn: { mean: 0, min: 0, max: 0, std: 0 },
        soybeans: { mean: 0, min: 0, max: 0, std: 0 },
        small_grains: { mean: 0, min: 0, max: 0, std: 0 },
        cotton: { mean: 0, min: 0, max: 0, std: 0 },
        visualization: {
          all_crops: { tile_url: '', min: 0, max: 1, palette: [] },
          corn: { tile_url: '', min: 0, max: 1, palette: [] },
          soybeans: { tile_url: '', min: 0, max: 1, palette: [] },
          small_grains: { tile_url: '', min: 0, max: 1, palette: [] },
          cotton: { tile_url: '', min: 0, max: 1, palette: [] },
        },
        description: '',
      }

      const safeCore = core || {
        assessment_year: body.year,
        timestamp: new Date().toISOString(),
        erosion_risk: {
          statistics: {
            mean_risk: 0,
            min_risk: 0,
            max_risk: 0,
            std_dev: 0,
            high_risk_area_pct: 0,
          },
          risk_levels: {},
          visualization: {
            thumbnail_url: '',
            tile_url: '',
            description: '',
          },
          methodology: '',
        },
        concentrated_flow: {
          flow_metrics: {
            channel_density_m_per_ha: 0,
            convergent_area_pct: 0,
            high_gully_risk_pct: 0,
          },
          twi_stats: { mean: 0, p75: 0, p90: 0 },
          spi_stats: { mean: 0, max: 0, p90: 0, p95: 0 },
          visualization: {
            spi_tile_url: '',
            twi_tile_url: '',
            channels_tile_url: '',
            spi_thumbnail_url: '',
            description: '',
          },
          methodology: '',
        },
        ponding: {
          ponding_metrics: {
            depression_area_pct: 0,
            twi_above_12_pct: 0,
            high_ponding_risk_pct: 0,
          },
          twi_stats: { mean: 0, p75: 0, p90: 0 },
          visualization: {
            twi_tile_url: '',
            depressions_tile_url: '',
            wet_areas_tile_url: '',
            twi_thumbnail_url: '',
            description: '',
          },
          methodology: '',
        },
        drought: {
          water_balance: {
            growing_season_precip_mm: 0,
            growing_season_eto_mm: 0,
            balance_mm: 0,
          },
          drought_indices: {
            pdsi_mean: 0,
            pdsi_min: 0,
          },
          visualization: {
            water_deficit_tile_url: '',
            vpd_tile_url: '',
            deficit_thumbnail_url: '',
            description: '',
          },
          methodology: '',
        },
        soil_productivity: emptySoilProductivity,
        svi: {
          svi_metrics: {},
          visualization: {
            surface_tile_url: '',
            subsurface_drained_tile_url: '',
            subsurface_undrained_tile_url: '',
            surface_thumbnail_url: '',
            description: '',
          },
          methodology: '',
        },
      }

      const safeMultitemporal = multitemporal || {
        assessment_year: body.year,
        timestamp: new Date().toISOString(),
        soil_quality: {
          productivity_stability: {
            ndvi_peak_mean: 0,
            ndvi_peak_std: 0,
            ndvi_peak_cv: 0,
            years_analyzed: 0,
          },
        },
        productivity: {
          productivity_metrics: {
            ndvi_peak_mean: 0,
            ndvi_peak_std: 0,
          },
          yield_gap: {
            mean_gap_pct: 0,
            p75_gap_pct: 0,
            p90_gap_pct: 0,
          },
          visualization: {
            yield_gap_tile_url: '',
            mean_ndvi_tile_url: '',
            max_ndvi_tile_url: '',
            yield_gap_thumbnail_url: '',
            yield_gap_legend: undefined,
            mean_ndvi_legend: undefined,
            max_ndvi_legend: undefined,
            description: '',
          },
          methodology: '',
        },
      }

      const productivityVisualization = {
        yield_gap_tile_url: safeMultitemporal.productivity.visualization?.yield_gap_tile_url || '',
        mean_ndvi_tile_url: safeMultitemporal.productivity.visualization?.mean_ndvi_tile_url || '',
        max_ndvi_tile_url: safeMultitemporal.productivity.visualization?.max_ndvi_tile_url || '',
        yield_gap_thumbnail_url: safeMultitemporal.productivity.visualization?.yield_gap_thumbnail_url || '',
        yield_gap_legend: safeMultitemporal.productivity.visualization?.yield_gap_legend,
        mean_ndvi_legend: safeMultitemporal.productivity.visualization?.mean_ndvi_legend,
        max_ndvi_legend: safeMultitemporal.productivity.visualization?.max_ndvi_legend,
        nccpi_corn_tile_url: safeCore.soil_productivity.visualization.corn.tile_url,
        nccpi_soy_tile_url: safeCore.soil_productivity.visualization.soybeans.tile_url,
        nccpi_sg_tile_url: safeCore.soil_productivity.visualization.small_grains.tile_url,
        nccpi_cotton_tile_url: safeCore.soil_productivity.visualization.cotton.tile_url,
        nccpi_all_tile_url: safeCore.soil_productivity.visualization.all_crops.tile_url,
        description: safeMultitemporal.productivity.visualization?.description || safeCore.soil_productivity.description,
      }

      const merged: ComprehensiveFieldAssessment = {
        assessment_year: safeCore.assessment_year || safeMultitemporal.assessment_year,
        timestamp: safeCore.timestamp || safeMultitemporal.timestamp,
        erosion_risk: safeCore.erosion_risk,
        concentrated_flow: safeCore.concentrated_flow,
        ponding: safeCore.ponding,
        drought: safeCore.drought,
        soil_quality: safeMultitemporal.soil_quality,
        productivity: {
          productivity_metrics: safeMultitemporal.productivity.productivity_metrics,
          yield_gap: safeMultitemporal.productivity.yield_gap,
          nccpi_metrics: {
            corn_mean: safeCore.soil_productivity.corn.mean,
            soybean_mean: safeCore.soil_productivity.soybeans.mean,
            small_grains_mean: safeCore.soil_productivity.small_grains.mean,
            cotton_mean: safeCore.soil_productivity.cotton.mean,
            all_crops_mean: safeCore.soil_productivity.all_crops.mean,
          },
          visualization: productivityVisualization,
          methodology: safeMultitemporal.productivity.methodology || 'Merged core + multitemporal assessment',
        },
        svi: safeCore.svi,
      }

      return merged
    } catch (error) {
      return handleAPIError(error)
    }
  }

  /**
   * Get crop-specific productivity assessment using CSB rotation data
   * @param request - CSB ID and year range
   * @returns Crop-stratified productivity analysis with yield gaps per crop
   */
  async getProductivityCropSpecific(
    request: ProductivityCropSpecificRequest
  ): Promise<ProductivityCropSpecificResponse> {
    try {
      const { data } = await this.client.post<ProductivityCropSpecificResponse>(
        `/api/assessment/productivity-crop-specific`,
        request
      )
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  /**
   * Optimize the recommended number of management zones for a field.
   */
  async optimizeZones(request: ZoneOptimizationRequest): Promise<ZoneOptimizationResponse> {
    try {
      const { data } = await this.client.post<ZoneOptimizationResponse>('/api/zones/optimize', request)
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  /**
   * Delineate management zones and return zone polygons.
   */
  async delineateZones(request: ZoneDelineationRequest): Promise<ZoneDelineationResponse> {
    try {
      const { data } = await this.client.post<ZoneDelineationResponse>('/api/zones/delineate', request)
      return data
    } catch (error) {
      return handleAPIError(error)
    }
  }

  // ==========================================================================
  // Health Check
  // ==========================================================================

  /**
   * Health check endpoint
   */
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    try {
      const response = await this.client.get('/health')
      return response.data
    } catch (error) {
      throw new Error('GEE API is not available')
    }
  }
}

// ============================================================================
// Factory Function (v2.1.0 Pattern)
// ============================================================================

/**
 * Create a new GEE API client instance
 * @param config - Optional configuration (baseURL, timeout)
 * @returns GEEAPIClient instance
 */
export function createGEEClient(config?: GEEClientConfig): GEEAPIClient {
  return new GEEAPIClient(config)
}

// Export singleton for convenience
export const geeApi = createGEEClient()
