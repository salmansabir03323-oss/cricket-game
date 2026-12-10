import type { Team } from './types';

const mk = (id: string, name: string, shortName: string, color: string, secondary: string, emblem: string, names: string[]): Team => ({
  id, name, shortName, color, secondary, emblem,
  players: names.map((n, i) => ({
    id: `${id}-p${i+1}`,
    name: n,
    batting: 55 + ((i * 7 + 13) % 40),
    bowling: 45 + (((10-i) * 9 + 11) % 45),
    role: i < 5 ? 'batsman' : i < 8 ? 'allrounder' : 'bowler',
  })),
});

export const TEAMS: Team[] = [
  mk('pak', 'Pakistan Falcons', 'PAK', '#1a7a3a', '#f5f5f5', '🦅', ['A. Khan','B. Malik','C. Raza','D. Iqbal','E. Nawaz','F. Shah','G. Abbas','H. Ali','I. Wasim','J. Akram','K. Rauf']),
  mk('ind', 'India Tigers', 'IND', '#1e5aa8', '#ff9933', '🐯', ['R. Sharma','S. Verma','V. Patel','A. Singh','K. Yadav','H. Pandit','R. Jadeja','M. Kumar','J. Bumrah','S. Khan','A. Deep']),
  mk('aus', 'Australia Kangaroos', 'AUS', '#e6b800', '#1a5e2a', '🦘', ['T. Warner','J. Smith','M. Labuschagne','G. Maxwell','C. Green','A. Carey','P. Cummins','M. Starc','J. Hazle','N. Lyon','A. Zampa']),
  mk('eng', 'England Lions', 'ENG', '#1a3a6b', '#d32f2f', '🦁', ['J. Root','B. Stokes','H. Brook','J. Buttler','M. Ali','C. Woakes','M. Wood','A. Rashid','J. Archer','S. Broad','O. Pope']),
  mk('nz', 'New Zealand Hawks', 'NZ', '#222222', '#8ecae6', '🦅', ['K. Williamson','D. Conway','G. Phillips','M. Santner','T. Southee','L. Ferguson','D. Mitchell','R. Ravindra','I. Sodhi','T. Latham','N. Wagner']),
  mk('sa', 'South Africa Rhinos', 'SA', '#1b7d3a', '#f9c74f', '🦏', ['Q. Kock','A. Markram','H. Klaasen','D. Miller','M. Jansen','K. Rabada','L. Ngidi','T. Stubbs','A. Nortje','K. Maharaj','R. Hendricks']),
];

export function getTeam(id: string): Team {
  return TEAMS.find(t => t.id === id) ?? TEAMS[0];
}
