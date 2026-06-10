/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LevelConfig, RoomConfig, AreaConfig, DefectTypeConfig } from './types';

export const INITIAL_LEVELS: LevelConfig[] = [
  { id: 'site-external', name: 'Site / External Area' },
  { id: 'mb-l1', name: 'Main Building — Level 1' },
  { id: 'mb-l2', name: 'Main Building — Level 2' },
  { id: 'ab-l1', name: 'Annex Building — Level 1' },
  { id: 'ab-l2', name: 'Annex Building — Level 2' },
  { id: 'roof-sanitary', name: 'Roof / Sanitary Area' },
  { id: 'sanitary-plumbing', name: 'Sanitary / Plumbing Area' },
  { id: 'fire-safety', name: 'Fire Safety / Escape Area' },
  { id: 'general-common', name: 'General Drawing-Based Asset Area' }
];

export const INITIAL_DEFECT_TYPES: DefectTypeConfig[] = [
  // Expanded Sanitary and Drainage-specific defects first
  { id: 'dt_san1', name: 'Sanitary — Soil pipe leak' },
  { id: 'dt_san2', name: 'Sanitary — Waste pipe leak' },
  { id: 'dt_san3', name: 'Sanitary — Vent pipe issue' },
  { id: 'dt_san4', name: 'Sanitary — Pipe choke' },
  { id: 'dt_san5', name: 'Sanitary — Floor trap choke' },
  { id: 'dt_san6', name: 'Sanitary — Floor waste choke' },
  { id: 'dt_san7', name: 'Sanitary — Inspection chamber issue' },
  { id: 'dt_san8', name: 'Sanitary — Manhole issue' },
  { id: 'dt_san9', name: 'Sanitary — Cleaning eye issue' },
  { id: 'dt_san10', name: 'Sanitary — Odour from drain' },
  { id: 'dt_san11', name: 'Sanitary — Water backflow' },
  { id: 'dt_san12', name: 'Sanitary — Water ponding' },
  { id: 'dt_san13', name: 'Sanitary — Sanitary fitting leak' },
  { id: 'dt_san14', name: 'Sanitary — WC choke' },
  { id: 'dt_san15', name: 'Sanitary — Basin choke' },
  { id: 'dt_san16', name: 'Sanitary — Sink choke' },
  { id: 'dt_san17', name: 'Sanitary — Shower drain choke' },
  { id: 'dt_san18', name: 'Sanitary — Pantry waste pipe choke' },
  { id: 'dt_san19', name: 'Sanitary — Roof drainage issue' },
  { id: 'dt_san20', name: 'Sanitary — Roof vent cowl issue' },
  { id: 'dt_san21', name: 'Sanitary — Pipe corrosion' },
  { id: 'dt_san22', name: 'Sanitary — Pipe bracket loose' },
  { id: 'dt_san23', name: 'Sanitary — Pipe insulation defect' },
  { id: 'dt_san24', name: 'Sanitary — Waterproofing defect' },

  // General Construction & Finishes Defects
  { id: 'dt1', name: 'Ceiling — Tile missing' },
  { id: 'dt2', name: 'Ceiling — Tile cracked or damaged' },
  { id: 'dt3', name: 'Ceiling — Tile stained or discoloured' },
  { id: 'dt4', name: 'Ceiling — Sagging or uneven' },
  { id: 'dt5', name: 'Ceiling — Paint defect (peeling, bubbling, uneven)' },
  { id: 'dt6', name: 'Wall — Crack (hairline)' },
  { id: 'dt7', name: 'Wall — Crack (structural — wide or deep)' },
  { id: 'dt8', name: 'Wall — Paint defect (peeling, bubbling, uneven)' },
  { id: 'dt9', name: 'Wall — Tile hollow (tap test)' },
  { id: 'dt10', name: 'Wall — Tile cracked or chipped' },
  { id: 'dt11', name: 'Wall — Tile not aligned or uneven grout' },
  { id: 'dt12', name: 'Wall — Damp or water stain' },
  { id: 'dt13', name: 'Floor — Tile cracked or chipped' },
  { id: 'dt14', name: 'Floor — Tile hollow (tap test)' },
  { id: 'dt15', name: 'Floor — Tile not level or uneven' },
  { id: 'dt16', name: 'Floor — Screed defect' },
  { id: 'dt17', name: 'Floor — Vinyl or carpet damaged' },
  { id: 'dt18', name: 'Floor — Floor trap missing or damaged' },
  { id: 'dt19', name: 'Door — Door not closing properly' },
  { id: 'dt20', name: 'Door — Door closer not functioning' },
  { id: 'dt21', name: 'Door — Handle loose or missing' },
  { id: 'dt22', name: 'Door — Lock not working' },
  { id: 'dt23', name: 'Door — Hinge loose or damaged' },
  { id: 'dt24', name: 'Door — Gap at door frame' },
  { id: 'dt25', name: 'Window — Glass cracked' },
  { id: 'dt26', name: 'Window — Frame not sealed properly' },
  { id: 'dt27', name: 'Window — Window not opening or closing properly' },
  { id: 'dt28', name: 'Window — Louvre blade missing or damaged' },
  { id: 'dt29', name: 'Electrical — Power socket not live' },
  { id: 'dt30', name: 'Electrical — Light fitting not working' },
  { id: 'dt31', name: 'Electrical — Switch not functioning' },
  { id: 'dt32', name: 'Electrical — Emergency light not working' },
  { id: 'dt33', name: 'Electrical — Exit sign not lit' },
  { id: 'dt34', name: 'Electrical — DB panel label missing or incorrect' },
  { id: 'dt36', name: 'ACMV — Air conditioning not cooling' },
  { id: 'dt37', name: 'ACMV — Fan coil unit making noise' },
  { id: 'dt39', name: 'ACMV — Condensate leak or dripping' },
  { id: 'dt42', name: 'Plumbing — Tap dripping' },
  { id: 'dt56', name: 'Lift — Lift not operational' },
  { id: 'dt65', name: 'Others' }
];

interface CleanMapping {
  levelId: string;
  locations: string[];
}

const CLEAN_HIERARCHY: CleanMapping[] = [
  {
    levelId: 'site-external',
    locations: [
      'Jervois Road Frontage',
      'Jervois Lane Side',
      'Tanglin Road Side',
      'Site Boundary',
      'Main Gate',
      'Development Signage Wall',
      'Outdoor Deck',
      'Outdoor Landscape Area',
      'Ramp from Outdoor Deck to Outdoor Landscape Area',
      'Annex Building Entrance',
      'Metal Roof Eave over Annex Building Entrance'
    ]
  },
  {
    levelId: 'mb-l1',
    locations: [
      'Proposed Cafe',
      'Proposed Gymtonic Studio',
      'Warm Up / Cool Down Area',
      'Functional Training Zone',
      'Physiotherapy Centre',
      'Lobby',
      'IT Server Room',
      'Equipment Store / Storage',
      'Unisex Toilet',
      'HCP Toilet',
      'Ambulant Toilet',
      'Treatment RM 1-1',
      'Assessment RM 1-2',
      'Consult RM 1-1',
      'Consult RM 1-2',
      'Outdoor Workshop Area',
      'Measurement Area',
      'Branding Wall',
      'Height & Weight Machine Area',
      'Waiting Bench Area',
      'Wheelchair Space Area',
      'Proposed Lift Area',
      'Ramp Area',
      'Raised Floor Area',
      'Exit Area',
      'ACMV Area',
      'DB Area',
      'Hose Reel Area',
      'Lockers Area',
      'Water Dispenser / Beverage Machine Area',
      'Consumable Cabinet Area'
    ]
  },
  {
    levelId: 'mb-l2',
    locations: [
      'Traditional Chinese Medicine Centre',
      'Waiting Area and Registration Area',
      'Consult RM 2-1',
      'Consult RM 2-2',
      'Treatment RM 2-1',
      'Treatment RM 2-2',
      'Treatment RM 2-3',
      'Treatment RM 2-4',
      'VIP Treatment RM',
      'Prep Area',
      'TCM Utility',
      'Herb Store',
      'Speech Therapy RM',
      'OT Assessment RM',
      'Occupational Therapy Centre',
      'Consumables and Linen Store',
      'Accessible Toilet for OT',
      'Steam Bath',
      'Bathroom for TCM',
      'Balcony',
      'Proposed Lift Area',
      'Housekeeping Area',
      'Store',
      'Staff Quarters Area',
      'Staff Pantry Area',
      'Wardrobe Area',
      'Common Sink Area',
      'Wooden Bathtub Area',
      'Washing Machine Area',
      'Small Pantry Area',
      'Water Dispenser Area',
      'Privacy Screen Area',
      'Hose Reel Below Window Area',
      'Exit Area',
      'ACMV Area',
      'MV Equipment Alcove'
    ]
  },
  {
    levelId: 'ab-l1',
    locations: [
      'Lounge',
      'VIP Consult 1',
      'VIP Consult 2',
      'VIP Consult 3',
      'VIP Consult 4',
      'HCP Toilet',
      'Ambulant Toilet',
      'Herbs Store',
      'Herbal Brewery',
      'TCM Display',
      'Packing Area',
      'Brewery',
      'Accessway',
      'Corridor',
      'DB Area',
      'FAP Area',
      'Drain Area',
      'Retain Door / Keep Locked Door Area',
      'Retain Glass Area',
      'New Sliding Window Area',
      'Glass Frosted Area',
      'Roller Blinds Area',
      'Mobile Island Table Area',
      'Mobile Work Table Area',
      'Mobile Cabinet Area',
      'Rack Area',
      'Pocket Timber Sliding Door Area',
      'Glass Sliding Door Area',
      'Hood Area',
      'A/C Area'
    ]
  },
  {
    levelId: 'ab-l2',
    locations: [
      'Staff Pantry',
      'Staff Quarters A',
      'Staff Quarters B',
      'Staff Quarters Toilet',
      'Locker Area',
      'Table Area',
      'Chairs & Table Area',
      'Washer Area',
      'Door Area',
      'Window Area',
      'Floor Finish Area',
      'Wall Finish Area',
      'Ceiling Area',
      'Lighting Area'
    ]
  },
  {
    levelId: 'roof-sanitary',
    locations: [
      'Main Building Roof',
      'Annex Building Roof',
      'Roof Sanitary Installation Area',
      'Roof Vent Cowl Area',
      'Roof Vent Pipe Area',
      'Roof Soil / Waste Pipe Area',
      'Roof Waste Pipe Area',
      'Roof Cleaning Eye Area'
    ]
  },
  {
    levelId: 'sanitary-plumbing',
    locations: [
      'Soil / Waste Pipe Area',
      'Waste Pipe Area',
      'Vent Pipe Area',
      'Cleaning Eye Area',
      'Floor Trap Area',
      'Floor Waste Area',
      'Inspection Chamber Area',
      'Manhole Area',
      'Water Closet Area',
      'Wash Basin Area',
      'Sink Area',
      'Bathroom Plumbing Area',
      'Accessible Toilet Plumbing Area',
      'Staff Quarters Toilet Plumbing Area',
      'Pantry Sink Area',
      'Common Sink Waste Area',
      'Steam Bath Drain Area'
    ]
  },
  {
    levelId: 'fire-safety',
    locations: [
      'Exit Area',
      'Emergency Exit Area',
      'Staircase Escape Route',
      'Ramp Escape Route',
      'Fire Hose Reel Area',
      'Hose Reel Below Window Area',
      'FAP Area',
      'Fire Alarm Panel Area',
      'Fire Door Area',
      'Fire Compartment Area',
      'Exit Signage Area',
      'Emergency Lighting Area',
      'Manual Call Point Area'
    ]
  },
  {
    levelId: 'general-common',
    locations: [
      'Door Area',
      'Window Area',
      'Glass Area',
      'Wall Area',
      'Floor Area',
      'Ceiling Area',
      'Lighting Area',
      'Roller Blinds Area',
      'Cabinet Area',
      'Table Area',
      'Rack Area',
      'Locker Area',
      'Wardrobe Area',
      'Bench Area',
      'Countertop Area',
      'Sink Area',
      'Washer / Washing Machine Area',
      'Water Dispenser Area',
      'Beverage Machine Area',
      'Wooden Bathtub Area',
      'Stainless Steel Tray Area',
      'Privacy Screen Area',
      'Others'
    ]
  }
];

export function getInitialRooms(): RoomConfig[] {
  const rooms: RoomConfig[] = [];
  let idCounter = 1;

  for (const item of CLEAN_HIERARCHY) {
    for (const locName of item.locations) {
      rooms.push({
        id: `rm-${idCounter++}`,
        levelId: item.levelId,
        name: locName,
        hasSubAreas: false
      });
    }
  }

  return rooms;
}

export function getInitialAreas(): AreaConfig[] {
  return [];
}
