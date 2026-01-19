'use client'

import { useState, useEffect } from 'react'
import FileUpload from '@/components/FileUpload'
import GameBoard from '@/components/GameBoard'
import Results from '@/components/Results'

const STORAGE_KEY = 'movie-rating-game-progress'

export interface Movie {
  key: string
  title: string
  year: string
  rating: number
  posterUrl?: string
  letterboxdUri?: string // Ссылка на Letterboxd
  // Дополнительные поля из Kinorium
  originalTitle?: string
  type?: string
  genres?: string
  countries?: string
  runtime?: string
  actors?: string
  directors?: string
  worldPremierDate?: string
  ruPremierDate?: string
  digitalPremierDate?: string
  uaPremierDate?: string
  source?: 'kinorium' | 'letterboxd' // Откуда пришли данные
}

export interface GameResult {
  movie: Movie
  guessedRating: number
  actualRating: number
  difference: number
}

interface SavedProgress {
  movies: Movie[]
  currentMovieIndex: number
  results: GameResult[]
  gameStarted: boolean
  gameFinished: boolean
}

export default function GamePage() {
  const [movies, setMovies] = useState<Movie[]>([])
  const [currentMovieIndex, setCurrentMovieIndex] = useState(0)
  const [results, setResults] = useState<GameResult[]>([])
  const [gameStarted, setGameStarted] = useState(false)
  const [gameFinished, setGameFinished] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [maxMovies, setMaxMovies] = useState<number | 'all'>('all')

  // Загрузка прогресса из localStorage при монтировании
  useEffect(() => {
    try {
      // Загружаем сохраненное количество фильмов
      const savedMaxMovies = localStorage.getItem('movie-rating-game-max-movies')
      if (savedMaxMovies) {
        const parsed = JSON.parse(savedMaxMovies)
        setMaxMovies(parsed === 'all' ? 'all' : parsed)
      }

      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const progress: SavedProgress = JSON.parse(saved)
        if (progress.movies && progress.movies.length > 0) {
          setMovies(progress.movies)
          setCurrentMovieIndex(progress.currentMovieIndex || 0)
          setResults(progress.results || [])
          setGameStarted(progress.gameStarted || false)
          setGameFinished(progress.gameFinished || false)
        }
      }
    } catch (error) {
      console.error('Ошибка при загрузке прогресса:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Сохранение прогресса в localStorage при изменении состояния
  useEffect(() => {
    if (!isLoading && gameStarted && movies.length > 0) {
      try {
        const progress: SavedProgress = {
          movies,
          currentMovieIndex,
          results,
          gameStarted,
          gameFinished,
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
      } catch (error) {
        console.error('Ошибка при сохранении прогресса:', error)
      }
    }
  }, [movies, currentMovieIndex, results, gameStarted, gameFinished, isLoading])

  const handleFilesLoaded = (loadedMovies: Movie[]) => {
    // Очищаем старый прогресс при начале новой игры
    localStorage.removeItem(STORAGE_KEY)
    // Перемешиваем фильмы случайным образом
    const shuffled = [...loadedMovies].sort(() => Math.random() - 0.5)
    // Ограничиваем количество фильмов в соответствии с настройками
    const limitedMovies = maxMovies === 'all' 
      ? shuffled 
      : shuffled.slice(0, maxMovies)
    setMovies(limitedMovies)
    setGameStarted(true)
    setCurrentMovieIndex(0)
    setResults([])
    setGameFinished(false)
  }

  const handleRatingSubmit = (guessedRating: number) => {
    const currentMovie = movies[currentMovieIndex]
    const actualRating = currentMovie.rating
    const difference = guessedRating - actualRating

    const result: GameResult = {
      movie: currentMovie,
      guessedRating,
      actualRating,
      difference,
    }

    const newResults = [...results, result]
    setResults(newResults)

    // Переходим к следующему фильму
    if (currentMovieIndex < movies.length - 1) {
      setCurrentMovieIndex(currentMovieIndex + 1)
    } else {
      // Игра закончена
      setGameFinished(true)
    }
  }

  const handleRestart = () => {
    setMovies([])
    setCurrentMovieIndex(0)
    setResults([])
    setGameStarted(false)
    setGameFinished(false)
    localStorage.removeItem(STORAGE_KEY)
  }

  const handleContinueGame = () => {
    // Игра уже восстановлена из localStorage, просто продолжаем
    setGameStarted(true)
  }

  const handleClearProgress = () => {
    localStorage.removeItem(STORAGE_KEY)
    setMovies([])
    setCurrentMovieIndex(0)
    setResults([])
    setGameStarted(false)
    setGameFinished(false)
  }

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        padding: '2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      }}>
        <p style={{ color: 'white', fontSize: '1.2rem' }}>Загрузка...</p>
      </div>
    )
  }

  if (!gameStarted) {
    const hasProgress = movies.length > 0 && results.length > 0
    const progressInfo = hasProgress
      ? `Продолжить игру: ${results.length} из ${movies.length} фильмов пройдено`
      : null

    return (
      <div style={{
        minHeight: '100vh',
        padding: '2rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      }}>
        <h1 style={{
          color: 'white',
          fontSize: '3rem',
          fontWeight: 'bold',
          textAlign: 'center',
          marginBottom: '2rem',
          textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
        }}>
          🎬 Вспомни оценку
        </h1>
        <p style={{
          color: 'white',
          fontSize: '1.2rem',
          textAlign: 'center',
          marginBottom: '3rem',
          maxWidth: '600px',
        }}>
          Загрузите файлы с оценками из Kinorium и/или Letterboxd, 
          и попробуйте вспомнить, какую оценку вы поставили каждому фильму!
        </p>

        {hasProgress && (
          <div style={{
            backgroundColor: 'rgba(255,255,255,0.2)',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '2rem',
            maxWidth: '500px',
            width: '100%',
            textAlign: 'center',
          }}>
            <p style={{
              color: 'white',
              fontSize: '1.1rem',
              marginBottom: '1rem',
            }}>
              💾 Найден сохраненный прогресс
            </p>
            <p style={{
              color: 'white',
              fontSize: '0.9rem',
              marginBottom: '1.5rem',
              opacity: 0.9,
            }}>
              {progressInfo}
            </p>
            <div style={{
              display: 'flex',
              gap: '1rem',
              justifyContent: 'center',
            }}>
              <button
                onClick={handleContinueGame}
                style={{
                  padding: '0.75rem 1.5rem',
                  fontSize: '1rem',
                  fontWeight: 'bold',
                  color: 'white',
                  backgroundColor: '#27ae60',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                }}
              >
                ▶ Продолжить игру
              </button>
              <button
                onClick={handleClearProgress}
                style={{
                  padding: '0.75rem 1.5rem',
                  fontSize: '1rem',
                  fontWeight: 'bold',
                  color: 'white',
                  backgroundColor: '#e74c3c',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                }}
              >
                🗑️ Начать заново
              </button>
            </div>
          </div>
        )}

        {/* Настройки количества фильмов */}
        <div style={{
          backgroundColor: 'rgba(255,255,255,0.15)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '2rem',
          maxWidth: '600px',
          width: '100%',
          backdropFilter: 'blur(10px)',
        }}>
          <p style={{
            color: 'white',
            fontSize: '1.1rem',
            fontWeight: 'bold',
            marginBottom: '1rem',
            textAlign: 'center',
          }}>
            Сколько фильмов вы хотите?
          </p>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
            gap: '0.75rem',
          }}>
            {[10, 30, 50, 100, 200, 500, 1000, 'all'].map((value) => {
              const isSelected = maxMovies === value
              const displayValue = value === 'all' ? 'Все' : value
              return (
                <label
                  key={value}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0.75rem',
                    backgroundColor: isSelected ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    border: `2px solid ${isSelected ? 'white' : 'transparent'}`,
                    transition: 'all 0.2s',
                    fontWeight: isSelected ? 'bold' : 'normal',
                    color: 'white',
                    fontSize: '0.95rem',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)'
                    }
                  }}
                >
                  <input
                    type="radio"
                    name="maxMovies"
                    value={value}
                    checked={isSelected}
                    onChange={(e) => {
                      const newValue = e.target.value === 'all' ? 'all' : parseInt(e.target.value)
                      setMaxMovies(newValue)
                      localStorage.setItem('movie-rating-game-max-movies', JSON.stringify(newValue))
                    }}
                    style={{
                      marginRight: '0.5rem',
                      cursor: 'pointer',
                    }}
                  />
                  {displayValue}
                </label>
              )
            })}
          </div>
        </div>

        <FileUpload onFilesLoaded={handleFilesLoaded} />
      </div>
    )
  }

  if (gameFinished) {
    return (
      <Results 
        results={results} 
        onRestart={handleRestart}
      />
    )
  }

  return (
    <GameBoard
      movie={movies[currentMovieIndex]}
      movieNumber={currentMovieIndex + 1}
      totalMovies={movies.length}
      results={results}
      onRatingSubmit={handleRatingSubmit}
      onSkip={() => {
        if (currentMovieIndex < movies.length - 1) {
          setCurrentMovieIndex(currentMovieIndex + 1)
        } else {
          setGameFinished(true)
        }
      }}
      onRestart={handleRestart}
    />
  )
}

