const regionLabels = {
  europe: 'regions.europe',
  asia: 'regions.asia',
  north_america: 'regions.northAmerica',
  south_america: 'regions.southAmerica',
  middle_east: 'regions.middleEast',
  africa: 'regions.africa',
  oceania: 'regions.oceania',
  other: 'regions.other',
}

export function regionName(code, t) {
  return regionLabels[code] ? t(regionLabels[code]) : code
}

// Older catalog responses contain an ISO country code without a region.
const territories = {
  europe:
    'AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SK SM UA VA',
  asia: 'BD BT CN HK ID IN JP KH KR KZ LA LK MM MN MO MY NP PH PK SG TH TW VN',
  north_america: 'CA CR CU DO GT HN JM MX NI PA PR SV US',
  south_america: 'AR BO BR CL CO EC GY PE PY SR UY VE',
  middle_east: 'AE AM AZ BH GE IL IQ IR JO KW LB OM PS QA SA SY TR YE',
  africa: 'DZ EG ET GH KE MA MU NG SN TN TZ UG ZA',
  oceania: 'AU FJ NC NZ PG WS',
}
const lookup = new Map(
  Object.entries(territories).flatMap(([region, codes]) =>
    codes.split(' ').map(code => [code, region]),
  ),
)
export function locationRegion(row) {
  return row.region || lookup.get(row.country_code?.toUpperCase()) || 'other'
}
