'use client'

import { useState, useEffect } from 'react'
import { Movie, GameResult } from '@/app/game/page'

interface GameBoardProps {
  movie: Movie
  movieNumber: number
  totalMovies: number
  results: GameResult[]
  onRatingSubmit: (rating: number) => void
  onSkip: () => void
  onRestart: () => void
}

export default function GameBoard({ movie, movieNumber, totalMovies, results, onRatingSubmit, onSkip, onRestart }: GameBoardProps) {
  const [rating, setRating] = useState<number | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [guessedRating, setGuessedRating] = useState<number | null>(null)
  const [showResultsPanel, setShowResultsPanel] = useState(false)
  const [currentPosterUrl, setCurrentPosterUrl] = useState<string | undefined>(movie.posterUrl)
  const [isLoadingPoster, setIsLoadingPoster] = useState(false)

  // Сбрасываем состояние при смене фильма
  useEffect(() => {
    setRating(null)
    setShowResult(false)
    setGuessedRating(null)
    setCurrentPosterUrl(movie.posterUrl)
    setIsLoadingPoster(false)
  }, [movie])

  // Ищем постер через API, если его нет
  useEffect(() => {
    if (!movie.posterUrl && !isLoadingPoster) {
      setIsLoadingPoster(true)
      
      const searchPoster = async () => {
        try {
          const params = new URLSearchParams({
            title: movie.title,
          })
          
          if (movie.year) {
            params.append('year', movie.year)
          }
          
          if (movie.originalTitle && movie.originalTitle !== movie.title) {
            params.append('originalTitle', movie.originalTitle)
          }

          const response = await fetch(`/api/poster?${params.toString()}`)
          
          if (response.ok) {
            const data = await response.json()
            if (data.posterUrl) {
              setCurrentPosterUrl(data.posterUrl)
              // Обновляем постер в объекте фильма для сохранения в результатах
              movie.posterUrl = data.posterUrl
            }
          }
        } catch (err) {
          console.warn(`Не удалось найти постер для "${movie.title}":`, err)
        } finally {
          setIsLoadingPoster(false)
        }
      }

      searchPoster()
    }
  }, [movie, isLoadingPoster])

  const handleRatingClick = (selectedRating: number) => {
    setRating(selectedRating)
    setGuessedRating(selectedRating)
    setShowResult(true)
    
    // Показываем результат 2 секунды, затем переходим дальше
    setTimeout(() => {
      onRatingSubmit(selectedRating)
    }, 2000)
  }

  const progress = (movieNumber / totalMovies) * 100

  // Группируем результаты по разнице
  const groupedResults = results.reduce((acc, result) => {
    const diff = result.difference
    if (!acc[diff]) {
      acc[diff] = []
    }
    acc[diff].push(result)
    return acc
  }, {} as Record<number, GameResult[]>)

  // Сортируем группы по разнице
  const sortedGroups = Object.entries(groupedResults)
    .map(([diff, movies]) => ({
      difference: parseInt(diff),
      movies,
      count: movies.length,
    }))
    .sort((a, b) => a.difference - b.difference)

  const getGroupLabel = (diff: number): string => {
    if (diff === 0) return '✅ Правильно'
    if (diff === -1) return '❌ -1'
    if (diff === 1) return '❌ +1'
    if (diff < 0) return `❌ -${Math.abs(diff)}`
    return `❌ +${diff}`
  }

  const getGroupColor = (diff: number): string => {
    if (diff === 0) return '#27ae60'
    if (Math.abs(diff) === 1) return '#f39c12'
    if (Math.abs(diff) === 2) return '#e67e22'
    return '#e74c3c'
  }

  const correct = groupedResults[0]?.length || 0
  const totalAnswered = results.length
  const accuracy = totalAnswered > 0 ? ((correct / totalAnswered) * 100).toFixed(1) : '0'

  return (
    <div style={{
      minHeight: '100vh',
      padding: '2rem',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      position: 'relative',
    }}>
      {/* Прогресс бар */}
      <div style={{
        width: '100%',
        maxWidth: '800px',
        marginBottom: '2rem',
      }}>
        <div style={{
          width: '100%',
          height: '8px',
          backgroundColor: 'rgba(255,255,255,0.3)',
          borderRadius: '4px',
          overflow: 'hidden',
        }}>
          <div style={{
            width: `${progress}%`,
            height: '100%',
            backgroundColor: 'white',
            transition: 'width 0.3s',
          }} />
        </div>
        <p style={{
          color: 'white',
          textAlign: 'center',
          marginTop: '0.5rem',
          fontSize: '1rem',
        }}>
          Фильм {movieNumber} из {totalMovies}
        </p>
      </div>

      {/* Постер и форма */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '16px',
        padding: '1.5rem',
        boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
        maxWidth: '600px',
        maxHeight: 'calc(100vh - 12rem)',
        width: '100%',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        <div style={{
          overflowY: 'auto',
          overflowX: 'hidden',
          flex: 1,
          paddingRight: '0.5rem',
        }}>
          {currentPosterUrl ? (
            <img
              src={currentPosterUrl}
              alt={movie.title}
              style={{
                width: '100%',
                maxWidth: '250px',
                height: 'auto',
                maxHeight: '375px',
                objectFit: 'cover',
                borderRadius: '12px',
                marginBottom: '1.5rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
              }}
            />
          ) : (
            <div style={{
              width: '100%',
              maxWidth: '250px',
              height: '375px',
              backgroundColor: '#ecf0f1',
              borderRadius: '12px',
              marginBottom: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem',
            }}>
              {isLoadingPoster ? (
                <>
                  <div 
                    className="poster-spinner"
                    style={{
                      width: '40px',
                      height: '40px',
                      border: '4px solid #bdc3c7',
                      borderTop: '4px solid #3498db',
                      borderRadius: '50%',
                      marginBottom: '0.5rem',
                    }} 
                  />
                  <span style={{ color: '#95a5a6', fontSize: '0.9rem' }}>Поиск постера...</span>
                </>
              ) : (
                <span style={{ color: '#95a5a6' }}>Нет постера</span>
              )}
            </div>
          )}

        <h2 style={{
          fontSize: '1.5rem',
          marginBottom: '0.5rem',
          color: '#2c3e50',
          lineHeight: '1.3',
        }}>
          {movie.title}
        </h2>

        {/* Дополнительная информация, если есть данные из Kinorium */}
        {movie.source === 'kinorium' && (
          <div style={{
            textAlign: 'left',
            marginBottom: '1.5rem',
            padding: '1rem',
            backgroundColor: '#f8f9fa',
            borderRadius: '8px',
          }}>
            {movie.originalTitle && movie.originalTitle !== movie.title && (
              <p style={{
                fontSize: '1rem',
                color: '#7f8c8d',
                margin: '0 0 0.5rem 0',
                fontStyle: 'italic',
              }}>
                {movie.originalTitle}
              </p>
            )}
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '0.5rem',
              fontSize: '0.9rem',
            }}>
              {movie.year && (
                <div>
                  <strong style={{ color: '#7f8c8d' }}>Год:</strong>
                  <span style={{ color: '#2c3e50', marginLeft: '0.5rem' }}>{movie.year}</span>
                </div>
              )}
              {movie.type && (
                <div>
                  <strong style={{ color: '#7f8c8d' }}>Тип:</strong>
                  <span style={{ color: '#2c3e50', marginLeft: '0.5rem' }}>{movie.type}</span>
                </div>
              )}
              {movie.genres && (
                <div>
                  <strong style={{ color: '#7f8c8d' }}>Жанр:</strong>
                  <span style={{ color: '#2c3e50', marginLeft: '0.5rem' }}>{movie.genres}</span>
                </div>
              )}
              {movie.countries && (
                <div>
                  <strong style={{ color: '#7f8c8d' }}>Страна:</strong>
                  <span style={{ color: '#2c3e50', marginLeft: '0.5rem' }}>{movie.countries}</span>
                </div>
              )}
              {movie.runtime && (
                <div>
                  <strong style={{ color: '#7f8c8d' }}>Длительность:</strong>
                  <span style={{ color: '#2c3e50', marginLeft: '0.5rem' }}>{movie.runtime} мин</span>
                </div>
              )}
              {movie.directors && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <strong style={{ color: '#7f8c8d' }}>Режиссёр:</strong>
                  <span style={{ color: '#2c3e50', marginLeft: '0.5rem' }}>{movie.directors}</span>
                </div>
              )}
              {movie.actors && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <strong style={{ color: '#7f8c8d' }}>Актёры:</strong>
                  <span style={{ color: '#2c3e50', marginLeft: '0.5rem' }}>{movie.actors}</span>
                </div>
              )}
              {(movie.worldPremierDate || movie.ruPremierDate || movie.digitalPremierDate || movie.uaPremierDate) && (
                <div style={{ gridColumn: '1 / -1', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #ecf0f1' }}>
                  <strong style={{ color: '#7f8c8d' }}>Премьеры:</strong>
                  <div style={{ marginTop: '0.25rem', fontSize: '0.85rem' }}>
                    {movie.worldPremierDate && (
                      <span style={{ color: '#2c3e50', marginRight: '1rem' }}>
                        Мир: {movie.worldPremierDate.split(' ')[0]}
                      </span>
                    )}
                    {movie.ruPremierDate && (
                      <span style={{ color: '#2c3e50', marginRight: '1rem' }}>
                        РФ: {movie.ruPremierDate.split(' ')[0]}
                      </span>
                    )}
                    {movie.digitalPremierDate && (
                      <span style={{ color: '#2c3e50', marginRight: '1rem' }}>
                        Цифра: {movie.digitalPremierDate.split(' ')[0]}
                      </span>
                    )}
                    {movie.uaPremierDate && (
                      <span style={{ color: '#2c3e50' }}>
                        UA: {movie.uaPremierDate.split(' ')[0]}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Просто год, если только Letterboxd */}
        {movie.source === 'letterboxd' && movie.year && (
          <p style={{
            fontSize: '1.2rem',
            color: '#7f8c8d',
            marginBottom: '2rem',
          }}>
            {movie.year}
          </p>
        )}
        </div>

        {/* Кнопки оценки - всегда видны внизу */}
        {showResult && guessedRating !== null ? (
          <div style={{
            padding: '1.5rem',
            backgroundColor: guessedRating === movie.rating ? '#27ae60' : '#e74c3c',
            color: 'white',
            borderRadius: '12px',
            marginBottom: '1rem',
          }}>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
              {guessedRating === movie.rating ? '✅ Правильно!' : '❌ Не угадали'}
            </p>
            <p style={{ fontSize: '1.2rem' }}>
              Вы: {guessedRating} | Правильно: {movie.rating}
            </p>
          </div>
        ) : (
          <>
            <p style={{
              fontSize: '1.2rem',
              color: '#2c3e50',
              marginBottom: '1.5rem',
            }}>
              Какую оценку вы поставили этому фильму?
            </p>

            {!showResult ? (
              <div style={{
                display: 'flex',
                gap: '0.25rem',
                marginBottom: '1.5rem',
                justifyContent: 'center',
                alignItems: 'center',
                flexWrap: 'nowrap',
              }}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                  // Определяем цвет в зависимости от оценки
                  let buttonColor = '#ecf0f1'
                  if (num >= 1 && num <= 4) {
                    buttonColor = rating === num ? '#e74c3c' : '#ec7063'
                  } else if (num >= 5 && num <= 6) {
                    buttonColor = rating === num ? '#f39c12' : '#f7dc6f'
                  } else if (num >= 7 && num <= 10) {
                    buttonColor = rating === num ? '#27ae60' : '#58d68d'
                  }

                  return (
                    <button
                      key={num}
                      onClick={() => handleRatingClick(num)}
                      disabled={showResult}
                      style={{
                        width: '45px',
                        height: '45px',
                        padding: 0,
                        fontSize: '1.2rem',
                        fontWeight: 'bold',
                        color: 'white',
                        backgroundColor: buttonColor,
                        border: 'none',
                        borderRadius: '50%',
                        cursor: showResult ? 'not-allowed' : 'pointer',
                        transition: 'all 0.2s',
                        opacity: showResult ? 0.6 : 1,
                        boxShadow: rating === num ? '0 4px 12px rgba(0,0,0,0.3)' : '0 2px 6px rgba(0,0,0,0.2)',
                        transform: rating === num ? 'scale(1.1)' : 'scale(1)',
                      }}
                      onMouseEnter={(e) => {
                        if (!showResult && rating !== num) {
                          e.currentTarget.style.transform = 'scale(1.05)'
                          e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.25)'
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!showResult && rating !== num) {
                          e.currentTarget.style.transform = 'scale(1)'
                          e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.2)'
                        }
                      }}
                    >
                      {num}
                    </button>
                  )
                })}
              </div>
            ) : null}

            <button
              onClick={onSkip}
              style={{
                padding: '0.75rem 1.5rem',
                fontSize: '1rem',
                fontWeight: 'bold',
                color: 'white',
                backgroundColor: '#95a5a6',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              Пропустить
            </button>
          </>
        )}
      </div>

      {/* Кнопка "Начать заново" в левом верхнем углу */}
      <button
        onClick={onRestart}
        style={{
          position: 'fixed',
          top: '2rem',
          left: '2rem',
          padding: '0.75rem 1.5rem',
          fontSize: '1rem',
          fontWeight: 'bold',
          color: 'white',
          backgroundColor: '#e74c3c',
          border: 'none',
          borderRadius: '12px',
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          transition: 'all 0.2s',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#c0392b'
          e.currentTarget.style.transform = 'scale(1.05)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = '#e74c3c'
          e.currentTarget.style.transform = 'scale(1)'
        }}
      >
        🔄 Начать заново
      </button>

      {/* Кнопка для открытия панели результатов */}
      {results.length > 0 && (
        <button
          onClick={() => setShowResultsPanel(!showResultsPanel)}
          style={{
            position: 'fixed',
            top: '2rem',
            right: '2rem',
            padding: '0.75rem 1.5rem',
            fontSize: '1rem',
            fontWeight: 'bold',
            color: 'white',
            backgroundColor: showResultsPanel ? '#e74c3c' : '#3498db',
            border: 'none',
            borderRadius: '12px',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          📊 Результаты ({totalAnswered})
          {showResultsPanel ? ' ✕' : ''}
        </button>
      )}

      {/* Затемнение фона при открытой панели */}
      {showResultsPanel && (
        <div
          onClick={() => setShowResultsPanel(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 998,
          }}
        />
      )}

      {/* Боковая панель с результатами */}
      {showResultsPanel && results.length > 0 && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            width: '90vw',
            maxWidth: '1200px',
            height: '100vh',
            backgroundColor: 'white',
            boxShadow: '-4px 0 20px rgba(0,0,0,0.3)',
            zIndex: 999,
            display: 'flex',
            flexDirection: 'column',
            padding: '1.5rem',
          }}
        >
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: 'bold',
            marginBottom: '1rem',
            color: '#2c3e50',
            borderBottom: '2px solid #ecf0f1',
            paddingBottom: '0.5rem',
          }}>
            📊 Текущие результаты
          </h2>

          {/* Статистика */}
          <div style={{
            backgroundColor: '#f8f9fa',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            gap: '2rem',
            justifyContent: 'center',
          }}>
            <div>
              <span style={{ color: '#7f8c8d', marginRight: '0.5rem' }}>Отвечено:</span>
              <strong style={{ color: '#2c3e50' }}>{totalAnswered}</strong>
            </div>
            <div>
              <span style={{ color: '#7f8c8d', marginRight: '0.5rem' }}>Правильно:</span>
              <strong style={{ color: '#27ae60' }}>{correct}</strong>
            </div>
            <div>
              <span style={{ color: '#7f8c8d', marginRight: '0.5rem' }}>Точность:</span>
              <strong style={{ color: '#3498db' }}>{accuracy}%</strong>
            </div>
          </div>

          {/* Группы результатов - горизонтальные колонки */}
          <div style={{
            display: 'flex',
            gap: '1rem',
            overflowX: 'auto',
            overflowY: 'hidden',
            flex: 1,
            paddingBottom: '1rem',
          }}>
            {sortedGroups.map((group) => (
              <div
                key={group.difference}
                style={{
                  minWidth: '250px',
                  maxWidth: '250px',
                  border: `3px solid ${getGroupColor(group.difference)}`,
                  borderRadius: '12px',
                  padding: '1rem',
                  backgroundColor: '#f8f9fa',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: group.difference === 0 
                    ? '0 4px 12px rgba(39, 174, 96, 0.3)' 
                    : '0 2px 8px rgba(0,0,0,0.2)',
                }}
              >
                <div style={{
                  backgroundColor: getGroupColor(group.difference),
                  color: 'white',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  textAlign: 'center',
                  fontWeight: 'bold',
                  fontSize: '0.9rem',
                }}>
                  {getGroupLabel(group.difference)}
                </div>
                <div style={{
                  textAlign: 'center',
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  color: '#2c3e50',
                  marginBottom: '1rem',
                }}>
                  {group.count}
                </div>
                <div style={{
                  flex: 1,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  borderTop: '2px solid #ecf0f1',
                  paddingTop: '1rem',
                }}>
                  {group.movies.map((result, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '0.75rem',
                        backgroundColor: 'white',
                        borderRadius: '6px',
                        fontSize: '0.85rem',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                      }}
                    >
                      {result.movie.posterUrl && (
                        <img
                          src={result.movie.posterUrl}
                          alt={result.movie.title}
                          style={{
                            width: '100%',
                            height: '120px',
                            objectFit: 'cover',
                            borderRadius: '4px',
                            marginBottom: '0.5rem',
                          }}
                        />
                      )}
                      <div style={{ fontWeight: 'bold', color: '#2c3e50', marginBottom: '0.25rem', fontSize: '0.8rem' }}>
                        {result.movie.title}
                      </div>
                      <div style={{ color: '#7f8c8d', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                        Вы: <strong>{result.guessedRating}</strong> | Правильно: <strong>{result.actualRating}</strong>
                      </div>
                      {result.movie.letterboxdUri && (
                        <a
                          href={result.movie.letterboxdUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-block',
                            color: '#00d735',
                            fontSize: '0.75rem',
                            textDecoration: 'none',
                            fontWeight: 'bold',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.textDecoration = 'underline'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.textDecoration = 'none'
                          }}
                        >
                          📽️ Letterboxd →
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

