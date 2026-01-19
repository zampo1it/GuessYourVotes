import { NextRequest, NextResponse } from 'next/server'

const TMDB_BASE_URL = 'https://api.themoviedb.org/3'
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const title = searchParams.get('title')
  const year = searchParams.get('year')
  const originalTitle = searchParams.get('originalTitle')

  if (!title) {
    return NextResponse.json(
      { error: 'Параметр title обязателен' },
      { status: 400 }
    )
  }

  const apiKey = process.env.TMDB_API_KEY

  if (!apiKey) {
    return NextResponse.json(
      { error: 'TMDB_API_KEY не настроен' },
      { status: 500 }
    )
  }

  try {
    // Функция для поиска постера
    const searchPoster = async (searchTitle: string, searchYear?: string | null): Promise<string | null> => {
      const searchParams = new URLSearchParams({
        api_key: apiKey,
        query: searchTitle,
        language: 'en-US',
      })
      
      if (searchYear) {
        searchParams.append('year', searchYear)
      }

      const searchUrl = `${TMDB_BASE_URL}/search/movie?${searchParams.toString()}`
      const response = await fetch(searchUrl)
      
      if (!response.ok) {
        return null
      }

      const data = await response.json()

      if (data.results && data.results.length > 0) {
        const movie = data.results[0]
        if (movie.poster_path) {
          return `${TMDB_IMAGE_BASE_URL}/w300${movie.poster_path}`
        }
      }
      
      return null
    }

    // Пробуем несколько вариантов поиска
    let posterUrl: string | null = null

    // Попытка 1: Original Title + год (если есть)
    if (!posterUrl && originalTitle && originalTitle !== title) {
      posterUrl = await searchPoster(originalTitle, year)
      // Небольшая задержка между запросами
      if (!posterUrl) {
        await new Promise(resolve => setTimeout(resolve, 200))
      }
    }

    // Попытка 2: Title + год
    if (!posterUrl && title) {
      posterUrl = await searchPoster(title, year)
      if (!posterUrl && year) {
        await new Promise(resolve => setTimeout(resolve, 200))
        // Попытка 3: Title + год+1 (на случай ошибки в данных)
        const yearNum = parseInt(year)
        if (!isNaN(yearNum)) {
          posterUrl = await searchPoster(title, String(yearNum + 1))
        }
      }
    }

    if (posterUrl) {
      return NextResponse.json({ posterUrl })
    }

    return NextResponse.json(
      { error: 'Постер не найден' },
      { status: 404 }
    )
  } catch (error) {
    console.error('TMDB API Error:', error)
    return NextResponse.json(
      { error: 'Ошибка при запросе к TMDB API' },
      { status: 500 }
    )
  }
}
