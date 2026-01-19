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

const CSV_FILE = path.join(process.cwd(), 'backup_270232_votes.csv')
const POSTERS_MAP_FILE = path.join(process.cwd(), 'posters-map.json')
const OUTPUT_FILE = path.join(process.cwd(), 'missing-posters.json')
const MIN_RUNTIME = 40

// Функция для очистки имени ключа от недопустимых символов
function sanitizeKey(name: string): string {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '')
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

// Основная функция
async function main() {
  if (!fs.existsSync(CSV_FILE)) {
    console.error(`❌ Файл не найден: ${CSV_FILE}`)
    process.exit(1)
  }

  if (!fs.existsSync(POSTERS_MAP_FILE)) {
    console.error(`❌ Файл не найден: ${POSTERS_MAP_FILE}`)
    console.error('Сначала запустите: npm run generate-posters-map')
    process.exit(1)
  }

  console.log('🔍 Ищу фильмы без постеров...')
  console.log('')

  // Загружаем карту постеров
  const postersMap: Record<string, string> = JSON.parse(
    fs.readFileSync(POSTERS_MAP_FILE, 'utf8')
  )

  const movies: MovieRow[] = []
  const missingPosters: Array<{
    key: string
    title: string
    originalTitle: string
    year: string
    runtime: string
  }> = []

  // Читаем CSV файл
  const fileBuffer = fs.readFileSync(CSV_FILE)
  const isUTF16 = fileBuffer[0] === 0xFF && fileBuffer[1] === 0xFE

  if (isUTF16) {
    const content = fileBuffer.slice(2).toString('utf16le')
    const lines = content.split(/\r?\n/).filter(line => line.trim())

    if (lines.length === 0) {
      console.error('❌ CSV файл пуст или не может быть прочитан')
      process.exit(1)
    }

    const headerLine = lines[0]
    const headers = headerLine.split('\t').map(h => h.replace(/^"|"$/g, '').trim())

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue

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
  } else {
    // Обычный UTF-8 файл
    return new Promise<void>((resolve, reject) => {
      fs.createReadStream(CSV_FILE, { encoding: 'utf8' })
        .pipe(csv({ separator: '\t' }))
        .on('data', (row: MovieRow) => {
          movies.push(row)
        })
        .on('end', () => {
          processMovies()
          resolve()
        })
        .on('error', reject)
    })
  }

  processMovies()

  function processMovies() {
    console.log(`📋 Найдено фильмов в CSV: ${movies.length}`)
    console.log(`📸 Постеров в карте: ${Object.keys(postersMap).length}`)
    console.log('')

    for (const movie of movies) {
      const title = movie['Title']?.trim() || movie['"Title"']?.trim()
      const originalTitle = movie['Original Title']?.trim() || movie['"Original Title"']?.trim()
      const year = movie['Year']?.trim() || movie['"Year"']?.trim()
      const runtime = movie['Runtime'] || movie['"Runtime"'] || ''

      // Пропускаем фильмы без названия
      if (!title) {
        continue
      }

      // Пропускаем фильмы короче MIN_RUNTIME минут
      const runtimeMinutes = parseRuntime(runtime)
      if (runtimeMinutes !== null && runtimeMinutes < MIN_RUNTIME) {
        continue
      }

      // Формируем ключ: Title+Year
      const sanitizedTitle = sanitizeKey(title)
      const key = `${sanitizedTitle}${year || ''}`

      // Проверяем, есть ли постер в карте
      if (!postersMap[key]) {
        missingPosters.push({
          key,
          title,
          originalTitle: originalTitle || '',
          year: year || '',
          runtime: runtime || '',
        })
      }
    }

    // Сохраняем результат
    console.log('💾 Сохраняю результат...')
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(missingPosters, null, 2), 'utf8')

    // Также создаем текстовый файл для удобства
    const textOutput = missingPosters
      .map(m => `${m.key} | ${m.title} (${m.year}) | ${m.originalTitle || 'N/A'} | ${m.runtime} мин`)
      .join('\n')
    
    const textOutputFile = path.join(process.cwd(), 'missing-posters.txt')
    fs.writeFileSync(textOutputFile, textOutput, 'utf8')

    console.log('')
    console.log('✨ Готово!')
    console.log(`❌ Фильмов без постеров: ${missingPosters.length}`)
    console.log(`📁 JSON файл: ${OUTPUT_FILE}`)
    console.log(`📄 Текстовый файл: ${textOutputFile}`)
    console.log('')
    console.log('Первые 10 фильмов без постеров:')
    missingPosters.slice(0, 10).forEach((m, i) => {
      console.log(`  ${i + 1}. ${m.title} (${m.year}) - ${m.originalTitle || 'N/A'}`)
    })
  }
}

// Запускаем скрипт
main().catch((error) => {
  console.error('❌ Критическая ошибка:', error)
  process.exit(1)
})



