import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

interface BackupMovie {
  rating: string
  title: string
  originalTitle: string
  year: string
}

interface RatingsMovie {
  name: string
  year: string
  rating: string
}

interface ComparisonResult {
  ratingsMovie: RatingsMovie
  backupMovie: BackupMovie | null
  ratingDiff: number | null
  matched: boolean
}

// Нормализация названия для сравнения
function normalizeTitle(title: string): string {
  if (!title) return ''
  return title
    .toLowerCase()
    .replace(/[^\w\sа-яё]/gi, '') // Сохраняем буквы (включая кириллицу) и пробелы
    .replace(/\s+/g, ' ')
    .trim()
}

// Вычисление похожести строк (простой алгоритм)
function similarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2
  const shorter = str1.length > str2.length ? str2 : str1
  if (longer.length === 0) return 1.0
  
  const distance = levenshteinDistance(longer, shorter)
  return (longer.length - distance) / longer.length
}

// Расстояние Левенштейна
function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = []
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i]
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        )
      }
    }
  }
  
  return matrix[str2.length][str1.length]
}

// Парсинг CSV с табуляцией (backup файл)
function parseBackupCSV(content: string): BackupMovie[] {
  const lines = content.split(/\r?\n/).filter(line => line.trim())
  if (lines.length < 2) return []

  const headerLine = lines[0]
  const headers = headerLine.split('\t').map(h => h.replace(/^"|"$/g, '').trim())

  const ratingIndex = headers.findIndex(h => h === 'My rating')
  const titleIndex = headers.findIndex(h => h === 'Title')
  const originalTitleIndex = headers.findIndex(h => h === 'Original Title')
  const yearIndex = headers.findIndex(h => h === 'Year')

  const movies: BackupMovie[] = []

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

    const rating = values[ratingIndex] || ''
    const title = values[titleIndex] || ''
    const originalTitle = values[originalTitleIndex] || ''
    const year = values[yearIndex] || ''

    if (title && year && rating) {
      movies.push({
        rating: rating.trim(),
        title: title.trim(),
        originalTitle: originalTitle.trim(),
        year: year.trim(),
      })
    }
  }

  return movies
}

// Парсинг CSV с запятыми (ratings файл)
function parseRatingsCSV(content: string): RatingsMovie[] {
  const lines = content.split(/\r?\n/).filter(line => line.trim())
  if (lines.length < 2) return []

  const movies: RatingsMovie[] = []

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
      } else if (char === ',' && !inQuotes) {
        values.push(current.replace(/^"|"$/g, '').trim())
        current = ''
      } else {
        current += char
      }
    }
    values.push(current.replace(/^"|"$/g, '').trim())

    // Формат: Date,Name,Year,Letterboxd URI,Rating
    if (values.length >= 5) {
      const name = values[1] || ''
      const year = values[2] || ''
      const rating = values[4] || ''

      if (name && year && rating) {
        movies.push({
          name: name.trim(),
          year: year.trim(),
          rating: rating.trim(),
        })
      }
    }
  }

  return movies
}

// Поиск соответствующего фильма в backup файле
function findMatchingMovie(
  ratingsMovie: RatingsMovie,
  backupMovies: BackupMovie[]
): BackupMovie | null {
  const normalizedRatingsTitle = normalizeTitle(ratingsMovie.name)
  const ratingsYear = ratingsMovie.year

  if (!normalizedRatingsTitle || !ratingsYear) return null

  let bestMatch: BackupMovie | null = null
  let bestScore = 0

  // Приоритет 1: Точное совпадение по Original Title (английское название) и году
  for (const backupMovie of backupMovies) {
    if (backupMovie.year !== ratingsYear) continue

    const normalizedBackupOriginal = normalizeTitle(backupMovie.originalTitle)
    
    if (normalizedBackupOriginal && normalizedBackupOriginal === normalizedRatingsTitle) {
      return backupMovie // Точное совпадение - возвращаем сразу
    }
  }

  // Приоритет 2: Точное совпадение по Title (русское название) и году
  for (const backupMovie of backupMovies) {
    if (backupMovie.year !== ratingsYear) continue

    const normalizedBackupTitle = normalizeTitle(backupMovie.title)
    
    if (normalizedBackupTitle && normalizedBackupTitle === normalizedRatingsTitle) {
      return backupMovie // Точное совпадение - возвращаем сразу
    }
  }

  // Приоритет 3: Частичное совпадение по Original Title (содержит или содержится)
  for (const backupMovie of backupMovies) {
    if (backupMovie.year !== ratingsYear) continue

    const normalizedBackupOriginal = normalizeTitle(backupMovie.originalTitle)
    
    if (!normalizedBackupOriginal) continue

    // Проверяем, содержит ли одно название другое (минимум 5 символов для избежания ложных совпадений)
    if (normalizedRatingsTitle.length >= 5 && normalizedBackupOriginal.length >= 5) {
      if (
        normalizedBackupOriginal.includes(normalizedRatingsTitle) ||
        normalizedRatingsTitle.includes(normalizedBackupOriginal)
      ) {
        const score = Math.min(
          normalizedRatingsTitle.length / normalizedBackupOriginal.length,
          normalizedBackupOriginal.length / normalizedRatingsTitle.length
        )
        if (score > bestScore) {
          bestScore = score
          bestMatch = backupMovie
        }
      }
    }
  }

  // Приоритет 4: Похожесть строк (fuzzy matching) по Original Title
  for (const backupMovie of backupMovies) {
    if (backupMovie.year !== ratingsYear) continue

    const normalizedBackupOriginal = normalizeTitle(backupMovie.originalTitle)
    
    if (!normalizedBackupOriginal || normalizedBackupOriginal.length < 3) continue

    const sim = similarity(normalizedRatingsTitle, normalizedBackupOriginal)
    
    // Если похожесть больше 0.85, считаем это совпадением
    if (sim > 0.85 && sim > bestScore) {
      bestScore = sim
      bestMatch = backupMovie
    }
  }

  // Приоритет 5: Частичное совпадение по Title (русское название)
  if (!bestMatch) {
    for (const backupMovie of backupMovies) {
      if (backupMovie.year !== ratingsYear) continue

      const normalizedBackupTitle = normalizeTitle(backupMovie.title)
      
      if (!normalizedBackupTitle) continue

      if (normalizedRatingsTitle.length >= 5 && normalizedBackupTitle.length >= 5) {
        if (
          normalizedBackupTitle.includes(normalizedRatingsTitle) ||
          normalizedRatingsTitle.includes(normalizedBackupTitle)
        ) {
          const score = Math.min(
            normalizedRatingsTitle.length / normalizedBackupTitle.length,
            normalizedBackupTitle.length / normalizedRatingsTitle.length
          ) * 0.5 // Понижаем приоритет русских названий
          if (score > bestScore) {
            bestScore = score
            bestMatch = backupMovie
          }
        }
      }
    }
  }

  return bestMatch
}

export async function GET() {
  try {
    const backupPath = path.join(process.cwd(), 'backup_270232_votes.csv')
    const ratingsPath = path.join(process.cwd(), 'ratings.csv')

    if (!fs.existsSync(backupPath) || !fs.existsSync(ratingsPath)) {
      return NextResponse.json(
        { error: 'Файлы не найдены' },
        { status: 404 }
      )
    }

    // Читаем backup файл (может быть UTF-16)
    const backupBuffer = fs.readFileSync(backupPath)
    const isUTF16 = backupBuffer[0] === 0xff && backupBuffer[1] === 0xfe

    let backupContent: string
    if (isUTF16) {
      backupContent = backupBuffer.slice(2).toString('utf16le')
    } else {
      backupContent = backupBuffer.toString('utf8')
    }

    // Читаем ratings файл (обычно UTF-8)
    const ratingsContent = fs.readFileSync(ratingsPath, 'utf8')

    // Парсим оба файла
    const backupMovies = parseBackupCSV(backupContent)
    const ratingsMovies = parseRatingsCSV(ratingsContent)

    // Сравниваем фильмы
    const comparisons: ComparisonResult[] = []

    for (const ratingsMovie of ratingsMovies) {
      const backupMovie = findMatchingMovie(ratingsMovie, backupMovies)

      let ratingDiff: number | null = null
      if (backupMovie) {
        const ratingsRating = parseFloat(ratingsMovie.rating.replace(',', '.')) * 2
        const backupRating = parseFloat(backupMovie.rating.replace(',', '.'))

        if (!isNaN(ratingsRating) && !isNaN(backupRating)) {
          ratingDiff = ratingsRating - backupRating
        }
      }

      comparisons.push({
        ratingsMovie,
        backupMovie,
        ratingDiff,
        matched: backupMovie !== null,
      })
    }

    // Фильтруем только те, где оценки различаются
    const differences = comparisons.filter(
      (comp) => comp.matched && comp.ratingDiff !== null && Math.abs(comp.ratingDiff!) > 0.01
    )

    return NextResponse.json({
      totalRatings: ratingsMovies.length,
      totalBackup: backupMovies.length,
      matched: comparisons.filter((c) => c.matched).length,
      differences: differences.length,
      comparisons: differences.sort((a, b) => {
        // Сортируем по абсолютной разнице оценок (по убыванию)
        const diffA = Math.abs(a.ratingDiff || 0)
        const diffB = Math.abs(b.ratingDiff || 0)
        return diffB - diffA
      }),
    })
  } catch (error) {
    console.error('Ошибка при сравнении файлов:', error)
    return NextResponse.json(
      { error: 'Ошибка при обработке файлов', details: String(error) },
      { status: 500 }
    )
  }
}
