import type { IncidentCategory, StockPhoto } from '../types/report'

/**
 * Freely licensed stock photos for DEMO reports, hotlinked from Wikimedia Commons.
 * They illustrate the incident type only — they were NOT taken at the report location.
 * Every photo is credited in the report details and in README.md.
 */
export const DEMO_PHOTOS: Record<string, StockPhoto> = {
  'DEMO-ILG-001': {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/A_pothole_in_Dilova_Street_in_Kyiv.jpg/960px-A_pothole_in_Dilova_Street_in_Kyiv.jpg",
    title: "A pothole in Dilova Street in Kyiv.jpg",
    author: "Роман Рябенко",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:A_pothole_in_Dilova_Street_in_Kyiv.jpg",
  },
  'DEMO-ILG-002': {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/27/Flooded_road_in_Anahao_Bag-o.jpg/960px-Flooded_road_in_Anahao_Bag-o.jpg",
    title: "Flooded road in Anahao Bag-o.jpg",
    author: "Rektz",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Flooded_road_in_Anahao_Bag-o.jpg",
  },
  'DEMO-ILG-003': {
    src: "https://upload.wikimedia.org/wikipedia/commons/8/84/Broken_down_truck_on_Sherborne_Road_-_geograph.org.uk_-_2304675.jpg",
    title: "Broken down truck on Sherborne Road - geograph.org.uk - 2304675.jpg",
    author: "Sandy B",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Broken_down_truck_on_Sherborne_Road_-_geograph.org.uk_-_2304675.jpg",
  },
  'DEMO-ILG-004': {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Night-time_road_resurfacing_operation_during_Chatham_Waterfront_Bus_Station_improvement_works_showing_Tarmac_vehicles%2C_workers%2C_and_road_closure_on_Globe_Lane%2C_Chatham%2C_Kent%2C_England.jpg/960px-thumbnail.jpg",
    title: "Night-time road resurfacing operation, Globe Lane, Chatham, Kent",
    author: "OathOn",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Night-time_road_resurfacing_operation_during_Chatham_Waterfront_Bus_Station_improvement_works_showing_Tarmac_vehicles,_workers,_and_road_closure_on_Globe_Lane,_Chatham,_Kent,_England.jpg",
  },
  'DEMO-ILG-005': {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Fallen_tree_Butts_Road_Dunedin_Oct_2025.jpg/960px-Fallen_tree_Butts_Road_Dunedin_Oct_2025.jpg",
    title: "Fallen tree Butts Road Dunedin Oct 2025.jpg",
    author: "DrThneed",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Fallen_tree_Butts_Road_Dunedin_Oct_2025.jpg",
  },
  'DEMO-ILG-006': {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/Earthslide_partially_blocking_Puray-Mascap_Road%2C_Rizal_Province%2C_Philippines.jpg/960px-Earthslide_partially_blocking_Puray-Mascap_Road%2C_Rizal_Province%2C_Philippines.jpg",
    title: "Earthslide partially blocking Puray-Mascap Road, Rizal Province, Philippines.jpg",
    author: "Paul Christian B. Yang-ed",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Earthslide_partially_blocking_Puray-Mascap_Road,_Rizal_Province,_Philippines.jpg",
  },
  'DEMO-ILG-007': {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Public_transport_-_jeepneys_and_buses_%28Commonwealth_Avenue%2C_Quezon_City%29%282017-12-04%29_2.jpg/960px-Public_transport_-_jeepneys_and_buses_%28Commonwealth_Avenue%2C_Quezon_City%29%282017-12-04%29_2.jpg",
    title: "Public transport - jeepneys and buses (Commonwealth Avenue, Quezon City)",
    author: "Patrick Roque",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Public_transport_-_jeepneys_and_buses_(Commonwealth_Avenue,_Quezon_City)(2017-12-04)_2.jpg",
  },
  'DEMO-ILG-008': {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/Crashed_motorcycle_in_Gda%C5%84sk.JPG/960px-Crashed_motorcycle_in_Gda%C5%84sk.JPG",
    title: "Crashed motorcycle in Gdańsk.JPG",
    author: "Artur Andrzej",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Crashed_motorcycle_in_Gda%C5%84sk.JPG",
  },
  'DEMO-ILG-009': {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Pothole_in_an_asphalt_pavement.jpg/960px-Pothole_in_an_asphalt_pavement.jpg",
    title: "Pothole in an asphalt pavement.jpg",
    author: "Frankie Fouganthin",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Pothole_in_an_asphalt_pavement.jpg",
  },
  'DEMO-ILG-010': {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/M40_%286483667227%29.jpg/960px-M40_%286483667227%29.jpg",
    title: "M40 (6483667227).jpg",
    author: "Timo Newton-Syms",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M40_(6483667227).jpg",
  },
  'DEMO-ILG-011': {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/FEMA_-_32096_-_Cars_drives_though_flooded_street_in_an_Oklahoma_neighborhood.jpg/960px-FEMA_-_32096_-_Cars_drives_though_flooded_street_in_an_Oklahoma_neighborhood.jpg",
    title: "FEMA - Cars drive through flooded street in an Oklahoma neighborhood",
    author: "Marvin Nauman / FEMA",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:FEMA_-_32096_-_Cars_drives_though_flooded_street_in_an_Oklahoma_neighborhood.jpg",
  },
}

/** Extra photos for categories the list above does not cover. */
const EXTRA_PHOTOS: Record<'event' | 'parking', StockPhoto> = {
  event: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/31/Holy_Week_Procession,_Tabaco,_Bicol,_Philippines.jpg/960px-Holy_Week_Procession,_Tabaco,_Bicol,_Philippines.jpg',
    title: 'Holy Week Procession, Tabaco, Bicol, Philippines.jpg',
    author: 'Ray in Manila',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Holy_Week_Procession,_Tabaco,_Bicol,_Philippines.jpg',
  },
  parking: {
    src: 'https://wiki.openstreetmap.org/w/images/a/a5/Mapillary_parking_shoulder.jpg',
    title: 'Mapillary parking shoulder.jpg',
    author: 'cafeconleche',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl: 'https://wiki.openstreetmap.org/wiki/File:Mapillary_parking_shoulder.jpg',
  },
}

/** Stock photos grouped by the incident type they show. */
const BY_CATEGORY: Record<IncidentCategory, StockPhoto[]> = {
  pothole: [DEMO_PHOTOS['DEMO-ILG-001'], DEMO_PHOTOS['DEMO-ILG-009']],
  flooding: [DEMO_PHOTOS['DEMO-ILG-002'], DEMO_PHOTOS['DEMO-ILG-011']],
  obstruction: [DEMO_PHOTOS['DEMO-ILG-003']],
  construction: [DEMO_PHOTOS['DEMO-ILG-004']],
  debris: [DEMO_PHOTOS['DEMO-ILG-005']],
  landslide: [DEMO_PHOTOS['DEMO-ILG-006']],
  traffic: [DEMO_PHOTOS['DEMO-ILG-007']],
  accident: [DEMO_PHOTOS['DEMO-ILG-008']],
  other: [DEMO_PHOTOS['DEMO-ILG-010']],
  event: [EXTRA_PHOTOS.event],
  parking: [EXTRA_PHOTOS.parking],
}

/**
 * A stock photo for a sample report, picked by its category. The same report
 * always gets the same photo. Only for sample data: real reports show the
 * reporter's own photo or none.
 */
export function stockPhotoFor(id: string, category: IncidentCategory): StockPhoto {
  const list = BY_CATEGORY[category] ?? BY_CATEGORY.other
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return list[h % list.length]
}

/** Sample reports seeded in the database (supabase/migrations/*_seed_demo_reports.sql). */
export const isSampleReport = (id: string) => id.startsWith('KD-DEMO-')
