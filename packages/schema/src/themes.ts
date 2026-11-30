export type SemanticRole =
  | 'backbone'
  | 'vision'
  | 'prompt'
  | 'action'
  | 'caption'
  | 'bbox'
  | 'expert'
  | 'surface'
  | 'overlay'
  | 'attention'
  | 'norm'
  | 'accent'
  | 'neutral';

export interface RolePalette {
  fill: string;
  stroke: string;
  text: string;
  subtext: string;
  pillFill: string;
  pillStroke: string;
}

export interface DiagramTheme {
  id: ThemeId;
  name: string;
  description: string;
  background: string;
  ink: string;
  mutedInk: string;
  edgeStroke: string;
  dividerStroke: string;
  groupFill: string;
  groupStroke: string;
  fontMono: string;
  fontSans: string;
  defaultFont: 'mono' | 'sans';
  strokeWidth: number;
  radius: number;
  roles: Record<SemanticRole, RolePalette>;
}

export type ThemeId =
  | 'academic-pastel'
  | 'neurips-clean'
  | 'monochrome-ink'
  | 'warm-notebook';

export const THEMES: Record<ThemeId, DiagramTheme> = {
  'academic-pastel': {
    id: 'academic-pastel',
    name: 'Academic Pastel (π0.5 Style)',
    description:
      'Low-saturation pastel blocks with crisp thin dark borders and clean monospace labels, modeled after modern robotics & ML paper schematics.',
    background: '#FFFFFF',
    ink: '#1F2328',
    mutedInk: '#6B7280',
    edgeStroke: '#2B2F36',
    dividerStroke: '#1E2228',
    groupFill: '#FAF8F3',
    groupStroke: '#4B5058',
    fontMono:
      "'JetBrains Mono', 'SF Mono', 'Menlo', 'Monaco', 'Courier New', monospace",
    fontSans:
      "'Inter', 'Helvetica Neue', 'Arial', -apple-system, BlinkMacSystemFont, sans-serif",
    defaultFont: 'mono',
    strokeWidth: 1.25,
    radius: 8,
    roles: {
      backbone: {
        fill: '#A6CDE0',
        stroke: '#2B2F36',
        text: '#1D232A',
        subtext: '#4C5966',
        pillFill: '#BCD9E8',
        pillStroke: '#507285',
      },
      vision: {
        fill: '#A6CDE0',
        stroke: '#2B2F36',
        text: '#1D232A',
        subtext: '#4C5966',
        pillFill: '#CBE3F0',
        pillStroke: '#507285',
      },
      prompt: {
        fill: '#FCE1DF',
        stroke: '#2B2F36',
        text: '#23272D',
        subtext: '#6E5654',
        pillFill: '#F7C9C5',
        pillStroke: '#8F625E',
      },
      action: {
        fill: '#FFF7C4',
        stroke: '#2B2F36',
        text: '#23272D',
        subtext: '#6E663A',
        pillFill: '#F7D28B',
        pillStroke: '#8E7034',
      },
      caption: {
        fill: '#F6E1FA',
        stroke: '#2B2F36',
        text: '#23272D',
        subtext: '#66506B',
        pillFill: '#E8C5F0',
        pillStroke: '#7B5982',
      },
      bbox: {
        fill: '#EAECEF',
        stroke: '#2B2F36',
        text: '#23272D',
        subtext: '#5E646D',
        pillFill: '#FFFFFF',
        pillStroke: '#525861',
      },
      expert: {
        fill: '#D8EAD2',
        stroke: '#2B2F36',
        text: '#223020',
        subtext: '#52684F',
        pillFill: '#EBF4E7',
        pillStroke: '#5A7455',
      },
      surface: {
        fill: '#F7F3E9',
        stroke: '#2B2F36',
        text: '#23272D',
        subtext: '#6B6456',
        pillFill: '#FFFFFF',
        pillStroke: '#6B6456',
      },
      overlay: {
        fill: '#FFFFFF',
        stroke: '#2B2F36',
        text: '#1F2328',
        subtext: '#747A82',
        pillFill: '#F4F6F8',
        pillStroke: '#555C66',
      },
      attention: {
        fill: '#FDE7CE',
        stroke: '#2B2F36',
        text: '#262421',
        subtext: '#755B3D',
        pillFill: '#F9D3A7',
        pillStroke: '#8D683D',
      },
      norm: {
        fill: '#E2EEF1',
        stroke: '#2B2F36',
        text: '#1F2A2D',
        subtext: '#52676C',
        pillFill: '#CEE1E6',
        pillStroke: '#4D6B72',
      },
      accent: {
        fill: '#D7E4FA',
        stroke: '#2B2F36',
        text: '#1C2738',
        subtext: '#4E6280',
        pillFill: '#C0D4F7',
        pillStroke: '#4B638C',
      },
      neutral: {
        fill: '#F2F4F7',
        stroke: '#2B2F36',
        text: '#1F2328',
        subtext: '#636A73',
        pillFill: '#FFFFFF',
        pillStroke: '#5B626B',
      },
    },
  },

  'neurips-clean': {
    id: 'neurips-clean',
    name: 'NeurIPS Clean',
    description:
      'Crisp academic blue, teal, amber, and cool slate palette paired with clean sans-serif typography.',
    background: '#FFFFFF',
    ink: '#1A202C',
    mutedInk: '#64748B',
    edgeStroke: '#334155',
    dividerStroke: '#334155',
    groupFill: '#F8FAFC',
    groupStroke: '#64748B',
    fontMono: "'Menlo', 'SF Mono', 'JetBrains Mono', 'Monaco', 'Courier New', monospace",
    fontSans:
      "'Helvetica Neue', 'Inter', 'Arial', -apple-system, BlinkMacSystemFont, sans-serif",
    defaultFont: 'sans',
    strokeWidth: 1.25,
    radius: 7,
    roles: {
      backbone: {
        fill: '#DBEAFE',
        stroke: '#1E40AF',
        text: '#1E293B',
        subtext: '#475569',
        pillFill: '#EFF6FF',
        pillStroke: '#3B82F6',
      },
      vision: {
        fill: '#CCFBF1',
        stroke: '#115E59',
        text: '#134E4A',
        subtext: '#475569',
        pillFill: '#F0FDFA',
        pillStroke: '#14B8A6',
      },
      prompt: {
        fill: '#FFE4E6',
        stroke: '#9F1239',
        text: '#1E293B',
        subtext: '#64748B',
        pillFill: '#FFF1F2',
        pillStroke: '#E11D48',
      },
      action: {
        fill: '#FEF3C7',
        stroke: '#92400E',
        text: '#1E293B',
        subtext: '#78350F',
        pillFill: '#FDE68A',
        pillStroke: '#B45309',
      },
      caption: {
        fill: '#EDE9FE',
        stroke: '#5B21B6',
        text: '#1E293B',
        subtext: '#5B21B6',
        pillFill: '#F5F3FF',
        pillStroke: '#7C3AED',
      },
      bbox: {
        fill: '#F1F5F9',
        stroke: '#475569',
        text: '#1E293B',
        subtext: '#64748B',
        pillFill: '#FFFFFF',
        pillStroke: '#64748B',
      },
      expert: {
        fill: '#DCFCE7',
        stroke: '#166534',
        text: '#14532D',
        subtext: '#4D7C5F',
        pillFill: '#F0FDF4',
        pillStroke: '#22C55E',
      },
      surface: {
        fill: '#F8FAFC',
        stroke: '#475569',
        text: '#1E293B',
        subtext: '#64748B',
        pillFill: '#FFFFFF',
        pillStroke: '#64748B',
      },
      overlay: {
        fill: '#FFFFFF',
        stroke: '#334155',
        text: '#0F172A',
        subtext: '#64748B',
        pillFill: '#F8FAFC',
        pillStroke: '#475569',
      },
      attention: {
        fill: '#FFEDD5',
        stroke: '#9A3412',
        text: '#1E293B',
        subtext: '#7C2D12',
        pillFill: '#FED7AA',
        pillStroke: '#C2410C',
      },
      norm: {
        fill: '#E0F2FE',
        stroke: '#075985',
        text: '#0C4A6E',
        subtext: '#475569',
        pillFill: '#F0F9FF',
        pillStroke: '#0284C7',
      },
      accent: {
        fill: '#E0E7FF',
        stroke: '#3730A3',
        text: '#1E1B4B',
        subtext: '#4338CA',
        pillFill: '#EEF2FF',
        pillStroke: '#4F46E5',
      },
      neutral: {
        fill: '#F1F5F9',
        stroke: '#334155',
        text: '#1E293B',
        subtext: '#64748B',
        pillFill: '#FFFFFF',
        pillStroke: '#64748B',
      },
    },
  },

  'monochrome-ink': {
    id: 'monochrome-ink',
    name: 'Monochrome Ink',
    description:
      'Minimal black-and-white grayscale palette inspired by classic textbook & technical monographs.',
    background: '#FFFFFF',
    ink: '#111111',
    mutedInk: '#666666',
    edgeStroke: '#1A1A1A',
    dividerStroke: '#111111',
    groupFill: '#FAFAFA',
    groupStroke: '#444444',
    fontMono: "'JetBrains Mono', 'SF Mono', 'Menlo', monospace",
    fontSans: "'Inter', 'Helvetica Neue', 'Arial', sans-serif",
    defaultFont: 'mono',
    strokeWidth: 1.25,
    radius: 6,
    roles: {
      backbone: {
        fill: '#E2E4E8',
        stroke: '#1A1A1A',
        text: '#111111',
        subtext: '#525252',
        pillFill: '#F3F4F6',
        pillStroke: '#444444',
      },
      vision: {
        fill: '#D8DBE0',
        stroke: '#1A1A1A',
        text: '#111111',
        subtext: '#525252',
        pillFill: '#ECEEF1',
        pillStroke: '#444444',
      },
      prompt: {
        fill: '#F3F3F3',
        stroke: '#1A1A1A',
        text: '#111111',
        subtext: '#555555',
        pillFill: '#FFFFFF',
        pillStroke: '#444444',
      },
      action: {
        fill: '#EAEAEA',
        stroke: '#1A1A1A',
        text: '#111111',
        subtext: '#555555',
        pillFill: '#D4D4D4',
        pillStroke: '#333333',
      },
      caption: {
        fill: '#F5F5F5',
        stroke: '#1A1A1A',
        text: '#111111',
        subtext: '#555555',
        pillFill: '#FFFFFF',
        pillStroke: '#444444',
      },
      bbox: {
        fill: '#EFEFEF',
        stroke: '#1A1A1A',
        text: '#111111',
        subtext: '#555555',
        pillFill: '#FFFFFF',
        pillStroke: '#444444',
      },
      expert: {
        fill: '#E6E6E6',
        stroke: '#1A1A1A',
        text: '#111111',
        subtext: '#555555',
        pillFill: '#F7F7F7',
        pillStroke: '#444444',
      },
      surface: {
        fill: '#FAFAFA',
        stroke: '#262626',
        text: '#111111',
        subtext: '#555555',
        pillFill: '#FFFFFF',
        pillStroke: '#444444',
      },
      overlay: {
        fill: '#FFFFFF',
        stroke: '#111111',
        text: '#111111',
        subtext: '#666666',
        pillFill: '#F5F5F5',
        pillStroke: '#444444',
      },
      attention: {
        fill: '#DFDFDF',
        stroke: '#1A1A1A',
        text: '#111111',
        subtext: '#525252',
        pillFill: '#F2F2F2',
        pillStroke: '#444444',
      },
      norm: {
        fill: '#F0F0F0',
        stroke: '#1A1A1A',
        text: '#111111',
        subtext: '#525252',
        pillFill: '#FFFFFF',
        pillStroke: '#444444',
      },
      accent: {
        fill: '#D6D6D6',
        stroke: '#111111',
        text: '#111111',
        subtext: '#4A4A4A',
        pillFill: '#ECECEC',
        pillStroke: '#333333',
      },
      neutral: {
        fill: '#F4F4F4',
        stroke: '#1A1A1A',
        text: '#111111',
        subtext: '#555555',
        pillFill: '#FFFFFF',
        pillStroke: '#444444',
      },
    },
  },

  'warm-notebook': {
    id: 'warm-notebook',
    name: 'Warm Research Notebook',
    description:
      'Soft ivory paper background with earthy terracotta, sage, slate, and ochre accents for comfortable long-session study.',
    background: '#FCFBF7',
    ink: '#292524',
    mutedInk: '#78716C',
    edgeStroke: '#44403C',
    dividerStroke: '#44403C',
    groupFill: '#F5F2EA',
    groupStroke: '#78716C',
    fontMono: "'JetBrains Mono', 'SF Mono', 'Menlo', monospace",
    fontSans: "'Inter', 'Helvetica Neue', 'Arial', sans-serif",
    defaultFont: 'mono',
    strokeWidth: 1.25,
    radius: 8,
    roles: {
      backbone: {
        fill: '#C6DBE3',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#57534E',
        pillFill: '#DCE9EE',
        pillStroke: '#57727D',
      },
      vision: {
        fill: '#C6DBE3',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#57534E',
        pillFill: '#DCE9EE',
        pillStroke: '#57727D',
      },
      prompt: {
        fill: '#F3D7CE',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#6B554E',
        pillFill: '#EBC2B5',
        pillStroke: '#8F6356',
      },
      action: {
        fill: '#F7EBC1',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#6E623C',
        pillFill: '#ECD088',
        pillStroke: '#8A7136',
      },
      caption: {
        fill: '#E9DBEE',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#635368',
        pillFill: '#DAC5E2',
        pillStroke: '#7A6282',
      },
      bbox: {
        fill: '#E9E6DF',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#635F58',
        pillFill: '#FCFBF7',
        pillStroke: '#635F58',
      },
      expert: {
        fill: '#D5E3CE',
        stroke: '#3A3531',
        text: '#263022',
        subtext: '#54644E',
        pillFill: '#E5EFE0',
        pillStroke: '#5C7254',
      },
      surface: {
        fill: '#F4EFE4',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#6B645A',
        pillFill: '#FCFBF7',
        pillStroke: '#6B645A',
      },
      overlay: {
        fill: '#FFFEFA',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#78716C',
        pillFill: '#F4F1EA',
        pillStroke: '#645F59',
      },
      attention: {
        fill: '#F6DFC4',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#715A40',
        pillFill: '#EDCA9F',
        pillStroke: '#8A6942',
      },
      norm: {
        fill: '#DCE7E6',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#556665',
        pillFill: '#C8D9D7',
        pillStroke: '#526B69',
      },
      accent: {
        fill: '#D5DFF2',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#505E78',
        pillFill: '#C1CFE9',
        pillStroke: '#4F6182',
      },
      neutral: {
        fill: '#EFECE5',
        stroke: '#3A3531',
        text: '#292524',
        subtext: '#69645C',
        pillFill: '#FCFBF7',
        pillStroke: '#69645C',
      },
    },
  },
};

export function getTheme(id?: string): DiagramTheme {
  if (id && id in THEMES) {
    return THEMES[id as ThemeId];
  }
  return THEMES['academic-pastel'];
}

export function listThemes(): Array<{
  id: ThemeId;
  name: string;
  description: string;
  roles: SemanticRole[];
}> {
  return Object.values(THEMES).map((t) => ({
    id: t.id,
    name: t.name,
    description: t.description,
    roles: Object.keys(t.roles) as SemanticRole[],
  }));
}
