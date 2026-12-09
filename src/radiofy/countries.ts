import { RadiofyStation } from './types';

export type WorldContinent =
  | 'Asia'
  | 'Europe'
  | 'North America'
  | 'South America & Caribbean'
  | 'Africa'
  | 'Middle East'
  | 'Oceania';

export const WORLD_CONTINENTS: WorldContinent[] = [
  'Asia',
  'Europe',
  'North America',
  'South America & Caribbean',
  'Africa',
  'Middle East',
  'Oceania',
];

export interface CountryInfo {
  code: string; // ISO-2 uppercase (e.g. "IN", "US", "GB", "BR")
  name: string; // Display name (e.g. "India", "United States")
  continent?: WorldContinent;
  aliases: string[]; // Lowercase normalized aliases (e.g. "usa", "america", "uk")
}

function normCountryKey(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const WORLD_COUNTRIES: CountryInfo[] = [
  // --- ASIA ---
  { code: 'IN', name: 'India', continent: 'Asia', aliases: ['india', 'bharat', 'hindustan', 'in'] },
  { code: 'JP', name: 'Japan', continent: 'Asia', aliases: ['japan', 'nippon', 'nihon', 'jp'] },
  { code: 'KR', name: 'South Korea', continent: 'Asia', aliases: ['south korea', 'korea', 'republic of korea', 'kr'] },
  { code: 'CN', name: 'China', continent: 'Asia', aliases: ['china', 'prc', 'cn'] },
  { code: 'TW', name: 'Taiwan', continent: 'Asia', aliases: ['taiwan', 'tw'] },
  { code: 'HK', name: 'Hong Kong', continent: 'Asia', aliases: ['hong kong', 'hk'] },
  { code: 'MO', name: 'Macau', continent: 'Asia', aliases: ['macau', 'macao', 'mo'] },
  { code: 'ID', name: 'Indonesia', continent: 'Asia', aliases: ['indonesia', 'id'] },
  { code: 'PH', name: 'Philippines', continent: 'Asia', aliases: ['philippines', 'the philippines', 'ph'] },
  { code: 'TH', name: 'Thailand', continent: 'Asia', aliases: ['thailand', 'th'] },
  { code: 'VN', name: 'Vietnam', continent: 'Asia', aliases: ['vietnam', 'viet nam', 'vn'] },
  { code: 'MY', name: 'Malaysia', continent: 'Asia', aliases: ['malaysia', 'my'] },
  { code: 'SG', name: 'Singapore', continent: 'Asia', aliases: ['singapore', 'sg'] },
  { code: 'PK', name: 'Pakistan', continent: 'Asia', aliases: ['pakistan', 'pk'] },
  { code: 'BD', name: 'Bangladesh', continent: 'Asia', aliases: ['bangladesh', 'bd'] },
  { code: 'NP', name: 'Nepal', continent: 'Asia', aliases: ['nepal', 'np'] },
  { code: 'LK', name: 'Sri Lanka', continent: 'Asia', aliases: ['sri lanka', 'srilanka', 'lk'] },
  { code: 'MV', name: 'Maldives', continent: 'Asia', aliases: ['maldives', 'mv'] },
  { code: 'BT', name: 'Bhutan', continent: 'Asia', aliases: ['bhutan', 'bt'] },
  { code: 'AF', name: 'Afghanistan', continent: 'Asia', aliases: ['afghanistan', 'af'] },
  { code: 'MM', name: 'Myanmar', continent: 'Asia', aliases: ['myanmar', 'burma', 'mm'] },
  { code: 'KH', name: 'Cambodia', continent: 'Asia', aliases: ['cambodia', 'kh'] },
  { code: 'LA', name: 'Laos', continent: 'Asia', aliases: ['laos', 'lao', 'la'] },
  { code: 'BN', name: 'Brunei', continent: 'Asia', aliases: ['brunei', 'brunei darussalam', 'bn'] },
  { code: 'TL', name: 'Timor-Leste', continent: 'Asia', aliases: ['timor leste', 'east timor', 'tl'] },
  { code: 'MN', name: 'Mongolia', continent: 'Asia', aliases: ['mongolia', 'mn'] },
  { code: 'KZ', name: 'Kazakhstan', continent: 'Asia', aliases: ['kazakhstan', 'kz'] },
  { code: 'UZ', name: 'Uzbekistan', continent: 'Asia', aliases: ['uzbekistan', 'uz'] },
  { code: 'KG', name: 'Kyrgyzstan', continent: 'Asia', aliases: ['kyrgyzstan', 'kg'] },
  { code: 'TJ', name: 'Tajikistan', continent: 'Asia', aliases: ['tajikistan', 'tj'] },
  { code: 'TM', name: 'Turkmenistan', continent: 'Asia', aliases: ['turkmenistan', 'tm'] },
  { code: 'AZ', name: 'Azerbaijan', continent: 'Asia', aliases: ['azerbaijan', 'az'] },
  { code: 'AM', name: 'Armenia', continent: 'Asia', aliases: ['armenia', 'am'] },
  { code: 'GE', name: 'Georgia', continent: 'Asia', aliases: ['georgia', 'ge'] },
  { code: 'KP', name: 'North Korea', continent: 'Asia', aliases: ['north korea', 'dprk', 'kp'] },

  // --- EUROPE ---
  {
    code: 'GB',
    name: 'United Kingdom',
    continent: 'Europe',
    aliases: ['united kingdom', 'uk', 'u k', 'britain', 'great britain', 'england', 'scotland', 'wales', 'gb'],
  },
  { code: 'DE', name: 'Germany', continent: 'Europe', aliases: ['germany', 'deutschland', 'de'] },
  { code: 'FR', name: 'France', continent: 'Europe', aliases: ['france', 'fr'] },
  { code: 'ES', name: 'Spain', continent: 'Europe', aliases: ['spain', 'espana', 'es'] },
  { code: 'IT', name: 'Italy', continent: 'Europe', aliases: ['italy', 'italia', 'it'] },
  { code: 'NL', name: 'Netherlands', continent: 'Europe', aliases: ['netherlands', 'the netherlands', 'holland', 'nl'] },
  { code: 'CH', name: 'Switzerland', continent: 'Europe', aliases: ['switzerland', 'schweiz', 'suisse', 'ch'] },
  { code: 'SE', name: 'Sweden', continent: 'Europe', aliases: ['sweden', 'sverige', 'se'] },
  { code: 'NO', name: 'Norway', continent: 'Europe', aliases: ['norway', 'norge', 'no'] },
  { code: 'DK', name: 'Denmark', continent: 'Europe', aliases: ['denmark', 'danmark', 'dk'] },
  { code: 'FI', name: 'Finland', continent: 'Europe', aliases: ['finland', 'suomi', 'fi'] },
  { code: 'IE', name: 'Ireland', continent: 'Europe', aliases: ['ireland', 'eire', 'ie'] },
  { code: 'PL', name: 'Poland', continent: 'Europe', aliases: ['poland', 'polska', 'pl'] },
  { code: 'PT', name: 'Portugal', continent: 'Europe', aliases: ['portugal', 'pt'] },
  { code: 'BE', name: 'Belgium', continent: 'Europe', aliases: ['belgium', 'belgie', 'belgique', 'be'] },
  { code: 'AT', name: 'Austria', continent: 'Europe', aliases: ['austria', 'osterreich', 'at'] },
  { code: 'GR', name: 'Greece', continent: 'Europe', aliases: ['greece', 'hellas', 'gr'] },
  { code: 'CZ', name: 'Czech Republic', continent: 'Europe', aliases: ['czech republic', 'czechia', 'cz'] },
  { code: 'RO', name: 'Romania', continent: 'Europe', aliases: ['romania', 'ro'] },
  { code: 'HU', name: 'Hungary', continent: 'Europe', aliases: ['hungary', 'magyarorszag', 'hu'] },
  { code: 'HR', name: 'Croatia', continent: 'Europe', aliases: ['croatia', 'hrvatska', 'hr'] },
  { code: 'RS', name: 'Serbia', continent: 'Europe', aliases: ['serbia', 'srbija', 'rs'] },
  { code: 'BG', name: 'Bulgaria', continent: 'Europe', aliases: ['bulgaria', 'bg'] },
  { code: 'UA', name: 'Ukraine', continent: 'Europe', aliases: ['ukraine', 'ua'] },
  { code: 'RU', name: 'Russia', continent: 'Europe', aliases: ['russia', 'russian federation', 'ru'] },
  { code: 'TR', name: 'Turkey', continent: 'Europe', aliases: ['turkey', 'turkiye', 'tr'] },
  { code: 'IS', name: 'Iceland', continent: 'Europe', aliases: ['iceland', 'is'] },
  { code: 'SK', name: 'Slovakia', continent: 'Europe', aliases: ['slovakia', 'sk'] },
  { code: 'SI', name: 'Slovenia', continent: 'Europe', aliases: ['slovenia', 'si'] },
  { code: 'LT', name: 'Lithuania', continent: 'Europe', aliases: ['lithuania', 'lt'] },
  { code: 'LV', name: 'Latvia', continent: 'Europe', aliases: ['latvia', 'lv'] },
  { code: 'EE', name: 'Estonia', continent: 'Europe', aliases: ['estonia', 'ee'] },
  { code: 'LU', name: 'Luxembourg', continent: 'Europe', aliases: ['luxembourg', 'lu'] },
  { code: 'MT', name: 'Malta', continent: 'Europe', aliases: ['malta', 'mt'] },
  { code: 'CY', name: 'Cyprus', continent: 'Europe', aliases: ['cyprus', 'cy'] },
  { code: 'AL', name: 'Albania', continent: 'Europe', aliases: ['albania', 'shqiperia', 'al'] },
  { code: 'AD', name: 'Andorra', continent: 'Europe', aliases: ['andorra', 'ad'] },
  { code: 'BY', name: 'Belarus', continent: 'Europe', aliases: ['belarus', 'by'] },
  { code: 'BA', name: 'Bosnia and Herzegovina', continent: 'Europe', aliases: ['bosnia and herzegovina', 'bosnia', 'ba'] },
  { code: 'XK', name: 'Kosovo', continent: 'Europe', aliases: ['kosovo', 'xk'] },
  { code: 'LI', name: 'Liechtenstein', continent: 'Europe', aliases: ['liechtenstein', 'li'] },
  { code: 'MD', name: 'Moldova', continent: 'Europe', aliases: ['moldova', 'md'] },
  { code: 'MC', name: 'Monaco', continent: 'Europe', aliases: ['monaco', 'mc'] },
  { code: 'ME', name: 'Montenegro', continent: 'Europe', aliases: ['montenegro', 'me'] },
  { code: 'MK', name: 'North Macedonia', continent: 'Europe', aliases: ['north macedonia', 'macedonia', 'mk'] },
  { code: 'SM', name: 'San Marino', continent: 'Europe', aliases: ['san marino', 'sm'] },
  { code: 'VA', name: 'Vatican City', continent: 'Europe', aliases: ['vatican city', 'vatican', 'va'] },
  { code: 'FO', name: 'Faroe Islands', continent: 'Europe', aliases: ['faroe islands', 'fo'] },
  { code: 'GI', name: 'Gibraltar', continent: 'Europe', aliases: ['gibraltar', 'gi'] },

  // --- NORTH AMERICA ---
  {
    code: 'US',
    name: 'United States',
    continent: 'North America',
    aliases: ['united states', 'united states of america', 'usa', 'us', 'america', 'u s a', 'u s'],
  },
  { code: 'CA', name: 'Canada', continent: 'North America', aliases: ['canada', 'ca'] },
  { code: 'MX', name: 'Mexico', continent: 'North America', aliases: ['mexico', 'mx'] },
  { code: 'CR', name: 'Costa Rica', continent: 'North America', aliases: ['costa rica', 'cr'] },
  { code: 'PA', name: 'Panama', continent: 'North America', aliases: ['panama', 'pa'] },
  { code: 'GT', name: 'Guatemala', continent: 'North America', aliases: ['guatemala', 'gt'] },
  { code: 'HN', name: 'Honduras', continent: 'North America', aliases: ['honduras', 'hn'] },
  { code: 'SV', name: 'El Salvador', continent: 'North America', aliases: ['el salvador', 'sv'] },
  { code: 'NI', name: 'Nicaragua', continent: 'North America', aliases: ['nicaragua', 'ni'] },
  { code: 'BZ', name: 'Belize', continent: 'North America', aliases: ['belize', 'bz'] },
  { code: 'GL', name: 'Greenland', continent: 'North America', aliases: ['greenland', 'gl'] },
  { code: 'BM', name: 'Bermuda', continent: 'North America', aliases: ['bermuda', 'bm'] },

  // --- SOUTH AMERICA & CARIBBEAN ---
  { code: 'BR', name: 'Brazil', continent: 'South America & Caribbean', aliases: ['brazil', 'brasil', 'br'] },
  { code: 'AR', name: 'Argentina', continent: 'South America & Caribbean', aliases: ['argentina', 'ar'] },
  { code: 'CO', name: 'Colombia', continent: 'South America & Caribbean', aliases: ['colombia', 'co'] },
  { code: 'CL', name: 'Chile', continent: 'South America & Caribbean', aliases: ['chile', 'cl'] },
  { code: 'PE', name: 'Peru', continent: 'South America & Caribbean', aliases: ['peru', 'pe'] },
  { code: 'VE', name: 'Venezuela', continent: 'South America & Caribbean', aliases: ['venezuela', 've'] },
  { code: 'EC', name: 'Ecuador', continent: 'South America & Caribbean', aliases: ['ecuador', 'ec'] },
  { code: 'UY', name: 'Uruguay', continent: 'South America & Caribbean', aliases: ['uruguay', 'uy'] },
  { code: 'BO', name: 'Bolivia', continent: 'South America & Caribbean', aliases: ['bolivia', 'bo'] },
  { code: 'PY', name: 'Paraguay', continent: 'South America & Caribbean', aliases: ['paraguay', 'py'] },
  { code: 'GY', name: 'Guyana', continent: 'South America & Caribbean', aliases: ['guyana', 'gy'] },
  { code: 'SR', name: 'Suriname', continent: 'South America & Caribbean', aliases: ['suriname', 'sr'] },
  { code: 'JM', name: 'Jamaica', continent: 'South America & Caribbean', aliases: ['jamaica', 'jm'] },
  { code: 'CU', name: 'Cuba', continent: 'South America & Caribbean', aliases: ['cuba', 'cu'] },
  { code: 'DO', name: 'Dominican Republic', continent: 'South America & Caribbean', aliases: ['dominican republic', 'do'] },
  { code: 'PR', name: 'Puerto Rico', continent: 'South America & Caribbean', aliases: ['puerto rico', 'pr'] },
  { code: 'HT', name: 'Haiti', continent: 'South America & Caribbean', aliases: ['haiti', 'ht'] },
  { code: 'TT', name: 'Trinidad and Tobago', continent: 'South America & Caribbean', aliases: ['trinidad and tobago', 'trinidad', 'tt'] },
  { code: 'BS', name: 'Bahamas', continent: 'South America & Caribbean', aliases: ['bahamas', 'the bahamas', 'bs'] },
  { code: 'BB', name: 'Barbados', continent: 'South America & Caribbean', aliases: ['barbados', 'bb'] },
  { code: 'AW', name: 'Aruba', continent: 'South America & Caribbean', aliases: ['aruba', 'aw'] },
  { code: 'CW', name: 'Curacao', continent: 'South America & Caribbean', aliases: ['curacao', 'cw'] },
  { code: 'AG', name: 'Antigua and Barbuda', continent: 'South America & Caribbean', aliases: ['antigua and barbuda', 'antigua', 'ag'] },
  { code: 'DM', name: 'Dominica', continent: 'South America & Caribbean', aliases: ['dominica', 'dm'] },
  { code: 'GD', name: 'Grenada', continent: 'South America & Caribbean', aliases: ['grenada', 'gd'] },
  { code: 'KN', name: 'Saint Kitts and Nevis', continent: 'South America & Caribbean', aliases: ['saint kitts and nevis', 'st kitts', 'kn'] },
  { code: 'LC', name: 'Saint Lucia', continent: 'South America & Caribbean', aliases: ['saint lucia', 'st lucia', 'lc'] },
  { code: 'VC', name: 'Saint Vincent and the Grenadines', continent: 'South America & Caribbean', aliases: ['saint vincent', 'st vincent', 'vc'] },
  { code: 'GP', name: 'Guadeloupe', continent: 'South America & Caribbean', aliases: ['guadeloupe', 'gp'] },
  { code: 'MQ', name: 'Martinique', continent: 'South America & Caribbean', aliases: ['martinique', 'mq'] },

  // --- MIDDLE EAST ---
  { code: 'AE', name: 'United Arab Emirates', continent: 'Middle East', aliases: ['united arab emirates', 'uae', 'u a e', 'dubai', 'ae'] },
  { code: 'SA', name: 'Saudi Arabia', continent: 'Middle East', aliases: ['saudi arabia', 'saudi', 'ksa', 'sa'] },
  { code: 'QA', name: 'Qatar', continent: 'Middle East', aliases: ['qatar', 'qa'] },
  { code: 'KW', name: 'Kuwait', continent: 'Middle East', aliases: ['kuwait', 'kw'] },
  { code: 'BH', name: 'Bahrain', continent: 'Middle East', aliases: ['bahrain', 'bh'] },
  { code: 'OM', name: 'Oman', continent: 'Middle East', aliases: ['oman', 'om'] },
  { code: 'IL', name: 'Israel', continent: 'Middle East', aliases: ['israel', 'il'] },
  { code: 'PS', name: 'Palestine', continent: 'Middle East', aliases: ['palestine', 'ps'] },
  { code: 'JO', name: 'Jordan', continent: 'Middle East', aliases: ['jordan', 'jo'] },
  { code: 'LB', name: 'Lebanon', continent: 'Middle East', aliases: ['lebanon', 'lb'] },
  { code: 'IQ', name: 'Iraq', continent: 'Middle East', aliases: ['iraq', 'iq'] },
  { code: 'IR', name: 'Iran', continent: 'Middle East', aliases: ['iran', 'ir'] },
  { code: 'SY', name: 'Syria', continent: 'Middle East', aliases: ['syria', 'sy'] },
  { code: 'YE', name: 'Yemen', continent: 'Middle East', aliases: ['yemen', 'ye'] },

  // --- AFRICA ---
  { code: 'NG', name: 'Nigeria', continent: 'Africa', aliases: ['nigeria', 'ng'] },
  { code: 'ZA', name: 'South Africa', continent: 'Africa', aliases: ['south africa', 'za'] },
  { code: 'EG', name: 'Egypt', continent: 'Africa', aliases: ['egypt', 'eg'] },
  { code: 'KE', name: 'Kenya', continent: 'Africa', aliases: ['kenya', 'ke'] },
  { code: 'MA', name: 'Morocco', continent: 'Africa', aliases: ['morocco', 'maroc', 'ma'] },
  { code: 'GH', name: 'Ghana', continent: 'Africa', aliases: ['ghana', 'gh'] },
  { code: 'ET', name: 'Ethiopia', continent: 'Africa', aliases: ['ethiopia', 'et'] },
  { code: 'TZ', name: 'Tanzania', continent: 'Africa', aliases: ['tanzania', 'tz'] },
  { code: 'UG', name: 'Uganda', continent: 'Africa', aliases: ['uganda', 'ug'] },
  { code: 'DZ', name: 'Algeria', continent: 'Africa', aliases: ['algeria', 'dz'] },
  { code: 'TN', name: 'Tunisia', continent: 'Africa', aliases: ['tunisia', 'tn'] },
  { code: 'SN', name: 'Senegal', continent: 'Africa', aliases: ['senegal', 'sn'] },
  { code: 'CM', name: 'Cameroon', continent: 'Africa', aliases: ['cameroon', 'cm'] },
  { code: 'CI', name: 'Ivory Coast', continent: 'Africa', aliases: ['ivory coast', 'cote d ivoire', 'cote divoire', 'ci'] },
  { code: 'AO', name: 'Angola', continent: 'Africa', aliases: ['angola', 'ao'] },
  { code: 'BJ', name: 'Benin', continent: 'Africa', aliases: ['benin', 'bj'] },
  { code: 'BW', name: 'Botswana', continent: 'Africa', aliases: ['botswana', 'bw'] },
  { code: 'BF', name: 'Burkina Faso', continent: 'Africa', aliases: ['burkina faso', 'bf'] },
  { code: 'BI', name: 'Burundi', continent: 'Africa', aliases: ['burundi', 'bi'] },
  { code: 'CV', name: 'Cabo Verde', continent: 'Africa', aliases: ['cabo verde', 'cape verde', 'cv'] },
  { code: 'CF', name: 'Central African Republic', continent: 'Africa', aliases: ['central african republic', 'cf'] },
  { code: 'TD', name: 'Chad', continent: 'Africa', aliases: ['chad', 'td'] },
  { code: 'KM', name: 'Comoros', continent: 'Africa', aliases: ['comoros', 'km'] },
  { code: 'CG', name: 'Republic of the Congo', continent: 'Africa', aliases: ['republic of the congo', 'congo brazzaville', 'cg'] },
  { code: 'CD', name: 'DR Congo', continent: 'Africa', aliases: ['dr congo', 'democratic republic of the congo', 'congo', 'cd'] },
  { code: 'DJ', name: 'Djibouti', continent: 'Africa', aliases: ['djibouti', 'dj'] },
  { code: 'GQ', name: 'Equatorial Guinea', continent: 'Africa', aliases: ['equatorial guinea', 'gq'] },
  { code: 'ER', name: 'Eritrea', continent: 'Africa', aliases: ['eritrea', 'er'] },
  { code: 'SZ', name: 'Eswatini', continent: 'Africa', aliases: ['eswatini', 'swaziland', 'sz'] },
  { code: 'GA', name: 'Gabon', continent: 'Africa', aliases: ['gabon', 'ga'] },
  { code: 'GM', name: 'Gambia', continent: 'Africa', aliases: ['gambia', 'the gambia', 'gm'] },
  { code: 'GN', name: 'Guinea', continent: 'Africa', aliases: ['guinea', 'gn'] },
  { code: 'GW', name: 'Guinea-Bissau', continent: 'Africa', aliases: ['guinea bissau', 'gw'] },
  { code: 'LS', name: 'Lesotho', continent: 'Africa', aliases: ['lesotho', 'ls'] },
  { code: 'LR', name: 'Liberia', continent: 'Africa', aliases: ['liberia', 'lr'] },
  { code: 'LY', name: 'Libya', continent: 'Africa', aliases: ['libya', 'ly'] },
  { code: 'MG', name: 'Madagascar', continent: 'Africa', aliases: ['madagascar', 'mg'] },
  { code: 'MW', name: 'Malawi', continent: 'Africa', aliases: ['malawi', 'mw'] },
  { code: 'ML', name: 'Mali', continent: 'Africa', aliases: ['mali', 'ml'] },
  { code: 'MR', name: 'Mauritania', continent: 'Africa', aliases: ['mauritania', 'mr'] },
  { code: 'MU', name: 'Mauritius', continent: 'Africa', aliases: ['mauritius', 'mu'] },
  { code: 'MZ', name: 'Mozambique', continent: 'Africa', aliases: ['mozambique', 'mz'] },
  { code: 'NA', name: 'Namibia', continent: 'Africa', aliases: ['namibia', 'na'] },
  { code: 'NE', name: 'Niger', continent: 'Africa', aliases: ['niger', 'ne'] },
  { code: 'RW', name: 'Rwanda', continent: 'Africa', aliases: ['rwanda', 'rw'] },
  { code: 'ST', name: 'Sao Tome and Principe', continent: 'Africa', aliases: ['sao tome and principe', 'sao tome', 'st'] },
  { code: 'SC', name: 'Seychelles', continent: 'Africa', aliases: ['seychelles', 'sc'] },
  { code: 'SL', name: 'Sierra Leone', continent: 'Africa', aliases: ['sierra leone', 'sl'] },
  { code: 'SO', name: 'Somalia', continent: 'Africa', aliases: ['somalia', 'so'] },
  { code: 'SS', name: 'South Sudan', continent: 'Africa', aliases: ['south sudan', 'ss'] },
  { code: 'SD', name: 'Sudan', continent: 'Africa', aliases: ['sudan', 'sd'] },
  { code: 'TG', name: 'Togo', continent: 'Africa', aliases: ['togo', 'tg'] },
  { code: 'ZM', name: 'Zambia', continent: 'Africa', aliases: ['zambia', 'zm'] },
  { code: 'ZW', name: 'Zimbabwe', continent: 'Africa', aliases: ['zimbabwe', 'zw'] },
  { code: 'RE', name: 'Reunion', continent: 'Africa', aliases: ['reunion', 're'] },

  // --- OCEANIA ---
  { code: 'AU', name: 'Australia', continent: 'Oceania', aliases: ['australia', 'aussie', 'oz', 'au'] },
  { code: 'NZ', name: 'New Zealand', continent: 'Oceania', aliases: ['new zealand', 'nz', 'aotearoa'] },
  { code: 'FJ', name: 'Fiji', continent: 'Oceania', aliases: ['fiji', 'fj'] },
  { code: 'PG', name: 'Papua New Guinea', continent: 'Oceania', aliases: ['papua new guinea', 'png', 'pg'] },
  { code: 'WS', name: 'Samoa', continent: 'Oceania', aliases: ['samoa', 'ws'] },
  { code: 'TO', name: 'Tonga', continent: 'Oceania', aliases: ['tonga', 'to'] },
  { code: 'VU', name: 'Vanuatu', continent: 'Oceania', aliases: ['vanuatu', 'vu'] },
  { code: 'SB', name: 'Solomon Islands', continent: 'Oceania', aliases: ['solomon islands', 'sb'] },
  { code: 'NC', name: 'New Caledonia', continent: 'Oceania', aliases: ['new caledonia', 'nc'] },
  { code: 'PF', name: 'French Polynesia', continent: 'Oceania', aliases: ['french polynesia', 'tahiti', 'pf'] },
  { code: 'GU', name: 'Guam', continent: 'Oceania', aliases: ['guam', 'gu'] },
  { code: 'KI', name: 'Kiribati', continent: 'Oceania', aliases: ['kiribati', 'ki'] },
  { code: 'FM', name: 'Micronesia', continent: 'Oceania', aliases: ['micronesia', 'fm'] },
  { code: 'MH', name: 'Marshall Islands', continent: 'Oceania', aliases: ['marshall islands', 'mh'] },
  { code: 'PW', name: 'Palau', continent: 'Oceania', aliases: ['palau', 'pw'] },
  { code: 'NR', name: 'Nauru', continent: 'Oceania', aliases: ['nauru', 'nr'] },
  { code: 'TV', name: 'Tuvalu', continent: 'Oceania', aliases: ['tuvalu', 'tv'] },
];

export const POPULAR_COUNTRY_CHIPS: Array<{ code: string; name: string }> = [
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'JP', name: 'Japan' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'BR', name: 'Brazil' },
  { code: 'AU', name: 'Australia' },
  { code: 'CA', name: 'Canada' },
  { code: 'KR', name: 'South Korea' },
  { code: 'ES', name: 'Spain' },
  { code: 'IT', name: 'Italy' },
  { code: 'MX', name: 'Mexico' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'ID', name: 'Indonesia' },
];

/**
 * Representative countries across every inhabited continent used for worldwide background
 * station discovery so live artist & genre scanners watch broadcasters from every part of the world.
 */
export const WORLDWIDE_DISCOVERY_COUNTRY_CODES: string[] = [
  // North America
  'US', 'CA', 'MX',
  // South America & Caribbean
  'BR', 'AR', 'CO', 'CL', 'PE', 'JM', 'PR',
  // Western, Northern, Southern & Eastern Europe
  'GB', 'DE', 'FR', 'ES', 'IT', 'NL', 'SE', 'NO', 'PL', 'PT', 'IE', 'CH', 'GR', 'TR', 'UA', 'RO',
  // South, East & Southeast Asia
  'IN', 'PK', 'BD', 'LK', 'JP', 'KR', 'TW', 'ID', 'PH', 'TH', 'VN', 'MY', 'SG',
  // Middle East
  'AE', 'SA', 'EG', 'IL', 'LB',
  // Africa
  'NG', 'ZA', 'KE', 'GH', 'MA', 'SN',
  // Oceania
  'AU', 'NZ', 'FJ',
];

const COUNTRY_BY_ALIAS = new Map<string, CountryInfo>();
const COUNTRY_BY_CODE = new Map<string, CountryInfo>();

for (const c of WORLD_COUNTRIES) {
  COUNTRY_BY_CODE.set(c.code.toUpperCase(), c);
  COUNTRY_BY_ALIAS.set(normCountryKey(c.name), c);
  for (const alias of c.aliases) {
    // Avoid 2-letter ambiguous English words ("in", "is", "it", "no", "my", "do", "id", "to", "or", "at", "fm")
    // from falsely triggering country search unless user types the full country name or explicit "uk"/"us"/"nz"
    const clean = normCountryKey(alias);
    if (clean.length === 2 && !['uk', 'us', 'nz'].includes(clean)) {
      continue;
    }
    COUNTRY_BY_ALIAS.set(clean, c);
  }
}

export function getCountriesByContinent(continent?: WorldContinent | 'All'): CountryInfo[] {
  const list =
    !continent || continent === 'All'
      ? WORLD_COUNTRIES
      : WORLD_COUNTRIES.filter((c) => c.continent === continent);
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Resolves a user search query to a CountryInfo if the user entered a country name,
 * common alias (e.g. "India", "UK", "USA", "Brasil", "Deutschland", "South Korea"),
 * or country-radio phrasing (e.g. "India radios", "radios in Germany", "Brazil FM").
 */
export function resolveCountryQuery(rawQuery: string): CountryInfo | null {
  const norm = normCountryKey(rawQuery);
  if (!norm || norm.length < 2) return null;

  const direct = COUNTRY_BY_ALIAS.get(norm);
  if (direct) return direct;

  // Strip common radio wrapper phrases like "radios in <country>", "<country> radio stations", "<country> fm"
  const stripped = norm
    .replace(
      /^(?:top|best|popular|live|all|most\s+listened)?\s*(?:radio\s+stations?|radios?|fm\s+stations?|stations?)\s+(?:in|from|of)\s+/i,
      '',
    )
    .replace(/\s+(?:live\s+)?(?:radio\s+stations?|radios?|fm\s+stations?|fm|stations?)$/i, '')
    .trim();

  if (stripped && stripped !== norm) {
    const wrappedMatch = COUNTRY_BY_ALIAS.get(stripped);
    if (wrappedMatch) return wrappedMatch;
  }

  return null;
}

export function getCountryByCode(code: string): CountryInfo | null {
  return COUNTRY_BY_CODE.get(String(code || '').toUpperCase()) ?? null;
}

/**
 * Checks whether a RadiofyStation belongs to the given country by ISO-2 code or country name/alias.
 */
export function stationMatchesCountry(
  station: RadiofyStation,
  country: CountryInfo,
): boolean {
  const stCode = (station.countryCode || '').toUpperCase();
  if (stCode && stCode === country.code) return true;

  const stCountryNorm = normCountryKey(station.country || '');
  if (!stCountryNorm) return false;
  if (stCountryNorm === normCountryKey(country.name)) return true;

  for (const alias of country.aliases) {
    const aNorm = normCountryKey(alias);
    if (aNorm.length >= 2 && stCountryNorm === aNorm) return true;
  }

  return false;
}
