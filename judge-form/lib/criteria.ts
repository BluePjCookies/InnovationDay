export const LEVELS = ['Emerging', 'Developing', 'Competent', 'Exemplary']

export const GROUPS = [
  { title: 'Functionality', weight: 45, items: [
    { key: 'implemented_features', label: 'Implemented features', w: 15 },
    { key: 'ease_of_use', label: 'Ease of use', w: 15 },
    { key: 'innovation', label: 'Innovation & originality', w: 15 },
  ]},
  { title: 'Practicality', weight: 30, items: [
    { key: 'relevance', label: 'Relevance to problem statement', w: 15 },
    { key: 'feasibility', label: 'Feasibility', w: 15 },
  ]},
  { title: 'Pitching', weight: 20, items: [
    { key: 'slides', label: 'Slides', w: 4 },
    { key: 'poster', label: 'Poster', w: 4 },
    { key: 'presentation', label: 'Presentation', w: 4 },
    { key: 'demonstration', label: 'Demonstration', w: 4 },
    { key: 'qna', label: 'Q&A', w: 4 },
  ]},
  { title: 'Technical merit', weight: 5, items: [
    { key: 'technical_merit', label: 'Technical merit', w: 5 },
  ]},
]
export const ALL = GROUPS.flatMap(g => g.items)

export const JUDGE_NAMES = ['COL Wong Pui Pin', 'ME6 Noh Kok Tiong', 'ME6 Wu Lian Zheng', 'Mr Ang Thiam Lee', 'Mr Foo Kok Jian', 'Mr Tan Shao Ming']

// Project titles by byte number; the DB entry names stay "Byte N" because results parse the number from them
export const BYTE_TITLES: Record<string, string> = { '1': 'Level Up!', '2': 'FlowSight', '3': 'LOTWATCH', '4': 'RABBITHOLE', '5': 'Wing Admin Hub' }
