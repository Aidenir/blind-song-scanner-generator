// A few hand-picked public Spotify playlists shown on the landing page as
// ready-to-print examples. Clicking one opens the generator with the playlist
// pre-loaded (see GeneratePage's ?playlist= handling). Names mirror the
// playlists' own Spotify titles; the `?si=` share tokens are dropped since the
// generator only needs the playlist id.
export interface CuratedPlaylist {
  name: string;
  blurb: string;
  url: string;
}

export const CURATED_PLAYLISTS: CuratedPlaylist[] = [
  {
    name: 'Top Hits 2000–2026',
    blurb: 'Two decades of chart-toppers.',
    url: 'https://open.spotify.com/playlist/7E3uEa1emOcbZJuB8sFXeK',
  },
  {
    name: '70s · 80s · 90s Greatest Hits',
    blurb: 'Rock, pop and Motown classics.',
    url: 'https://open.spotify.com/playlist/6cGR8lJ2VPnaM9ePGPdhHI',
  },
  {
    name: 'All Out 70s',
    blurb: 'The biggest songs of the 1970s.',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DWTJ7xPn4vNaz',
  },
  {
    name: 'Old Hits 2000–2020',
    blurb: '2000s & 2010s throwbacks.',
    url: 'https://open.spotify.com/playlist/26sGzSJGUxhqFlvNW4X15t',
  },
  {
    name: '90s & 2000s Throwbacks',
    blurb: 'Back-in-the-day bangers.',
    url: 'https://open.spotify.com/playlist/0eSpwWFkyiWUuO9AhEMpW0',
  },
  {
    name: 'Best Hits of All Time',
    blurb: 'Popular songs across the decades.',
    url: 'https://open.spotify.com/playlist/414ImOZ0R7hRgmA7DX17bb',
  },
];
