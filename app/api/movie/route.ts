import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const title = searchParams.get('title')

  if (!title) {
    return NextResponse.json(
      { Error: 'Параметр title обязателен' },
      { status: 400 }
    )
  }

  const apiKey = process.env.OMDB_API_KEY

  if (!apiKey) {
    return NextResponse.json(
      { Error: 'OMDB_API_KEY не настроен. Пожалуйста, добавьте ключ в .env.local' },
      { status: 500 }
    )
  }

  try {
    const url = `http://www.omdbapi.com/?apikey=${apiKey}&t=${encodeURIComponent(title)}&plot=full`
    const response = await fetch(url)

    if (!response.ok) {
      throw new Error('Ошибка при запросе к OMDb API')
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error('OMDb API Error:', error)
    return NextResponse.json(
      { Error: 'Ошибка при запросе к OMDb API' },
      { status: 500 }
    )
  }
}



