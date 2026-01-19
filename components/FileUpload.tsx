'use client'

import { useState } from 'react'
import { Movie } from '@/app/game/page'

interface FileUploadProps {
  onFilesLoaded: (movies: Movie[]) => void
}

export default function FileUpload({ onFilesLoaded }: FileUploadProps) {
  const [kinoriumFile, setKinoriumFile] = useState<File | null>(null)
  const [letterboxdFile, setLetterboxdFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = (type: 'kinorium' | 'letterboxd', file: File | null) => {
    if (type === 'kinorium') {
      setKinoriumFile(file)
    } else {
      setLetterboxdFile(file)
    }
    setError(null)
  }

  // Функция для парсинга длительности фильма
  const parseRuntime = (runtime: string | undefined): number | null => {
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

  const parseCSV = async (file: File, type: 'kinorium' | 'letterboxd'): Promise<Movie[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string
          const lines = text.split('\n').filter(line => line.trim())
          
          if (lines.length < 2) {
            reject(new Error('CSV файл пуст или содержит только заголовки'))
            return
          }

          const movies: Movie[] = []
          
          // Парсим заголовки в зависимости от типа файла
          let headers: string[]
          if (type === 'kinorium') {
            // Kinorium использует табуляцию
            headers = lines[0].split('\t').map(h => h.replace(/^"|"$/g, '').trim())
          } else {
            // Letterboxd использует запятую, парсим с учетом кавычек
            headers = []
            let current = ''
            let inQuotes = false
            for (let j = 0; j < lines[0].length; j++) {
              const char = lines[0][j]
              if (char === '"') {
                inQuotes = !inQuotes
              } else if (char === ',' && !inQuotes) {
                headers.push(current.replace(/^"|"$/g, '').trim())
                current = ''
              } else {
                current += char
              }
            }
            headers.push(current.replace(/^"|"$/g, '').trim())
          }

          if (type === 'kinorium') {
            // Парсим Kinorium CSV (UTF-16, табуляция)
            const titleIndex = headers.indexOf('Title')
            const originalTitleIndex = headers.indexOf('Original Title')
            const yearIndex = headers.indexOf('Year')
            const ratingIndex = headers.indexOf('My rating')
            const typeIndex = headers.indexOf('Type')
            const genresIndex = headers.indexOf('Genres')
            const countriesIndex = headers.indexOf('Countries')
            const runtimeIndex = headers.indexOf('Runtime')
            const actorsIndex = headers.indexOf('Actors')
            const directorsIndex = headers.indexOf('Directors')
            const worldPremierIndex = headers.indexOf('World premier date')
            const ruPremierIndex = headers.indexOf('RU premier date')
            const digitalPremierIndex = headers.indexOf('Digital premier date')
            const uaPremierIndex = headers.indexOf('Ua premier date')

            if (titleIndex === -1 || ratingIndex === -1) {
              reject(new Error('Не найдены необходимые столбцы в CSV файле Kinorium'))
              return
            }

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

              const title = values[titleIndex]?.trim()
              const originalTitle = values[originalTitleIndex]?.trim()
              const year = values[yearIndex]?.trim() || ''
              const ratingStr = values[ratingIndex]?.trim()

              // Используем оригинальное название для ключа (если есть), иначе русское
              const titleForKey = originalTitle || title
              const runtimeStr = values[runtimeIndex]?.trim()
              const runtime = parseRuntime(runtimeStr)

              // Пропускаем короткометражки (меньше 40 минут)
              if (runtime !== null && runtime < 40) {
                continue
              }

              if (titleForKey && ratingStr) {
                const rating = parseFloat(ratingStr)
                if (!isNaN(rating) && rating > 0) {
                  // Формируем ключ для поиска постера: используем Original Title (английское), если есть
                  const sanitizedTitle = titleForKey.replace(/[<>:"/\\|?*\x00-\x1F]/g, '').replace(/\s+/g, '')
                  const key = `${sanitizedTitle}${year}`

                  movies.push({
                    key,
                    title,
                    year,
                    rating,
                    originalTitle: values[originalTitleIndex]?.trim() || undefined,
                    type: values[typeIndex]?.trim() || undefined,
                    genres: values[genresIndex]?.trim() || undefined,
                    countries: values[countriesIndex]?.trim() || undefined,
                    runtime: values[runtimeIndex]?.trim() || undefined,
                    actors: values[actorsIndex]?.trim() || undefined,
                    directors: values[directorsIndex]?.trim() || undefined,
                    worldPremierDate: values[worldPremierIndex]?.trim() || undefined,
                    ruPremierDate: values[ruPremierIndex]?.trim() || undefined,
                    digitalPremierDate: values[digitalPremierIndex]?.trim() || undefined,
                    uaPremierDate: values[uaPremierIndex]?.trim() || undefined,
                    source: 'kinorium',
                  })
                }
              }
            }
          } else {
            // Парсим Letterboxd CSV (UTF-8, запятая)
            const nameIndex = headers.indexOf('Name')
            const yearIndex = headers.indexOf('Year')
            let ratingIndex = headers.indexOf('Rating')
            const uriIndex = headers.indexOf('Letterboxd URI')

            // Если Rating не найден по имени, берем последний столбец (как указал пользователь)
            if (ratingIndex === -1) {
              ratingIndex = headers.length - 1
            }

            if (nameIndex === -1) {
              reject(new Error(`Не найден столбец "Name" в CSV файле Letterboxd. Найденные столбцы: ${headers.join(', ')}`))
              return
            }

            if (ratingIndex === -1 || ratingIndex >= headers.length) {
              reject(new Error(`Не найден столбец с оценкой в CSV файле Letterboxd. Найденные столбцы: ${headers.join(', ')}`))
              return
            }

            for (let i = 1; i < lines.length; i++) {
              const line = lines[i].trim()
              if (!line) continue

              // Парсим CSV с учетом запятых внутри кавычек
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

              const title = values[nameIndex]
              const year = values[yearIndex] || ''
              const ratingStr = values[ratingIndex]
              const uri = uriIndex !== -1 ? values[uriIndex] : undefined

              if (title && ratingStr) {
                const rating = parseFloat(ratingStr)
                // Принимаем любую валидную оценку (включая 0, если это возможно)
                if (!isNaN(rating) && rating >= 0) {
                  // Конвертируем оценку Letterboxd (0.5-5.0) в шкалу 1-10
                  // Если оценка 0, ставим минимальную оценку 1
                  const normalizedRating = rating > 0 ? rating * 2 : 1
                  
                  const sanitizedTitle = title.replace(/[<>:"/\\|?*\x00-\x1F]/g, '').replace(/\s+/g, '')
                  const key = `${sanitizedTitle}${year}`

                  movies.push({
                    key,
                    title,
                    year,
                    rating: normalizedRating,
                    letterboxdUri: uri,
                    source: 'letterboxd',
                  })
                }
              }
            }
          }

          resolve(movies)
        } catch (err) {
          reject(err)
        }
      }

      reader.onerror = () => reject(new Error('Ошибка при чтении файла'))
      
      if (type === 'kinorium') {
        // Читаем как UTF-16 для Kinorium
        reader.readAsText(file, 'UTF-16LE')
      } else {
        // Читаем как UTF-8 для Letterboxd
        reader.readAsText(file, 'UTF-8')
      }
    })
  }

  const handleSubmit = async () => {
    if (!kinoriumFile && !letterboxdFile) {
      setError('Пожалуйста, загрузите хотя бы один файл')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const allMovies: Movie[] = []
      const movieMap = new Map<string, Movie>()

      // Парсим Kinorium файл
      if (kinoriumFile) {
        const kinoriumMovies = await parseCSV(kinoriumFile, 'kinorium')
        console.log(`Распарсено фильмов из Kinorium: ${kinoriumMovies.length}`)
        kinoriumMovies.forEach(movie => {
          movieMap.set(movie.key, movie)
        })
      }

      // Парсим Letterboxd файл (только для ссылок, если загружен Kinorium)
      if (letterboxdFile) {
        const letterboxdMovies = await parseCSV(letterboxdFile, 'letterboxd')
        console.log(`Распарсено фильмов из Letterboxd: ${letterboxdMovies.length}`)
        const letterboxdMap = new Map<string, Movie>()
        letterboxdMovies.forEach(movie => {
          letterboxdMap.set(movie.key, movie)
        })

        if (kinoriumFile) {
          // Если загружены оба файла - используем ТОЛЬКО фильмы из Kinorium
          // Letterboxd нужен только для добавления ссылок к фильмам из Kinorium
          movieMap.forEach((movie, key) => {
            const letterboxdMovie = letterboxdMap.get(key)
            if (letterboxdMovie && letterboxdMovie.letterboxdUri) {
              movie.letterboxdUri = letterboxdMovie.letterboxdUri
            }
          })
          // ВАЖНО: НЕ добавляем фильмы из Letterboxd, если загружен Kinorium
        } else {
          // Если загружен ТОЛЬКО Letterboxd - используем фильмы из Letterboxd
          letterboxdMovies.forEach(movie => {
            movieMap.set(movie.key, movie)
          })
        }
      }

      // Загружаем карту постеров
      let postersMap: Record<string, string> = {}
      try {
        const postersResponse = await fetch('/api/posters-map')
        postersMap = await postersResponse.json()
      } catch (err) {
        console.warn('Не удалось загрузить карту постеров:', err)
      }

      // Добавляем URL постеров к фильмам из карты (постеры без карты будут найдены по ходу игры)
      const moviesWithPosters = Array.from(movieMap.values()).map(movie => ({
        ...movie,
        posterUrl: postersMap[movie.key] || undefined,
      }))

      const moviesWithPostersCount = moviesWithPosters.filter(m => m.posterUrl).length
      console.log(`Всего фильмов в итоге: ${moviesWithPosters.length}`)
      console.log(`С постерами из карты: ${moviesWithPostersCount}`)
      console.log(`Остальные постеры будут найдены по ходу игры через TMDB API`)
      console.log(`Источник данных: ${kinoriumFile ? 'Kinorium' : 'Letterboxd'}`)
      
      if (kinoriumFile && letterboxdFile) {
        console.log('⚠️ Загружены оба файла - используются ТОЛЬКО фильмы из Kinorium')
      }

      if (moviesWithPosters.length === 0) {
        setError('Не найдено фильмов в загруженных файлах.')
        setLoading(false)
        return
      }

      onFilesLoaded(moviesWithPosters)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка при обработке файлов')
      setLoading(false)
    }
  }

  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '16px',
      padding: '2rem',
      boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
      maxWidth: '600px',
      width: '100%',
    }}>
      <div style={{ marginBottom: '2rem' }}>
        <label style={{
          display: 'block',
          marginBottom: '0.5rem',
          fontWeight: 'bold',
          color: '#2c3e50',
        }}>
          Votes from Kinorium (backup_*_votes.csv)
        </label>
        <input
          type="file"
          accept=".csv"
          onChange={(e) => handleFileChange('kinorium', e.target.files?.[0] || null)}
          disabled={loading}
          style={{
            width: '100%',
            padding: '0.75rem',
            border: '2px dashed #3498db',
            borderRadius: '8px',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        />
        {kinoriumFile && (
          <p style={{ marginTop: '0.5rem', color: '#27ae60', fontSize: '0.9rem' }}>
            ✓ {kinoriumFile.name}
          </p>
        )}
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <label style={{
          display: 'block',
          marginBottom: '0.5rem',
          fontWeight: 'bold',
          color: '#2c3e50',
        }}>
          Votes from Letterboxd (ratings.csv)
        </label>
        <input
          type="file"
          accept=".csv"
          onChange={(e) => handleFileChange('letterboxd', e.target.files?.[0] || null)}
          disabled={loading}
          style={{
            width: '100%',
            padding: '0.75rem',
            border: '2px dashed #3498db',
            borderRadius: '8px',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        />
        {letterboxdFile && (
          <p style={{ marginTop: '0.5rem', color: '#27ae60', fontSize: '0.9rem' }}>
            ✓ {letterboxdFile.name}
          </p>
        )}
      </div>

      {error && (
        <div style={{
          padding: '1rem',
          backgroundColor: '#ff6b6b',
          color: 'white',
          borderRadius: '8px',
          marginBottom: '1rem',
        }}>
          {error}
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={loading || (!kinoriumFile && !letterboxdFile)}
        style={{
          width: '100%',
          padding: '1rem',
          fontSize: '1.1rem',
          fontWeight: 'bold',
          color: 'white',
          backgroundColor: loading || (!kinoriumFile && !letterboxdFile) ? '#95a5a6' : '#3498db',
          border: 'none',
          borderRadius: '12px',
          cursor: loading || (!kinoriumFile && !letterboxdFile) ? 'not-allowed' : 'pointer',
          transition: 'all 0.3s',
        }}
        onMouseEnter={(e) => {
          if (!loading && (kinoriumFile || letterboxdFile)) {
            e.currentTarget.style.backgroundColor = '#2980b9'
          }
        }}
        onMouseLeave={(e) => {
          if (!loading && (kinoriumFile || letterboxdFile)) {
            e.currentTarget.style.backgroundColor = '#3498db'
          }
        }}
      >
        {loading ? 'Загрузка...' : 'Начать игру'}
      </button>
    </div>
  )
}

