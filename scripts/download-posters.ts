import fs from 'fs'
import path from 'path'
import csv from 'csv-parser'
import sharp from 'sharp'
import dotenv from 'dotenv'

// Загружаем переменные окружения из .env.local
dotenv.config({ path: path.join(process.cwd(), '.env.local') })

interface MovieRow {
  'Original Title': string
  'Year': string
  'Runtime': string
  [key: string]: string
}

const TMDB_API_KEY = process.env.TMDB_API_KEY
const TMDB_BASE_URL = 'https://api.themoviedb.org/3'
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p'
const POSTERS_DIR = path.join(process.cwd(), 'posters')
const CSV_FILE = path.join(process.cwd(), 'backup_270232_votes.csv')
const MAX_POSTERS = 1000
const MAX_WIDTH = 300

// Создаем папку для постеров
if (!fs.existsSync(POSTERS_DIR)) {
  fs.mkdirSync(POSTERS_DIR, { recursive: true })
}

// Функция для очистки имени файла от недопустимых символов
function sanitizeFileName(name: string): string {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '') // Удаляем недопустимые символы для Windows
    .replace(/\s+/g, '') // Убираем все пробелы для имени файла
    .trim()
}

// Функция для парсинга длительности фильма в минутах
function parseRuntime(runtime: string | undefined): number | null {
  if (!runtime || !runtime.trim()) {
    return null
  }

  // Извлекаем число из строки (может быть "137", "137 min", "1h 37m" и т.д.)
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
    // Поиск фильма через TMDb API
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
      // Берем первый результат (обычно самый релевантный)
      const movie = data.results[0]
      
      // Проверяем, что есть постер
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

// Функция для скачивания и обработки изображения
async function downloadAndResizePoster(
  posterUrl: string,
  outputPath: string
): Promise<boolean> {
  try {
    const response = await fetch(posterUrl)
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const arrayBuffer = await response.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Изменяем размер изображения до 300px в ширину
    await sharp(buffer)
      .resize(MAX_WIDTH, null, {
        withoutEnlargement: true,
        fit: 'inside'
      })
      .jpeg({ quality: 85 })
      .toFile(outputPath)

    return true
  } catch (error) {
    console.error(`Ошибка при скачивании/обработке изображения:`, error)
    return false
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

  console.log('🚀 Начинаю скачивание постеров...')
  console.log(`📁 Папка для постеров: ${POSTERS_DIR}`)
  console.log(`📊 Максимум постеров: ${MAX_POSTERS}`)
  console.log('')

  const movies: MovieRow[] = []
  let downloaded = 0
  let skipped = 0
  let skippedNoTitle = 0
  let skippedShortRuntime = 0
  let skippedExists = 0
  let errors = 0

  // Читаем CSV файл
  // Файл в UTF-16, поэтому читаем его правильно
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
    processMovies()
  } else {
    // Обычный UTF-8 файл
    fs.createReadStream(CSV_FILE, { encoding: 'utf8' })
      .pipe(csv({ separator: '\t' }))
      .on('data', (row: MovieRow) => {
        movies.push(row)
      })
      .on('end', () => {
        processMovies()
      })
      .on('error', (error) => {
        console.error('❌ Ошибка при чтении CSV:', error)
        process.exit(1)
      })
  }
  
  async function processMovies() {
    console.log(`📋 Найдено фильмов в CSV: ${movies.length}`)
    console.log('')

    // Обрабатываем первые MAX_POSTERS фильмов
    const moviesToProcess = movies.slice(0, MAX_POSTERS)

        for (let i = 0; i < moviesToProcess.length; i++) {
          const movie = moviesToProcess[i]
          
          // Отладка: выводим доступные ключи для первых нескольких записей
          if (i < 3) {
            console.log(`🔍 Отладка [${i + 1}]: Доступные ключи:`, Object.keys(movie))
            console.log(`   Original Title:`, movie['Original Title'])
            console.log(`   "Original Title":`, movie['"Original Title"'])
            console.log(`   Все данные:`, JSON.stringify(movie, null, 2).substring(0, 200))
          }
          
          // Пробуем разные варианты названия поля
          const title = movie['Original Title']?.trim() || 
                       movie['"Original Title"']?.trim() ||
                       movie['OriginalTitle']?.trim() ||
                       (movie as any)['Original Title']?.trim()
          const year = movie['Year']?.trim() || 
                      movie['"Year"']?.trim() ||
                      movie['year']?.trim()
          const runtime = parseRuntime(movie['Runtime'] || movie['"Runtime"'] || movie['runtime'])

          if (!title) {
            skipped++
            skippedNoTitle++
            if (i < 5) {
              console.log(`⏭️  [${i + 1}/${moviesToProcess.length}] Пропущен (нет названия)`)
              console.log(`   Доступные поля:`, Object.keys(movie).slice(0, 10).join(', '))
            }
            continue
          }

          // Пропускаем фильмы короче 30 минут
          if (runtime !== null && runtime < 30) {
            if (i < 10 || skippedShortRuntime < 5) {
              console.log(`⏭️  [${i + 1}/${moviesToProcess.length}] Пропущен (длительность ${runtime} мин < 30 мин): "${title}"`)
            }
            skipped++
            skippedShortRuntime++
            continue
          }

          // Формируем имя файла: название_фильма + год.jpg
          const sanitizedTitle = sanitizeFileName(title)
          const fileName = `${sanitizedTitle}${year || ''}.jpg`
          const filePath = path.join(POSTERS_DIR, fileName)

          // Пропускаем, если файл уже существует
          if (fs.existsSync(filePath)) {
            if (i < 5) {
              console.log(`⏭️  [${i + 1}/${moviesToProcess.length}] Пропущен (уже существует): ${fileName}`)
            }
            skipped++
            skippedExists++
            continue
          }

          console.log(`🔍 [${i + 1}/${moviesToProcess.length}] Ищу постер для: "${title}" (${year || 'год неизвестен'})`)

          try {
            // Получаем URL постера
            const posterUrl = await getPosterUrl(title, year)

            if (!posterUrl) {
              console.log(`   ❌ Постер не найден`)
              errors++
              // Небольшая задержка, чтобы не перегружать API (TMDb: 40 запросов в 10 секунд)
              await new Promise(resolve => setTimeout(resolve, 300))
              continue
            }

            // Скачиваем и обрабатываем постер
            const success = await downloadAndResizePoster(posterUrl, filePath)

            if (success) {
              console.log(`   ✅ Скачан: ${fileName}`)
              downloaded++
            } else {
              console.log(`   ❌ Ошибка при скачивании`)
              errors++
            }

            // Задержка между запросами (TMDb: 40 запросов в 10 секунд = ~250ms между запросами)
            await new Promise(resolve => setTimeout(resolve, 300))

          } catch (error) {
            console.error(`   ❌ Ошибка:`, error)
            errors++
          }
        }

    console.log('')
    console.log('✨ Готово!')
    console.log(`✅ Скачано: ${downloaded}`)
    console.log(`⏭️  Пропущено всего: ${skipped}`)
    console.log(`   - Без названия: ${skippedNoTitle}`)
    console.log(`   - Короче 30 мин: ${skippedShortRuntime}`)
    console.log(`   - Уже существует: ${skippedExists}`)
    console.log(`❌ Ошибок: ${errors}`)
    console.log(`📁 Постеры сохранены в: ${POSTERS_DIR}`)
  }
}

// Запускаем скрипт
main().catch((error) => {
  console.error('❌ Критическая ошибка:', error)
  process.exit(1)
})

