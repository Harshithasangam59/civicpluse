import type { IssueCategory, SeverityLevel } from '../types/civic';

function createCivicSceneSvg(category: IssueCategory, accentLabel: string): string {
  const configs: Record<
    IssueCategory,
    { skyTop: string; skyBot: string; badge: string; title: string; motif: string }
  > = {
    pothole: {
      skyTop: '#DBEAFE',
      skyBot: '#EFF6FF',
      badge: '#DC2626',
      title: 'Road Surface Damage',
      motif: `
        <rect x="0" y="135" width="400" height="105" fill="#334155"/>
        <line x1="0" y1="185" x2="400" y2="185" stroke="#94A3B8" stroke-width="4" stroke-dasharray="24 18"/>
        <ellipse cx="205" cy="182" rx="68" ry="24" fill="#1E293B" stroke="#0F172A" stroke-width="4"/>
        <ellipse cx="205" cy="184" rx="48" ry="15" fill="#78350F" opacity="0.75"/>
        <polygon points="105,155 122,110 139,155" fill="#F97316"/>
        <rect x="109" y="128" width="26" height="6" fill="#FFFFFF"/>
        <rect x="98" y="155" width="48" height="7" rx="3" fill="#EA580C"/>
      `,
    },
    garbage: {
      skyTop: '#FEF3C7',
      skyBot: '#FFFBEB',
      badge: '#EA580C',
      title: 'Waste Overflow',
      motif: `
        <rect x="0" y="145" width="400" height="95" fill="#475569"/>
        <rect x="135" y="96" width="120" height="74" rx="8" fill="#15803D"/>
        <rect x="128" y="88" width="134" height="14" rx="4" fill="#166534"/>
        <circle cx="155" cy="172" r="20" fill="#334155"/>
        <circle cx="188" cy="176" r="16" fill="#475569"/>
        <circle cx="242" cy="173" r="19" fill="#1E293B"/>
        <circle cx="215" cy="166" r="14" fill="#D97706" opacity="0.85"/>
        <circle cx="268" cy="178" r="14" fill="#64748B"/>
      `,
    },
    streetlight: {
      skyTop: '#0F172A',
      skyBot: '#1E293B',
      badge: '#F59E0B',
      title: 'Streetlight Outage',
      motif: `
        <rect x="0" y="160" width="400" height="80" fill="#1E293B"/>
        <rect x="188" y="54" width="10" height="126" fill="#64748B"/>
        <path d="M193 58 Q225 45 248 64" stroke="#94A3B8" stroke-width="7" fill="none" stroke-linecap="round"/>
        <ellipse cx="250" cy="68" rx="16" ry="7" fill="#475569"/>
        <line x1="238" y1="84" x2="262" y2="108" stroke="#EF4444" stroke-width="3" stroke-linecap="round"/>
        <line x1="262" y1="84" x2="238" y2="108" stroke="#EF4444" stroke-width="3" stroke-linecap="round"/>
      `,
    },
    water_leak: {
      skyTop: '#E0F2FE',
      skyBot: '#F0F9FF',
      badge: '#0D9488',
      title: 'Pipeline Water Leak',
      motif: `
        <rect x="0" y="142" width="400" height="98" fill="#475569"/>
        <rect x="65" y="148" width="270" height="18" rx="5" fill="#64748B"/>
        <ellipse cx="205" cy="188" rx="105" ry="22" fill="#38BDF8" opacity="0.65"/>
        <ellipse cx="205" cy="186" rx="70" ry="13" fill="#0284C7" opacity="0.55"/>
        <path d="M195 148 Q180 112 200 100 Q220 112 205 148 Z" fill="#0EA5E9"/>
      `,
    },
    drainage: {
      skyTop: '#E2E8F0',
      skyBot: '#F8FAFC',
      badge: '#7C3AED',
      title: 'Blocked Storm Drain',
      motif: `
        <rect x="0" y="140" width="400" height="100" fill="#475569"/>
        <rect x="135" y="156" width="130" height="36" rx="4" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/>
        <line x1="155" y1="156" x2="155" y2="192" stroke="#64748B" stroke-width="4"/>
        <line x1="180" y1="156" x2="180" y2="192" stroke="#64748B" stroke-width="4"/>
        <line x1="205" y1="156" x2="205" y2="192" stroke="#64748B" stroke-width="4"/>
        <line x1="230" y1="156" x2="230" y2="192" stroke="#64748B" stroke-width="4"/>
        <ellipse cx="200" cy="195" rx="125" ry="18" fill="#0EA5E9" opacity="0.45"/>
      `,
    },
    other: {
      skyTop: '#F1F5F9',
      skyBot: '#FFFFFF',
      badge: '#475569',
      title: 'Civic Hazard',
      motif: `
        <rect x="0" y="145" width="400" height="95" fill="#475569"/>
        <circle cx="200" cy="145" r="32" fill="#0D9488" opacity="0.85"/>
        <rect x="195" y="128" width="10" height="22" rx="3" fill="#FFFFFF"/>
        <circle cx="200" cy="160" r="5" fill="#FFFFFF"/>
      `,
    },
  };

  const c = configs[category];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" width="400" height="240">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${c.skyTop}"/>
        <stop offset="100%" stop-color="${c.skyBot}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="240" fill="url(#sky)"/>
    ${c.motif}
    <rect x="14" y="14" width="146" height="26" rx="13" fill="#0F172A" fill-opacity="0.78"/>
    <circle cx="29" cy="27" r="5" fill="${c.badge}"/>
    <text x="41" y="31" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="600" fill="#FFFFFF">${c.title}</text>
    <rect x="274" y="14" width="112" height="24" rx="12" fill="#FFFFFF" fill-opacity="0.88"/>
    <text x="330" y="30" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="10" font-weight="600" fill="#0F172A">${accentLabel}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const CATEGORY_LABELS: Record<IssueCategory, string> = {
  pothole: 'Pothole',
  garbage: 'Garbage',
  streetlight: 'Streetlight',
  water_leak: 'Water Leak',
  drainage: 'Drainage',
  other: 'Other',
};

export const DEPARTMENT_BY_CATEGORY: Record<IssueCategory, string> = {
  pothole: 'Roads & Highways Engineering',
  garbage: 'Solid Waste & Sanitation',
  streetlight: 'Municipal Electrical Dept',
  water_leak: 'Water Supply & Pipelines',
  drainage: 'Stormwater & Drainage',
  other: 'General Civic Maintenance',
};

export const VIJAYAWADA_CENTER = {
  lat: 16.5062,
  lng: 80.6480,
};

export const SAMPLE_UPLOAD_SCENES: {
  label: string;
  category: IssueCategory;
  note: string;
  photoUrl: string;
}[] = [
  {
    label: 'Pothole on MG Road',
    category: 'pothole',
    note: 'Deep pothole near Benz Circle approach road causing traffic slowdown and bike hazards.',
    photoUrl: createCivicSceneSvg('pothole', 'Sample Photo'),
  },
  {
    label: 'Overflowing bin',
    category: 'garbage',
    note: 'Sanitation bin overflowing onto footpath near market lane for two days.',
    photoUrl: createCivicSceneSvg('garbage', 'Sample Photo'),
  },
  {
    label: 'Water main leak',
    category: 'water_leak',
    note: 'Continuous water seepage near junction pipe joint wasting drinking water.',
    photoUrl: createCivicSceneSvg('water_leak', 'Sample Photo'),
  },
];

export interface SampleIncidentInsert {
  category: IssueCategory;
  severity: SeverityLevel;
  priority_score: number;
  department: string;
  complaint_count: number;
  status: 'received' | 'needs_review' | 'verified' | 'in_progress' | 'resolved';
  lat: number;
  lng: number;
  letter: string;
}

const SAMPLE_AREAS: { area: string; lat: number; lng: number }[] = [
  { area: 'Benz Circle', lat: 16.4979, lng: 80.6533 },
  { area: 'Governorpet', lat: 16.5126, lng: 80.6295 },
  { area: 'Patamata', lat: 16.4944, lng: 80.6641 },
  { area: 'Suryaraopet', lat: 16.5188, lng: 80.6358 },
  { area: 'Labbipet', lat: 16.5089, lng: 80.6422 },
  { area: 'Gandhi Nagar', lat: 16.5154, lng: 80.6261 },
  { area: 'Moghalrajpuram', lat: 16.5113, lng: 80.6497 },
  { area: 'Machavaram', lat: 16.5171, lng: 80.6542 },
  { area: 'Satyanarayanapuram', lat: 16.5234, lng: 80.6311 },
  { area: 'Gunadala', lat: 16.5238, lng: 80.6654 },
  { area: 'MG Road', lat: 16.5034, lng: 80.6462 },
  { area: 'Bhavanipuram', lat: 16.5256, lng: 80.6021 },
  { area: 'One Town', lat: 16.5175, lng: 80.6132 },
  { area: 'Ajit Singh Nagar', lat: 16.5291, lng: 80.6438 },
  { area: 'Autonagar', lat: 16.4912, lng: 80.6788 },
  { area: 'PNBS Junction', lat: 16.5091, lng: 80.6184 },
  { area: 'Krishnalanka', lat: 16.5015, lng: 80.6319 },
  { area: 'Currency Nagar', lat: 16.5067, lng: 80.6731 },
  { area: 'Bharathi Nagar', lat: 16.5039, lng: 80.6688 },
  { area: 'Ramavarappadu', lat: 16.5197, lng: 80.6789 },
];

const CATEGORIES: IssueCategory[] = ['pothole', 'garbage', 'streetlight', 'water_leak', 'drainage'];
const STATUSES: SampleIncidentInsert['status'][] = [
  'verified',
  'in_progress',
  'verified',
  'received',
  'resolved',
  'needs_review',
];

/**
 * Generates 40 sample incidents around Vijayawada (lat ~16.5062, lng ~80.6480, within ~6 km)
 * for the admin "Load sample data" action.
 */
export function buildVijayawadaSampleIncidents(): SampleIncidentInsert[] {
  return Array.from({ length: 40 }).map((_, i) => {
    const base = SAMPLE_AREAS[i % SAMPLE_AREAS.length];
    const jitterLat = ((i % 5) - 2) * 0.0022;
    const jitterLng = (((i * 3) % 5) - 2) * 0.0024;
    const category = CATEGORIES[i % CATEGORIES.length];
    const severity = (((i * 7) % 5) + 1) as SeverityLevel;
    const complaintCount = Math.max(1, ((i * 3) % 14) + 1);
    const status = STATUSES[i % STATUSES.length];
    const department = DEPARTMENT_BY_CATEGORY[category];
    const priorityScore = Math.min(100, severity * 14 + complaintCount * 2);

    return {
      category,
      severity,
      priority_score: priorityScore,
      department,
      complaint_count: complaintCount,
      status,
      lat: Number((base.lat + jitterLat).toFixed(5)),
      lng: Number((base.lng + jitterLng).toFixed(5)),
      letter: `[Sample data] To the Nodal Officer, ${department}, Vijayawada Municipal Corporation: Citizen cluster (${complaintCount} reports) flagged a Severity ${severity}/5 ${CATEGORY_LABELS[category].toLowerCase()} incident near ${base.area}. Priority score ${priorityScore}/100. Please inspect and resolve.`,
    };
  });
}
