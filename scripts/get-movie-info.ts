import dotenv from 'dotenv'
import path from 'path'

// Загружаем переменные окружения из .env.local
dotenv.config({ path: path.join(process.cwd(), '.env.local') })

const TMDB_API_KEY = process.env.TMDB_API_KEY
const TMDB_BASE_URL = 'https://api.themoviedb.org/3'

// Примеры использования TMDb API для получения информации о фильме

async function searchMovieByTitle(title: string, year?: string) {
  if (!TMDB_API_KEY) {
    throw new Error('TMDB_API_KEY не установлен')
  }

  const searchParams = new URLSearchParams({
    api_key: TMDB_API_KEY,
    query: title,
    language: 'en-US',
  })
  
  if (year) {
    searchParams.append('year', year)
  }

  const url = `${TMDB_BASE_URL}/search/movie?${searchParams.toString()}`
  const response = await fetch(url)
  const data = await response.json()

  return data.results || []
}

async function getMovieById(movieId: number) {
  if (!TMDB_API_KEY) {
    throw new Error('TMDB_API_KEY не установлен')
  }

  const url = `${TMDB_BASE_URL}/movie/${movieId}?api_key=${TMDB_API_KEY}&language=en-US`
  const response = await fetch(url)
  const data = await response.json()

  return data
}

async function findMovieByImdbId(imdbId: string) {
  if (!TMDB_API_KEY) {
    throw new Error('TMDB_API_KEY не установлен')
  }

  // imdbId должен быть в формате "tt1234567"
  const imdbIdFormatted = imdbId.startsWith('tt') ? imdbId : `tt${imdbId}`
  
  const url = `${TMDB_BASE_URL}/find/${imdbIdFormatted}?api_key=${TMDB_API_KEY}&external_source=imdb_id`
  const response = await fetch(url)
  const data = await response.json()

  return data
}

// Пример использования
async function main() {
  const args = process.argv.slice(2)
  
  if (args.length === 0) {
    console.log('Использование:')
    console.log('  npm run get-movie-info "Inception" 2010')
    console.log('  npm run get-movie-info --id 27205')
    console.log('  npm run get-movie-info --imdb tt1375666')
    return
  }

  try {
    if (args[0] === '--id' && args[1]) {
      // Поиск по TMDb ID
      const movieId = parseInt(args[1])
      console.log(`🔍 Ищу фильм по ID: ${movieId}`)
      const movie = await getMovieById(movieId)
      console.log('\n📽️ Результат:')
      console.log(JSON.stringify(movie, null, 2))
      
    } else if (args[0] === '--imdb' && args[1]) {
      // Поиск по IMDb ID
      const imdbId = args[1]
      console.log(`🔍 Ищу фильм по IMDb ID: ${imdbId}`)
      const result = await findMovieByImdbId(imdbId)
      console.log('\n📽️ Результат:')
      console.log(JSON.stringify(result, null, 2))
      
    } else {
      // Поиск по названию
      const title = args[0]
      const year = args[1]
      console.log(`🔍 Ищу фильм: "${title}"${year ? ` (${year})` : ''}`)
      const results = await searchMovieByTitle(title, year)
      
      if (results.length === 0) {
        console.log('❌ Фильм не найден')
      } else {
        console.log(`\n✅ Найдено результатов: ${results.length}`)
        console.log('\n📽️ Первый результат:')
        console.log(JSON.stringify(results[0], null, 2))
        
        if (results.length > 1) {
          console.log(`\n... и еще ${results.length - 1} результатов`)
        }
      }
    }
  } catch (error) {
    console.error('❌ Ошибка:', error)
  }
}

main()



