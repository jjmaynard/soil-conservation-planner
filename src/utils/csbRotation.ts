// Crop rotation and sustainability analysis for CSB fields.
// Port of the logic that used to live in gee-api `csb_service.py`; it only needs the
// per-year CDL crop codes carried on every CSB feature (CDL2018..CDL2025).

import { CDL_CROP_CODES } from './cdlQuery'
import type { CSBFieldDetails } from '#types/geeApi'

export const CSB_YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025] as const

// Nitrogen-fixing legumes: soybeans, dry beans, chick peas, lentils, peas, clover
const LEGUME_CODES = new Set([5, 42, 51, 52, 53, 58])
// Cover / perennial forage crops: alfalfa, other hay, clover, sod/grass seed, switchgrass
const COVER_CROP_CODES = new Set([36, 37, 58, 59, 60])

// Rotation complexity (unique crops, capped at 4) palette: red, orange, green, blue
export const ROTATION_COLORS: Record<number, string> = {
  1: '#ff4444',
  2: '#ffaa00',
  3: '#44aa44',
  4: '#0066cc',
}

type CropProps = Record<string, unknown>

/** CDL codes by year from a CSB feature's properties (0 when missing). */
export function getCropsByYear(props: CropProps): Record<number, number> {
  const out: Record<number, number> = {}
  for (const year of CSB_YEARS) {
    const value = Number(props[`CDL${year}`])
    out[year] = Number.isFinite(value) && value > 0 ? value : 0
  }
  return out
}

function uniqueCropCount(codes: number[]): number {
  return new Set(codes.filter((c) => c > 0)).size
}

/** Unique non-zero crops, capped at 4 (used for map colouring). */
export function getRotationComplexity(props: CropProps): number {
  const crops = Object.values(getCropsByYear(props))
  return Math.min(Math.max(uniqueCropCount(crops), 1), 4)
}

function detectPatternType(codes: number[]): string {
  const unique = uniqueCropCount(codes)
  if (unique <= 1) return 'monoculture'
  if (unique === 2) return 'two_crop_rotation'
  if (unique === 3) return 'three_crop_rotation'
  return 'diverse_rotation'
}

function rateRotation(unique: number): string {
  if (unique <= 1) return 'poor'
  if (unique === 2) return 'fair'
  if (unique === 3) return 'good'
  return 'excellent'
}

function ratingFromScore(score: number): string {
  if (score >= 80) return 'Excellent'
  if (score >= 60) return 'Good'
  if (score >= 40) return 'Fair'
  return 'Poor'
}

export function getCropName(code: number): string {
  return CDL_CROP_CODES[code]?.name ?? (code > 0 ? `Unknown (${code})` : 'No data')
}

type RotationFields = Pick<CSBFieldDetails, 'rotation_analysis' | 'crop_names' | 'sustainability_metrics'>

/** Rotation analysis, crop names and sustainability metrics for a set of CSB feature properties. */
export function analyzeCsbRotation(props: CropProps): RotationFields {
  const byYear = getCropsByYear(props)
  const sequence = CSB_YEARS.map((y) => byYear[y])
  const unique = uniqueCropCount(sequence)

  const diversityScore = Math.min(unique * 25, 100)
  const hasCoverCrops = sequence.some((c) => COVER_CROP_CODES.has(c))
  const hasNitrogenFixers = sequence.some((c) => LEGUME_CODES.has(c))
  const coverBonus = hasCoverCrops ? 10 : 0
  const nitrogenBonus = hasNitrogenFixers ? 15 : 0
  const total = Math.min(diversityScore + coverBonus + nitrogenBonus, 100)

  const cropNames: Record<string, string> = {}
  for (const year of CSB_YEARS) cropNames[String(year)] = getCropName(byYear[year])

  return {
    rotation_analysis: {
      rotation_sequence: sequence,
      unique_crops: unique,
      pattern_type: detectPatternType(sequence),
      years_analyzed: CSB_YEARS.map(String),
      sustainability_rating: rateRotation(unique),
    },
    crop_names: cropNames,
    sustainability_metrics: {
      total_score: total,
      diversity_score: diversityScore,
      cover_crop_bonus: coverBonus,
      nitrogen_fixation_bonus: nitrogenBonus,
      rating: ratingFromScore(total),
      has_cover_crops: hasCoverCrops,
      has_nitrogen_fixers: hasNitrogenFixers,
      unique_crops_count: unique,
    },
  }
}
