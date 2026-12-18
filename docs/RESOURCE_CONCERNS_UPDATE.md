# Resource Concerns Mapping Update

## Summary
Successfully updated the NRCS Conservation Practice Database to map practices to the official 47 NRCS Resource Concerns instead of generic string labels.

## Changes Made

### 1. Updated Practice Data (`nrcs-conservation-practices-data.json`)
- **Updated**: 78 practices with specific resource concern IDs
- **Mapping Source**: `nrcs-resource-concerns-data.json` relatedPractices arrays
- **Unchanged**: 90 practices that weren't referenced in resource concerns data (kept original labels)

**Example transformation:**
```json
// BEFORE
{
  "code": "309",
  "name": "Agrichemical Handling Facility",
  "resourceConcerns": ["Water Quality", "Air Quality"]
}

// AFTER
{
  "code": "309",
  "name": "Agrichemical Handling Facility",
  "resourceConcerns": ["petroleum-surface-water", "petroleum-groundwater"]
}
```

### 2. Created Resource Concern Utilities (`resourceConcernUtils.ts`)
New helper functions to resolve concern IDs to display names:

- `getResourceConcernName(concernId)` - Resolves single ID to name
- `getResourceConcernNames(concernIds)` - Resolves array of IDs to names
- `getResourceConcern(concernId)` - Gets full concern object
- `getResourceConcernColor(concernId)` - Gets category color for concern

### 3. Updated UI Components
Updated all components that display practice resource concerns to show human-readable names:

**Files Updated:**
- `enhanced-page.tsx` - Added import and updated practice card display
- `ConservationPracticesModule.tsx` - Updated PracticeCard, PracticeList, and PracticeDetailModal

**Display Pattern:**
```tsx
// Shows readable name with ID as tooltip
{practice.resourceConcerns.map(concernId => (
  <span 
    key={concernId}
    className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full"
    title={concernId}  // Shows ID on hover
  >
    {getResourceConcernName(concernId)}  // Displays readable name
  </span>
))}
```

## Resource Concern Structure
The 47 official NRCS resource concerns are organized into 6 categories:

1. **Soil Resource Concerns** (11 concerns)
   - Examples: sheet-rill-erosion, wind-erosion, compaction, organic-matter-depletion

2. **Water Resource Concerns** (19 concerns)
   - Examples: nutrients-surface-water, pesticides-groundwater, sediment-surface-water

3. **Air Resource Concerns** (5 concerns)
   - Examples: particulate-matter-emissions, greenhouse-gas-emissions, objectionable-odors

4. **Plant Resource Concerns** (4 concerns)
   - Examples: plant-productivity-health, plant-structure-composition, plant-pest-pressure

5. **Animal Resource Concerns** (6 concerns)
   - Examples: terrestrial-wildlife-habitat, aquatic-habitat, inadequate-livestock-water

6. **Energy Resource Concerns** (2 concerns)
   - Examples: energy-efficiency-equipment, energy-efficiency-field-operations

## Benefits

### Data Accuracy
- ✅ Practices now reference official NRCS resource concern IDs
- ✅ Bidirectional mapping: concerns → practices AND practices → concerns
- ✅ Consistent terminology across the system

### User Experience
- ✅ Displays human-readable resource concern names
- ✅ Shows technical ID on hover for reference
- ✅ Properly categorized and filterable

### Developer Experience
- ✅ Centralized utility functions for concern name resolution
- ✅ Easy to maintain and update
- ✅ Type-safe concern ID references

## Practice Coverage
- **78 practices** have specific resource concern mappings
- **90 practices** retained original labels (not referenced in resource concerns data)
- **Total**: 168 conservation practices in database

## Examples

### Practice 340 - Cover Crop
```json
{
  "code": "340",
  "name": "Cover Crop",
  "resourceConcerns": [
    "sheet-rill-erosion",
    "wind-erosion", 
    "organic-matter-depletion",
    "soil-organism-habitat",
    "aggregate-instability",
    "naturally-available-moisture",
    "pesticides-groundwater",
    "particulate-matter-emissions",
    "greenhouse-gas-emissions"
  ]
}
```

**Displays as:**
- Sheet and rill erosion from water
- Wind-caused soil erosion
- Soil organic matter depletion
- Soil organism habitat loss or degradation
- _(etc.)_

### Practice 590 - Nutrient Management
```json
{
  "code": "590",
  "name": "Nutrient Management",
  "resourceConcerns": [
    "nutrients-surface-water",
    "nutrients-groundwater",
    "pathogens-surface-water",
    "pathogens-groundwater",
    "objectionable-odors",
    "reactive-nitrogen-emissions",
    "plant-productivity-health"
  ]
}
```

## Next Steps (Optional Enhancements)

1. **Fill Missing Mappings**: Manually map the 90 practices without automatic mappings
2. **Category Filtering**: Add ability to filter practices by resource concern category
3. **Concern Details**: Link concern chips to full concern detail pages
4. **Assessment Tools**: Integrate assessment tool recommendations with practices
5. **Land Use Filtering**: Filter practices by applicable land use types

## Files Modified
1. `nrcs-conservation-practices-data.json` - Practice data updated
2. `resourceConcernUtils.ts` - New utility file
3. `enhanced-page.tsx` - Updated imports and display
4. `ConservationPracticesModule.tsx` - Updated imports and display
5. `update_practice_concerns.py` - Script used for bulk update (can be deleted)
