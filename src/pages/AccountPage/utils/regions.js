const regionLabels = {
  europe: 'regions_europe',
  asia: 'regions_asia',
  north_america: 'regions_north_america',
  south_america: 'regions_south_america',
  middle_east: 'regions_middle_east',
  africa: 'regions_africa',
  oceania: 'regions_oceania',
  other: 'regions_other',
}

export function regionName(code, t) {
  return regionLabels[code] ? t(regionLabels[code]) : code
}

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
