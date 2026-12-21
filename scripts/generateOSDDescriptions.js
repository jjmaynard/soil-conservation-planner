// Script to process all OSD text files and create a JSON database
// Run with: node scripts/generateOSDDescriptions.js

const fs = require('fs');
const path = require('path');

const OSD_SOURCE_DIR = path.join(__dirname, '..', 'data', 'osd-source');
const OUTPUT_FILE = process.env.OSD_OUTPUT_FILE ||
  path.join(__dirname, '..', 'public', 'data', 'osd-descriptions.json');

// Parse OSD text file
function parseOSDText(fileContent, seriesName) {
  const lines = fileContent.split('\n');
  
  const description = extractFirstDescription(lines);
  const rangeInCharacteristics = extractSection(lines, 'RANGE IN CHARACTERISTICS');
  const geographicSetting = extractSection(lines, 'GEOGRAPHIC SETTING');
  // Older files head this section "DRAINAGE AND PERMEABILITY", newer ones
  // "DRAINAGE AND SATURATED HYDRAULIC CONDUCTIVITY"
  const drainageAndPermeability =
    extractSection(lines, 'DRAINAGE AND PERMEABILITY') ||
    extractSection(lines, 'DRAINAGE AND SATURATED HYDRAULIC CONDUCTIVITY');
  const useAndVegetation = extractSection(lines, 'USE AND VEGETATION');
  
  let fullDescription = formatForGeneralAudience({
    seriesName,
    description,
    rangeInCharacteristics,
    geographicSetting,
    drainageAndPermeability,
    useAndVegetation,
  });
  
  // Too short to be a real description (for example "These are soils." or a lone "Slope-5 percent" line)
  if (!fullDescription || !description || description.length < 80) {
    const generated = describeFromKeyValueLines(lines, seriesName);
    if (generated) {
      // Keep the land use, drainage and location paragraphs already built; drop the stub
      const kept = fullDescription.split('\n\n').filter(p => /^(Land use:|These soils are typically|This soil|Water drains)/.test(p));
      fullDescription = [generated, ...kept].join('\n\n');
    }
  }

  // Extract range characteristics as a structured list
  const rangeCharacteristicsList = rangeInCharacteristics ? 
    extractRangeCharacteristicsList(rangeInCharacteristics) : null;
  
  return { fullDescription, rangeCharacteristics: rangeCharacteristicsList };
}

// Drop trailing punctuation and stray periods left by the source ("deep or very deep.,")
function cleanValue(v) {
  return v.replace(/\s+/g, ' ').replace(/\.(?=[,;\s)]|$)/g, '').replace(/[,;\s]+$/, '').trim();
}

// Some files have no descriptive paragraph; they list "DEPTH CLASS: Very deep" style lines
// before the typical pedon, or only carry "Landform: ..." style lines inside the
// GEOGRAPHIC SETTING, DRAINAGE and RANGE sections. Build a few sentences from those.
// The first value found for a key wins, so lines before the typical pedon take precedence.
function describeFromKeyValueLines(lines, seriesName) {
  const kv = {};
  for (const line of lines) {
    const t = line.trim();
    // "Key: value", "Key--value" and the sloppy "Key-value" forms all occur
    const m = t.match(/^([A-Za-z][A-Za-z ()]*?)\s*(?::|--|-)\s*(.+)$/);
    const key = m && m[1].trim().toUpperCase();
    if (m && !kv[key]) kv[key] = cleanValue(m[2]);
  }
  const get = (prefix) => {
    const key = Object.keys(kv).find(k => k.startsWith(prefix));
    return key ? kv[key] : '';
  };
  const depth = get('DEPTH CLASS').toLowerCase();
  let drainage = get('DRAINAGE CLASS').toLowerCase();
  // Some files give just the class name ("Well")
  if (drainage && !/drain/.test(drainage)) drainage += ' drained';
  const parent = get('PARENT MATERIAL KIND') || get('PARENT MATERIAL');
  const landform = get('LANDFORM');
  const slope = get('SLOPE');
  const temp = get('MEAN ANNUAL AIR TEMPERATURE').replace(/^-\s+/, '').replace(/^about\s+/i, '');
  const precip = get('MEAN ANNUAL PRECIPITATION').replace(/^-\s+/, '').replace(/^about\s+/i, '');
  if (!depth && !drainage && !parent && !landform && !slope && !temp && !precip) return '';

  const name = seriesName.charAt(0).toUpperCase() + seriesName.slice(1).toLowerCase();
  const traits = [depth, drainage].filter(Boolean).join(', ');
  let text = `The ${name} series consists of ${traits ? traits + ' ' : ''}soils`;
  if (parent) text += ` that formed in ${simplifyTechnicalTerms(parent.toLowerCase())}`;
  text += '.';
  if (landform) text += ` They are on ${simplifyTechnicalTerms(landform.toLowerCase()).replace(/\.$/, '')}.`;
  if (slope) text += ` Slopes are ${slope.toLowerCase().replace(/\.$/, '')}.`;
  if (precip) text += ` Mean annual precipitation is about ${precip.replace(/\.$/, '')}.`;
  if (temp) text += ` Mean annual air temperature is about ${temp.replace(/\.$/, '')}.`;
  return text;
}

function extractFirstDescription(lines) {
  let foundSeriesLine = false;
  const descriptionLines = [];
  const structuredData = {};
  
  for (const line of lines) {
    if (line.trim().endsWith('SERIES')) {
      foundSeriesLine = true;
      continue;
    }
    
    if (foundSeriesLine && line.trim() === '') {
      continue;
    }
    
    if (foundSeriesLine && line.trim() !== '') {
      // Check if this is an all-caps section header (TAXONOMIC CLASS:, TYPICAL PEDON:, etc.)
      // Look for pattern: ALL CAPS WORDS followed by colon
      const headerMatch = line.trim().match(/^([A-Z\s]+):.*$/);
      if (headerMatch && headerMatch[1].trim().length > 5) {
        // This is a section header, stop reading description
        break;
      }
      
      // Check if this is structured data (Landscape--, Landform--, etc.)
      if (line.includes('--')) {
        const [key, value] = line.split('--').map(s => s.trim());
        if (key && value) {
          structuredData[key.toLowerCase().replace(/\s+/g, '_')] = value;
        }
      } 
      // Check if this is key: value format (Depth class: very deep, etc.)
      else if (line.includes(':') && !line.match(/^[A-Z\s]+:/) && line.trim().indexOf(':') < 30) {
        const colonIndex = line.indexOf(':');
        const key = line.substring(0, colonIndex).trim();
        const value = line.substring(colonIndex + 1).trim();
        if (key && value && key.length < 30) {
          structuredData[key.toLowerCase().replace(/\s+/g, '_')] = value;
        }
      }
      else {
        // Regular description text
        descriptionLines.push(line.trim());
      }
    }
  }
  
  // If we have a regular description, return it
  if (descriptionLines.length > 0) {
    return descriptionLines.join(' ').trim();
  }
  
  // Otherwise, synthesize from structured data
  if (Object.keys(structuredData).length > 0) {
    // Build a natural description from structured data
    let description = 'These are ';
    
    // Depth and drainage
    const characteristics = [];
    if (structuredData.depth_class) {
      characteristics.push(structuredData.depth_class);
    }
    if (structuredData.drainage_class) {
      characteristics.push(structuredData.drainage_class);
    }
    
    if (characteristics.length > 0) {
      description += characteristics.join(', ') + ' soils';
    } else {
      description += 'soils';
    }
    
    // Formation/parent material - simplified language
    if (structuredData.parent_material) {
      let material = structuredData.parent_material
        .replace(/alluvium/gi, 'river sediments')
        .replace(/colluvium/gi, 'hillslope sediments')
        .replace(/lacustrine/gi, 'lake sediments')
        .replace(/eolian/gi, 'wind-deposited sediments');
      description += ` that formed in ${material}`;
    }
    
    // Location
    if (structuredData.landform) {
      let landform = structuredData.landform.toLowerCase();
      description += `. They are found on ${landform}`;
    }
    
    // Slopes
    if (structuredData.slopes) {
      let slopes = structuredData.slopes.toLowerCase();
      description += ` with ${slopes} slopes`;
    }
    
    // Climate
    const climate = [];
    if (structuredData.mean_annual_precipitation) {
      climate.push(`rainfall of ${structuredData.mean_annual_precipitation}`);
    }
    if (structuredData.mean_annual_temperature) {
      climate.push(`average temperatures of ${structuredData.mean_annual_temperature}`);
    }
    
    if (climate.length > 0) {
      description += `. The climate provides ${climate.join(' and ')}`;
    }
    
    description += '.';
    return description;
  }
  
  return '';
}

// A section header is either an all-caps line on its own ("GEOGRAPHIC SETTING")
// or an all-caps label followed by a colon, with or without text after it
// ("GEOGRAPHIC SETTING:  Dredge soils are on alluvial fans...").
function isSectionHeaderLine(trimmedLine) {
  if (/^[A-Z][A-Z0-9 &,()\/'-]{3,}:/.test(trimmedLine)) return true;
  return trimmedLine.length > 5 &&
    /^[A-Z\s:]+$/.test(trimmedLine) &&
    trimmedLine === trimmedLine.toUpperCase();
}

function extractSection(lines, sectionHeader) {
  let inSection = false;
  const sectionLines = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmedLine = lines[i].trim();

    if (!inSection) {
      if (trimmedLine === sectionHeader || trimmedLine.startsWith(sectionHeader + ':')) {
        inSection = true;
        const rest = trimmedLine.slice(sectionHeader.length).replace(/^\s*:\s*/, '').trim();
        if (rest) sectionLines.push(rest);
      }
      continue;
    }

    // The next header ends the section
    if (isSectionHeaderLine(trimmedLine) && !trimmedLine.includes('--')) break;
    if (trimmedLine !== '') sectionLines.push(trimmedLine);
  }

  return sectionLines.join(' ').replace(/\s+/g, ' ').trim();
}

function formatForGeneralAudience(data) {
  const paragraphs = [];
  
  // 1. First paragraph description
  if (data.description) {
    paragraphs.push(simplifyTechnicalTerms(data.description));
  }
  
  // 2. Geographic setting (location and climate)
  // (Range characteristics now stored separately as structured data)
  if (data.geographicSetting) {
    const locationInfo = extractLocationInfo(data.geographicSetting);
    const climateInfo = extractClimateInfo(data.geographicSetting);
    
    if (locationInfo || climateInfo) {
      let geoParagraph = 'These soils are typically found';
      if (locationInfo) geoParagraph += ` ${locationInfo}`;
      if (climateInfo) geoParagraph += `. ${climateInfo}`;
      paragraphs.push(geoParagraph);
    }
  }
  
  // 3. Drainage and permeability
  if (data.drainageAndPermeability) {
    const drainage = simplifyDrainageInfo(data.drainageAndPermeability);
    if (drainage) paragraphs.push(drainage);
  }
  
  // 4. Use and vegetation
  if (data.useAndVegetation) {
    const uses = simplifyUseInfo(data.useAndVegetation);
    if (uses) paragraphs.push(uses);
  }
  
  return paragraphs.join('\n\n');
}

function simplifyTechnicalTerms(text) {
  const replacements = {
    'lacustrine deposits': 'lake sediments',
    'alluvium': 'river sediments',
    'colluvium': 'hillslope sediments',
    'eolian': 'wind-deposited',
    'smectitic': 'clay-rich',
    'vertic': 'shrink-swell clay',
  };
  
  let simplified = text;
  for (const [technical, simple] of Object.entries(replacements)) {
    simplified = simplified.replace(new RegExp(technical, 'gi'), simple);
  }
  
  return simplified;
}

// Newer files write the range section as "Key: value" lines ("Soil Reaction: Very strongly
// acid to neutral", "Depth to Bedrock: Greater than 102 cm (40 inches)"). The patterns below
// handle the older prose; the helpers here are tried only when those find nothing.
const REACTION_CLASS = '(?:ultra acid|extremely acid|very strongly acid|strongly acid|moderately acid|slightly acid|mildly acid|neutral|slightly alkaline|mildly alkaline|moderately alkaline|strongly alkaline|very strongly alkaline)';

function colonReaction(rangeText) {
  const m = rangeText.match(new RegExp(`(?:soil reaction|reaction class|reaction)\\s*:\\s*(${REACTION_CLASS}(?:\\s+(?:to|or|through)\\s+${REACTION_CLASS})?)`, 'i'));
  return m ? m[1].replace(/\s+/g, ' ').toLowerCase() : null;
}

// Reads the value after "<label>:" up to the next "Key:" label, a semicolon or a sentence end.
// The label is matched without regard to case; the next-key test needs a capital letter, so it
// is applied to the original text.
function colonValue(rangeText, labelPattern) {
  const label = rangeText.match(new RegExp(`(?:${labelPattern})\\s*:\\s*`, 'i'));
  if (!label) return null;
  const rest = rangeText.slice(label.index + label[0].length);
  const end = rest.search(/\.(?:\s|$)|;|\s+[A-Z][A-Za-z()\/ -]{2,40}:/);
  let v = (end === -1 ? rest : rest.slice(0, end)).replace(/\s+/g, ' ').trim();
  // Cut off whatever sentence or label follows the measurement
  v = v.replace(/\s+(?!(?:Greater|More|Less|Fahrenheit|Celsius)\b)[A-Z][a-z]+.*$/, '')
       .replace(/[.,;]?\s*,?\s+(?:and|but|where|with|the)\b.*$/, '')
       .replace(/[.,;\s]+$/, '');
  // Keep real measurements ("20 to 40 inches", "Greater than 60 inches"); drop prose
  if (!/\d/.test(v) || v.length > 70 || v.includes(':') || !/^(?:\d|(?:greater|more|less|deeper|over)\b)/i.test(v)) return null;
  return v;
}

function extractRangeCharacteristicsList(rangeText) {
  // Extract key soil characteristics as a structured list
  const characteristics = [];
  
  // Mean annual soil temperature
  const soilTempMatch = rangeText.match(/mean annual soil temperature[^\d]+(\d+ to \d+)(?:\s*degrees\s*([CF]))?/i);
  if (soilTempMatch) {
    characteristics.push({
      property: 'Soil Temperature',
      value: soilTempMatch[2] ? `${soilTempMatch[1]} degrees ${soilTempMatch[2].toUpperCase()}` : soilTempMatch[1],
      importance: 'Affects plant growth and microbial activity'
    });
  }
  
  if (!soilTempMatch) {
    const t = colonValue(rangeText, '(?:mean annual )?soil temperature');
    if (t) characteristics.push({
      property: 'Soil Temperature',
      value: t,
      importance: 'Affects plant growth and microbial activity'
    });
  }

  // Clay content
  const clayMatch = rangeText.match(/clay content[^\d]+(\d+ to \d+) percent/i);
  if (clayMatch) {
    characteristics.push({
      property: 'Clay Content',
      value: `${clayMatch[1]} percent`,
      importance: 'Affects water retention and workability'
    });
  }
  
  // Moisture regime
  if (rangeText.toLowerCase().includes('usually moist')) {
    characteristics.push({
      property: 'Moisture Regime',
      value: 'Typically maintains moisture',
      importance: 'Good water availability for crops'
    });
  } else {
    const dryMatch = rangeText.match(/dry (?:for |in )(\d+ to \d+) (?:consecutive )?days/i);
    if (dryMatch) {
      characteristics.push({
        property: 'Dry Period',
        value: `${dryMatch[1]} days`,
        importance: 'May require irrigation during dry periods'
      });
    }
  }
  
  // pH/Reaction
  const phMatch = rangeText.match(/reaction[^\d:]*(strongly acid|moderately acid|slightly acid|neutral|slightly alkaline|moderately alkaline|strongly alkaline)/i);
  if (phMatch) {
    characteristics.push({
      property: 'Soil Reaction',
      value: phMatch[1],
      importance: 'Affects nutrient availability and crop selection'
    });
  } else {
    const phNumMatch = rangeText.match(/(?:pH|reaction)[^\d]+([\d.]+ to [\d.]+)/i);
    if (phNumMatch) {
      const phRange = phNumMatch[1];
      const phValues = phRange.split(' to ').map(v => parseFloat(v));
      if (phValues.every(v => v >= 3 && v <= 10)) {
        characteristics.push({
          property: 'Soil pH',
          value: phRange,
          importance: 'Affects nutrient availability and crop selection'
        });
      }
    }
    if (!characteristics.some(c => c.property === 'Soil pH') && colonReaction(rangeText)) {
      characteristics.push({
        property: 'Soil Reaction',
        value: colonReaction(rangeText),
        importance: 'Affects nutrient availability and crop selection'
      });
    }
  }
  
  // Depth to restrictive layer
  const depthMatch = rangeText.match(/depth to [\w\s]+ (?:is |ranges from )(\d+ to \d+)(?:\s+(inches|centimeters|cm|feet|meters))?/i);
  if (depthMatch) {
    characteristics.push({
      property: 'Depth to Restrictive Layer',
      value: depthMatch[2] ? `${depthMatch[1]} ${depthMatch[2]}` : depthMatch[1],
      importance: 'Affects root development'
    });
  }
  
  if (!depthMatch) {
    const d = colonValue(rangeText, 'depth to (?:a )?(?:bedrock|lithic contact|paralithic contact|densic contact|restrictive layer|permafrost)');
    if (d) characteristics.push({
      property: 'Depth to Restrictive Layer',
      value: d,
      importance: 'Affects root development'
    });
  }

  return characteristics.length > 0 ? characteristics : null;
}

function extractLocationInfo(geographicText) {
  const landformMatch = geographicText.match(/on\s+([\w\s,]+?)\./i);
  return landformMatch ? `on ${landformMatch[1].toLowerCase()}` : '';
}

function extractClimateInfo(geographicText) {
  const climateInfo = [];
  
  const precipMatch = geographicText.match(/mean annual precipitation is (\d+\s+to\s+\d+\s+inches)/i);
  if (precipMatch) climateInfo.push(`The climate provides ${precipMatch[1]} of annual rainfall`);
  
  const tempMatch = geographicText.match(/mean annual (?:air )?temperature is (\d+\s+to\s+\d+\s+degrees\s+F)/i);
  if (tempMatch) climateInfo.push(`average temperatures of ${tempMatch[1]}`);
  
  const frostMatch = geographicText.match(/frost-free (?:period|season) is (\d+\s+to\s+\d+\s+days)/i);
  if (frostMatch) climateInfo.push(`a growing season of ${frostMatch[1]}`);
  
  return climateInfo.length > 0 ? climateInfo.join(', ') + '.' : '';
}

// Newer files list "Drainage Class (Agricultural): Well drained", sometimes just "Well",
// and give conductivity as "Saturated Hydraulic Conductivity Class: Moderately low".
function normalizeDrainageText(drainageText) {
  let text = drainageText;
  const cls = text.match(/drainage class[^:]*:\s*(.*?)(?=\s+(?:Internal|Index|Flooding|Ponding|Saturated|Permeability|Shrink|Depth)\b|$)/i);
  if (cls) {
    const value = cls[1].replace(/[.\s]+$/, '');
    if (value && !/drain/i.test(value)) text = text.replace(cls[0], `${cls[0].slice(0, cls[0].length - cls[1].length)}${value} drained.`);
  }
  const ksat = text.match(/saturated hydraulic conductivity class[^:]*:\s*([A-Za-z ]+?)(?:[.\s]*(?=\s+(?:Permeability|Shrink|Flooding|Ponding|Index)\b)|[.\s]*$)/i);
  if (ksat && !/\bto\b|\bor\b/i.test(ksat[1])) {
    const k = ksat[1].toLowerCase().trim();
    if (/^(very low|low|moderately low)$/.test(k)) text += ' slow permeability';
    else if (/^(moderately high|high|very high)$/.test(k)) text += ' [ksat-fast]';
    else if (k === 'moderate') text += ' moderate permeability';
  }
  return text;
}

function simplifyDrainageInfo(drainageText) {
  const info = [];
  const text = normalizeDrainageText(drainageText).toLowerCase();

  // Most specific class first: "poorly drained" is inside "very poorly" and "somewhat poorly",
  // and "well drained" is inside "moderately well" and "somewhat excessively".
  if (text.includes('very poorly drained')) {
    info.push('This soil stays wet for long periods');
  } else if (text.includes('somewhat poorly drained')) {
    info.push('This soil is wet for part of the year');
  } else if (text.includes('poorly drained')) {
    info.push('This soil tends to stay wet');
  } else if (text.includes('moderately well drained')) {
    info.push('Water drains at a moderate rate');
  } else if (text.includes('somewhat excessively drained')) {
    info.push('Water drains quickly through this soil');
  } else if (text.includes('excessively drained')) {
    info.push('Water drains very quickly through this soil');
  } else if (text.includes('well drained')) {
    info.push('Water drains readily through this soil');
  }

  if (text.includes('slow permeability')) {
    info.push('water moves slowly through the soil');
  } else if (text.includes('[ksat-fast]')) {
    info.push('water moves quickly through the soil');
  } else if (text.includes('moderate permeability')) {
    info.push('water moves at a moderate pace');
  }

  return info.length > 0 ? info.join(', ') + '.' : '';
}

function simplifyUseInfo(useText) {
  const info = [];
  
  if (useText.toLowerCase().includes('crop')) info.push('suitable for crop production');
  if (useText.toLowerCase().includes('pasture') || useText.toLowerCase().includes('grazing')) {
    info.push('used for pasture and grazing');
  }
  if (useText.toLowerCase().includes('hay')) info.push('suitable for hay production');
  if (useText.toLowerCase().includes('range')) info.push('used as rangeland');
  
  const vegMatch = useText.match(/(?:vegetation is|native plants)[^.]*\./i);
  if (vegMatch) {
    const vegText = vegMatch[0].split(/vegetation is|native plants/i)[1];
    if (vegText) info.push('Native vegetation includes' + vegText);
  }
  
  return info.length > 0 ? 'Land use: ' + info.join('; ') + '.' : '';
}

// Main processing function
async function processAllOSDFiles() {
  console.log('Starting OSD text file processing...');
  console.log(`Source directory: ${OSD_SOURCE_DIR}`);
  console.log(`Output file: ${OUTPUT_FILE}`);
  
  const descriptions = {};
  let processedCount = 0;
  let errorCount = 0;
  
  const subdirs = fs.readdirSync(OSD_SOURCE_DIR, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name);
  
  console.log(`Found ${subdirs.length} subdirectories`);
  
  for (const subdir of subdirs) {
    const subdirPath = path.join(OSD_SOURCE_DIR, subdir);
    const files = fs.readdirSync(subdirPath).filter(file => file.endsWith('.txt'));
    
    console.log(`Processing ${subdir}/: ${files.length} files`);
    
    for (const file of files) {
      try {
        const filePath = path.join(subdirPath, file);
        const seriesName = path.basename(file, '.txt');
        const content = fs.readFileSync(filePath, 'utf-8');
        
        const parsed = parseOSDText(content, seriesName);
        
        descriptions[seriesName.toUpperCase()] = {
          series: seriesName.toUpperCase(),
          description: parsed.fullDescription,
          rangeCharacteristics: parsed.rangeCharacteristics,
          lastUpdated: new Date().toISOString(),
        };
        
        processedCount++;
        
        if (processedCount % 500 === 0) {
          console.log(`  Processed ${processedCount} files...`);
        }
      } catch (error) {
        console.error(`Error processing ${file}:`, error.message);
        errorCount++;
      }
    }
  }
  
  const outputDir = path.dirname(OUTPUT_FILE);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(descriptions, null, 2), 'utf-8');
  
  console.log('\n=== Processing Complete ===');
  console.log(`Total files processed: ${processedCount}`);
  console.log(`Errors encountered: ${errorCount}`);
  console.log(`Output written to: ${OUTPUT_FILE}`);
  console.log(`Database size: ${Object.keys(descriptions).length} entries`);
  
  const samples = Object.keys(descriptions).slice(0, 2);
  console.log('\n=== Sample Descriptions ===');
  for (const series of samples) {
    console.log(`\n${series}:`);
    console.log(descriptions[series].description.substring(0, 250) + '...\n');
  }
}

processAllOSDFiles().catch(console.error);
