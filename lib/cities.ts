/** Cities of Chad offered in forms, the largest first, then in alphabetical order. */
export const CHAD_CITY_NAMES = [
  "N'Djamena",
  'Moundou',
  'Abéché',
  'Sarh',
  'Adré',
  'Am Timan',
  'Amdjarass',
  'Ati',
  'Bardaï',
  'Bébédjia',
  'Benoye',
  'Béré',
  'Biltine',
  'Bitkine',
  'Bokoro',
  'Bol',
  'Bongor',
  'Bousso',
  'Doba',
  'Dourbali',
  'Fada',
  'Faya-Largeau',
  'Fianga',
  'Goré',
  'Gounou Gaya',
  'Goz Beïda',
  'Guelendeng',
  'Iriba',
  'Kélo',
  'Koumra',
  'Kyabé',
  'Laï',
  'Léré',
  'Mao',
  'Massaguet',
  'Massakory',
  'Massenya',
  'Melfi',
  'Moïssala',
  'Mongo',
  'Moussoro',
  'Oum Hadjer',
  'Pala',
]

/** The same key for every way of writing a city, as on the server: N'Djamena, N’Djaména and ndjamena. */
export function cityKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[^\p{L}\p{Nd}]/gu, '')
    .toLowerCase()
}

/** The name in the list for a city typed by hand, if it is there. */
export function knownCity(name: string): string | undefined {
  const key = cityKey(name)
  return key ? CHAD_CITY_NAMES.find((c) => cityKey(c) === key) : undefined
}
