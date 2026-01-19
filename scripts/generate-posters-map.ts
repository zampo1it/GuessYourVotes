import fs from 'fs'
import path from 'path'
import csv from 'csv-parser'
import dotenv from 'dotenv'

// Загружаем переменные окружения из .env.local
dotenv.config({ path: path.join(process.cwd(), '.env.local') })

interface MovieRow {
  'Title': string
  'Original Title': string
  'Year': string
  'Runtime': string
  [key: string]: string
}

const TMDB_API_KEY = process.env.TMDB_API_KEY
const TMDB_BASE_URL = 'https://api.themoviedb.org/3'
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p'
const CSV_FILE = path.join(process.cwd(), 'backup_270232_votes.csv')
const OUTPUT_FILE = path.join(process.cwd(), 'posters-map.json')
const MIN_RUNTIME = 40 // Минимальная длительность в минутах

// Тип для результата: объект, где ключ - "Title+Year", значение - URL постера
type PostersMap = Record<string, string>

// Функция для очистки имени ключа от недопустимых символов
function sanitizeKey(name: string): string {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '') // Удаляем недопустимые символы
    .replace(/\s+/g, '') // Убираем все пробелы
    .trim()
}

// Функция для парсинга длительности фильма в минутах
function parseRuntime(runtime: string | undefined): number | null {
  if (!runtime || !runtime.trim()) {
    return null
  }

  const match = runtime.match(/(\d+)/)
  if (match) {
    const minutes = parseInt(match[1], 10)
    return isNaN(minutes) ? null : minutes
  }

  return null
}

// Функция для получения постеров через TMDb API
async function getPosterUrl(title: string, year?: string): Promise<string | null> {
  if (!TMDB_API_KEY) {
    throw new Error('TMDB_API_KEY не установлен в переменных окружения')
  }

  try {
    // Сначала пробуем поиск по Original Title (для международных названий)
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

    // Проверяем результаты поиска
    if (data.results && data.results.length > 0) {
      const movie = data.results[0]
      
      if (movie.poster_path) {
        // Формируем полный URL постера (w300 = ширина 300px)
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
    console.error('Получить ключ можно на https://www.themoviedb.org/settings/api')
    process.exit(1)
  }

  if (!fs.existsSync(CSV_FILE)) {
    console.error(`❌ Файл не найден: ${CSV_FILE}`)
    process.exit(1)
  }

  console.log('🚀 Начинаю создание карты постеров...')
  console.log(`📁 Выходной файл: ${OUTPUT_FILE}`)
  console.log(`⏱️  Минимальная длительность: ${MIN_RUNTIME} минут`)
  console.log('')

  const movies: MovieRow[] = []
  const postersMap: PostersMap = {}
  let processed = 0
  let skipped = 0
  let skippedShortRuntime = 0
  let skippedNoTitle = 0
  let found = 0
  let notFound = 0
  let errors = 0

  // Читаем CSV файл
  const fileBuffer = fs.readFileSync(CSV_FILE)
  const isUTF16 = fileBuffer[0] === 0xFF && fileBuffer[1] === 0xFE // UTF-16 LE BOM
  
  if (isUTF16) {
    // Читаем как UTF-16 LE (без BOM)
    const content = fileBuffer.slice(2).toString('utf16le')
    const lines = content.split(/\r?\n/).filter(line => line.trim())
    
    if (lines.length === 0) {
      console.error('❌ CSV файл пуст или не может быть прочитан')
      process.exit(1)
    }
    
    // Парсим заголовки из первой строки
    const headerLine = lines[0]
    const headers = headerLine.split('\t').map(h => h.replace(/^"|"$/g, '').trim())
    
    console.log(`📋 Заголовки CSV: ${headers.slice(0, 5).join(', ')}...`)
    console.log('')
    
    // Парсим данные
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue
      
      // Простой парсинг с учетом кавычек
      const values: string[] = []
      let current = ''
      let inQuotes = false
      
      for (let j = 0; j < line.length; j++) {
        const char = line[j]
        if (char === '"') {
          inQuotes = !inQuotes
        } else if (char === '\t' && !inQuotes) {
          values.push(current.replace(/^"|"$/g, ''))
          current = ''
        } else {
          current += char
        }
      }
      values.push(current.replace(/^"|"$/g, ''))
      
      const row: any = {}
      headers.forEach((header, idx) => {
        row[header] = values[idx] || ''
      })
      movies.push(row as MovieRow)
    }
    
    // Обрабатываем фильмы
    await processMovies()
  } else {
    // Обычный UTF-8 файл
    fs.createReadStream(CSV_FILE, { encoding: 'utf8' })
      .pipe(csv({ separator: '\t' }))
      .on('data', (row: MovieRow) => {
        movies.push(row)
      })
      .on('end', async () => {
        await processMovies()
      })
      .on('error', (error) => {
        console.error('❌ Ошибка при чтении CSV:', error)
        process.exit(1)
      })
  }
  
  async function processMovies() {
    console.log(`📋 Найдено фильмов в CSV: ${movies.length}`)
    console.log('')

    for (let i = 0; i < movies.length; i++) {
      const movie = movies[i]
      
      // Получаем данные фильма
      const title = movie['Title']?.trim() || movie['"Title"']?.trim()
      const originalTitle = movie['Original Title']?.trim() || movie['"Original Title"']?.trim()
      const year = movie['Year']?.trim() || movie['"Year"']?.trim()
      const runtime = parseRuntime(movie['Runtime'] || movie['"Runtime"'])

      // Пропускаем фильмы без названия
      if (!title && !originalTitle) {
        skipped++
        skippedNoTitle++
        continue
      }

      // Пропускаем фильмы короче MIN_RUNTIME минут
      if (runtime !== null && runtime < MIN_RUNTIME) {
        skipped++
        skippedShortRuntime++
        continue
      }

      // Формируем ключ: используем Original Title (английское), если есть, иначе Title
      // Это нужно для совместимости с Letterboxd, где обычно английские названия
      const titleForKey = originalTitle || title
      const sanitizedTitle = sanitizeKey(titleForKey)
      const key = `${sanitizedTitle}${year || ''}`

      // Пропускаем, если уже есть в карте
      if (postersMap[key]) {
        skipped++
        continue
      }

      processed++
      
      // Показываем прогресс каждые 50 фильмов
      if (processed % 50 === 0) {
        console.log(`📊 Обработано: ${processed}, Найдено постеров: ${found}, Не найдено: ${notFound}`)
      }

      try {
        // Пробуем найти постер через TMDb API с несколькими попытками
        let posterUrl = null
        const yearNum = year ? parseInt(year) : null
        const yearPlusOne = yearNum ? String(yearNum + 1) : null
        
        // Попытка 1: Original Title + оригинальный год (если есть Original Title)
        if (!posterUrl && originalTitle && originalTitle !== title) {
          posterUrl = await getPosterUrl(originalTitle, year)
          await new Promise(resolve => setTimeout(resolve, 300))
        }
        
        // Попытка 2: Title + оригинальный год
        if (!posterUrl && title) {
          posterUrl = await getPosterUrl(title, year)
          await new Promise(resolve => setTimeout(resolve, 300))
        }
        
        // Попытка 3: Original Title + год+1 (если есть Original Title)
        if (!posterUrl && originalTitle && originalTitle !== title && yearPlusOne) {
          posterUrl = await getPosterUrl(originalTitle, yearPlusOne)
          await new Promise(resolve => setTimeout(resolve, 300))
        }
        
        // Попытка 4: Title + год+1
        if (!posterUrl && title && yearPlusOne) {
          posterUrl = await getPosterUrl(title, yearPlusOne)
          await new Promise(resolve => setTimeout(resolve, 300))
        }

        if (posterUrl) {
          postersMap[key] = posterUrl
          found++
        } else {
          notFound++
        }

      } catch (error) {
        console.error(`   ❌ Ошибка для "${title}":`, error)
        errors++
      }
    }

    // Сохраняем результат в JSON файл
    console.log('')
    console.log('💾 Сохраняю результат в файл...')
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(postersMap, null, 2), 'utf8')

    console.log('')
    console.log('✨ Готово!')
    console.log(`✅ Обработано фильмов: ${processed}`)
    console.log(`📸 Найдено постеров: ${found}`)
    console.log(`❌ Не найдено постеров: ${notFound}`)
    console.log(`⏭️  Пропущено: ${skipped}`)
    console.log(`   - Без названия: ${skippedNoTitle}`)
    console.log(`   - Короче ${MIN_RUNTIME} мин: ${skippedShortRuntime}`)
    console.log(`   - Дубликаты: ${skipped - skippedNoTitle - skippedShortRuntime}`)
    console.log(`❌ Ошибок: ${errors}`)
    console.log(`📁 Результат сохранен в: ${OUTPUT_FILE}`)
    console.log(`📊 Всего записей в карте: ${Object.keys(postersMap).length}`)
  }
}

// Запускаем скрипт
main().catch((error) => {
  console.error('❌ Критическая ошибка:', error)
  process.exit(1)
})

