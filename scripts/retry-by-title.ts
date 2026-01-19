import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'

// Загружаем переменные окружения из .env.local
dotenv.config({ path: path.join(process.cwd(), '.env.local') })

interface MissingPoster {
  key: string
  title: string
  originalTitle: string
  year: string
  runtime: string
}

const TMDB_API_KEY = process.env.TMDB_API_KEY
const TMDB_BASE_URL = 'https://api.themoviedb.org/3'
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p'
const MISSING_POSTERS_FILE = path.join(process.cwd(), 'missing-posters.json')
const POSTERS_MAP_FILE = path.join(process.cwd(), 'posters-map.json')

// Функция для получения постеров через TMDb API
async function getPosterUrl(title: string, year?: string): Promise<string | null> {
  if (!TMDB_API_KEY) {
    throw new Error('TMDB_API_KEY не установлен в переменных окружения')
  }

  try {
    const searchParams = new URLSearchParams({
      api_key: TMDB_API_KEY,
      query: title,
      language: 'en-US',
    })
    
    if (year) {
      searchParams.append('year', year)
    }

    const searchUrl = `${TMDB_BASE_URL}/search/movie?${searchParams.toString()}`
    const response = await fetch(searchUrl)
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()

    if (data.results && data.results.length > 0) {
      const movie = data.results[0]
      
      if (movie.poster_path) {
        return `${TMDB_IMAGE_BASE_URL}/w300${movie.poster_path}`
      }
    }
    
    return null
  } catch (error) {
    console.error(`Ошибка при запросе для "${title}":`, error)
    return null
  }
}

// Основная функция
async function main() {
  if (!TMDB_API_KEY) {
    console.error('❌ Ошибка: TMDB_API_KEY не установлен в переменных окружения')
    console.error('Создайте файл .env.local и добавьте: TMDB_API_KEY=ваш_ключ')
    process.exit(1)
  }

  if (!fs.existsSync(MISSING_POSTERS_FILE)) {
    console.error(`❌ Файл не найден: ${MISSING_POSTERS_FILE}`)
    process.exit(1)
  }

  if (!fs.existsSync(POSTERS_MAP_FILE)) {
    console.error(`❌ Файл не найден: ${POSTERS_MAP_FILE}`)
    console.error('Сначала запустите: npm run generate-posters-map')
    process.exit(1)
  }

  console.log('🔄 Повторный поиск постеров по Title (с годом +1 при необходимости)...')
  console.log('')

  // Загружаем существующие данные
  const missingPosters: MissingPoster[] = JSON.parse(
    fs.readFileSync(MISSING_POSTERS_FILE, 'utf8')
  )

  const postersMap: Record<string, string> = JSON.parse(
    fs.readFileSync(POSTERS_MAP_FILE, 'utf8')
  )

  console.log(`📋 Фильмов без постеров: ${missingPosters.length}`)
  console.log(`📸 Текущих постеров в карте: ${Object.keys(postersMap).length}`)
  console.log('')

  let found = 0
  let foundOnFirstTry = 0
  let foundOnSecondTry = 0
  let notFound = 0
  let errors = 0
  const stillMissing: MissingPoster[] = []

  // Обрабатываем каждый фильм
  for (let i = 0; i < missingPosters.length; i++) {
    const movie = missingPosters[i]
    
    // Показываем прогресс каждые 20 фильмов
    if ((i + 1) % 20 === 0) {
      console.log(`📊 Обработано: ${i + 1}/${missingPosters.length}, Найдено: ${found}, Не найдено: ${notFound}`)
    }

    // Пропускаем, если нет title
    if (!movie.title || movie.title.trim() === '') {
      stillMissing.push(movie)
      notFound++
      continue
    }

    try {
      const originalYear = movie.year ? parseInt(movie.year, 10) : null
      let posterUrl: string | null = null
      let foundYear: string | undefined = undefined

      // Первая попытка: с оригинальным годом
      console.log(`🔍 [${i + 1}/${missingPosters.length}] Попытка 1: "${movie.title}" (год ${movie.year || 'не указан'})`)
      posterUrl = await getPosterUrl(movie.title, movie.year || undefined)
      
      if (posterUrl) {
        foundYear = movie.year
        foundOnFirstTry++
      } else {
        // Вторая попытка: с годом +1
        if (originalYear && !isNaN(originalYear)) {
          const searchYear = String(originalYear + 1)
          console.log(`   🔄 Попытка 2: "${movie.title}" (год ${movie.year} → ${searchYear})`)
          posterUrl = await getPosterUrl(movie.title, searchYear)
          
          if (posterUrl) {
            foundYear = searchYear
            foundOnSecondTry++
          }
        }
      }

      if (posterUrl) {
        // Добавляем в карту постеров
        postersMap[movie.key] = posterUrl
        found++
        console.log(`   ✅ Найден постер для "${movie.title}"${foundYear ? ` (год ${foundYear})` : ''}`)
      } else {
        // Не нашли, добавляем в список все еще отсутствующих
        stillMissing.push(movie)
        notFound++
        console.log(`   ❌ Постер не найден после 2 попыток`)
      }

      // Задержка между запросами (TMDb: 40 запросов в 10 секунд)
      await new Promise(resolve => setTimeout(resolve, 300))

    } catch (error) {
      console.error(`   ❌ Ошибка для "${movie.title}":`, error)
      stillMissing.push(movie)
      errors++
    }
  }

  // Сохраняем обновленную карту постеров
  console.log('')
  console.log('💾 Сохраняю обновленную карту постеров...')
  fs.writeFileSync(POSTERS_MAP_FILE, JSON.stringify(postersMap, null, 2), 'utf8')

  // Сохраняем обновленный список отсутствующих постеров
  console.log('💾 Сохраняю обновленный список отсутствующих постеров...')
  fs.writeFileSync(MISSING_POSTERS_FILE, JSON.stringify(stillMissing, null, 2), 'utf8')

  // Также обновляем текстовый файл
  const textOutput = stillMissing
    .map(m => `${m.key} | ${m.title} (${m.year}) | ${m.originalTitle || 'N/A'} | ${m.runtime} мин`)
    .join('\n')
  
  const textOutputFile = path.join(process.cwd(), 'missing-posters.txt')
  fs.writeFileSync(textOutputFile, textOutput, 'utf8')

  console.log('')
  console.log('✨ Готово!')
  console.log(`✅ Найдено новых постеров: ${found}`)
  console.log(`   - С оригинальным годом: ${foundOnFirstTry}`)
  console.log(`   - С годом +1: ${foundOnSecondTry}`)
  console.log(`❌ Все еще отсутствует: ${stillMissing.length}`)
  console.log(`❌ Ошибок: ${errors}`)
  console.log(`📁 Обновлена карта постеров: ${POSTERS_MAP_FILE}`)
  console.log(`📁 Обновлен список отсутствующих: ${MISSING_POSTERS_FILE}`)
  console.log(`📊 Всего постеров в карте: ${Object.keys(postersMap).length}`)
}

// Запускаем скрипт
main().catch((error) => {
  console.error('❌ Критическая ошибка:', error)
  process.exit(1)
})



