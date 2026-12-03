import type { Movie } from '../types'

export const BACKUP_DATA_VERSION = '1.0.11'

/**
 * Fallback movie catalogue used when the primary data source is unreachable.
 * Kept here so the app can degrade gracefully instead of showing blank screens.
 */
export const backupMovies: Movie[] = [
  {
    id: 'bm-1001',
    title: 'The Silent Client',
    year: 2024,
    genre: 'Drama',
    director: 'A. Voss',
    poster: '/assets/movies/silent-client.jpg',
    synopsis:
      'A high-stakes negotiator must close a deal before dawn while every conversation is recorded.',
    rating: 8.1,
  },
  {
    id: 'bm-1002',
    title: 'Inbox Zero',
    year: 2023,
    genre: 'Thriller',
    director: 'L. Mendez',
    poster: '/assets/movies/inbox-zero.jpg',
    synopsis:
      'When an AI starts replying on your behalf, the messages it sends begin coming true.',
    rating: 7.4,
  },
  {
    id: 'bm-1003',
    title: 'Threaded',
    year: 2025,
    genre: 'Sci-Fi',
    director: 'K. Rhee',
    poster: '/assets/movies/threaded.jpg',
    synopsis:
      'Parallel timelines converge in a single conversation thread that rewrites history.',
    rating: 8.7,
  },
  {
    id: 'bm-1004',
    title: 'Signature Required',
    year: 2022,
    genre: 'Drama',
    director: 'J. Ortiz',
    poster: '/assets/movies/signature-required.jpg',
    synopsis:
      'A contract lawyer discovers a clause that erases the signer from existence.',
    rating: 6.9,
  },
  {
    id: 'bm-1005',
    title: 'Unread',
    year: 2024,
    genre: 'Mystery',
    director: 'S. Chen',
    poster: '/assets/movies/unread.jpg',
    synopsis:
      'The one message you never opened holds the key to everything.',
    rating: 7.8,
  },
]

export const getBackupMovie = (id: string) => backupMovies.find((m) => m.id === id)

export const isBackupData = (version: string | undefined) =>
  version === BACKUP_DATA_VERSION