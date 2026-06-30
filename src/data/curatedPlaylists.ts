// A few hand-picked public Spotify playlists shown on the landing page as
// ready-to-print examples. Clicking one opens the generator with the playlist
// pre-loaded (see GeneratePage's ?playlist= handling). Names mirror the
// playlists' own Spotify titles; the `?si=` share tokens are dropped since the
// generator only needs the playlist id. `imageUrl` is the Spotify cover art —
// it can go stale if a playlist changes, in which case the card falls back to a
// disc icon.
export interface CuratedPlaylist {
  name: string;
  blurb: string;
  url: string;
  imageUrl?: string;
}

export const CURATED_PLAYLISTS: CuratedPlaylist[] = [
  {
    name: 'Top Hits 2000–2026',
    blurb: 'Two decades of chart-toppers.',
    url: 'https://open.spotify.com/playlist/7E3uEa1emOcbZJuB8sFXeK',
    imageUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67706c0000da846a916ea7ab23e8d51535ca73',
  },
  {
    name: '70s · 80s · 90s Greatest Hits',
    blurb: 'Rock, pop and Motown classics.',
    url: 'https://open.spotify.com/playlist/6cGR8lJ2VPnaM9ePGPdhHI',
    imageUrl:
      'https://mosaic.scdn.co/300/ab67616d00001e024121faee8df82c526cbab2beab67616d00001e02b478a8ce3aac61a3675aac2aab67616d00001e02e2dd4e821bcc3f70dc0c8ffdab67616d00001e02e8b066f70c206551210d902b',
  },
  {
    name: 'All Out 70s',
    blurb: 'The biggest songs of the 1970s.',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DWTJ7xPn4vNaz',
    imageUrl:
      'https://i.scdn.co/image/ab67706f0000000241a94d08ee017512668505a3',
  },
  {
    name: 'Old Hits 2000–2020',
    blurb: '2000s & 2010s throwbacks.',
    url: 'https://open.spotify.com/playlist/26sGzSJGUxhqFlvNW4X15t',
    imageUrl:
      'https://mosaic.scdn.co/300/ab67616d00001e0224cab791fbd19b397ab611e7ab67616d00001e0271a4bb7806c949809ab4164bab67616d00001e02ba5db46f4b838ef6027e6f96ab67616d00001e02f1d02a6cec967f8b6b78f76e',
  },
  {
    name: '90s & 2000s Throwbacks',
    blurb: 'Back-in-the-day bangers.',
    url: 'https://open.spotify.com/playlist/0eSpwWFkyiWUuO9AhEMpW0',
    imageUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67706c0000da84111683fde3281fc971e2304f',
  },
  {
    name: 'Best Hits of All Time',
    blurb: 'Popular songs across the decades.',
    url: 'https://open.spotify.com/playlist/414ImOZ0R7hRgmA7DX17bb',
    imageUrl:
      'https://mosaic.scdn.co/300/ab67616d00001e02926f43e7cce571e62720fd46ab67616d00001e02b5c7655529a7102aece0de36ab67616d00001e02ba5db46f4b838ef6027e6f96ab67616d00001e02f051a314bb7eaa973c795176',
  },
  {
    name: 'The Best of the 80s',
    blurb: 'Big hair, bigger choruses.',
    url: 'https://open.spotify.com/playlist/49l9GbetRtsnQC7z3kkiZw',
    imageUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67706c0000da8498d504d6198fb93a3ce5591c',
  },
  {
    name: 'Most Popular Country Songs',
    blurb: 'Classic and modern country hits.',
    url: 'https://open.spotify.com/playlist/1YeLRXaUUJ5hUQ2lKm9Zvo',
    imageUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67706c0000da84f45131a5df5b54482be25e65',
  },
  {
    name: 'Best Soundtracks of All Time',
    blurb: 'Iconic film, TV and game themes.',
    url: 'https://open.spotify.com/playlist/3vDe8D64ytZRKXt0AsJT0B',
    imageUrl:
      'https://mosaic.scdn.co/300/ab67616d00001e02009995e12a6da0545c3c018aab67616d00001e02128ca6b63d83d47c909a43ceab67616d00001e02239a1395e4d595efc28af924ab67616d00001e028b344822c35025ba9439f004',
  },
];
