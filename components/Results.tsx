'use client'

import { GameResult } from '@/app/game/page'

interface ResultsProps {
  results: GameResult[]
  onRestart: () => void
}

export default function Results({ results, onRestart }: ResultsProps) {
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
    if (diff === 0) return 'Угадал правильно'
    if (diff === -1) return 'Ошибся на 1 в меньшую сторону'
    if (diff === 1) return 'Ошибся на 1 в большую сторону'
    if (diff < 0) return `Ошибся на ${Math.abs(diff)} в меньшую сторону`
    return `Ошибся на ${diff} в большую сторону`
  }

  const getGroupColor = (diff: number): string => {
    if (diff === 0) return '#27ae60'
    if (Math.abs(diff) === 1) return '#f39c12'
    if (Math.abs(diff) === 2) return '#e67e22'
    return '#e74c3c'
  }

  const totalMovies = results.length
  const correct = groupedResults[0]?.length || 0
  const accuracy = totalMovies > 0 ? ((correct / totalMovies) * 100).toFixed(1) : '0'

  return (
    <div style={{
      minHeight: '100vh',
      padding: '2rem',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
      }}>
        <h1 style={{
          color: 'white',
          fontSize: '3rem',
          fontWeight: 'bold',
          textAlign: 'center',
          marginBottom: '1rem',
          textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
        }}>
          🎬 Результаты
        </h1>

        <div style={{
          backgroundColor: 'white',
          borderRadius: '16px',
          padding: '2rem',
          marginBottom: '2rem',
          textAlign: 'center',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
        }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.5rem',
            marginBottom: '2rem',
          }}>
            <div>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#2c3e50', margin: 0 }}>
                {totalMovies}
              </p>
              <p style={{ color: '#7f8c8d', margin: 0 }}>Всего фильмов</p>
            </div>
            <div>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#27ae60', margin: 0 }}>
                {correct}
              </p>
              <p style={{ color: '#7f8c8d', margin: 0 }}>Угадано правильно</p>
            </div>
            <div>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#3498db', margin: 0 }}>
                {accuracy}%
              </p>
              <p style={{ color: '#7f8c8d', margin: 0 }}>Точность</p>
            </div>
          </div>

          <button
            onClick={onRestart}
            style={{
              padding: '1rem 2rem',
              fontSize: '1.1rem',
              fontWeight: 'bold',
              color: 'white',
              backgroundColor: '#3498db',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
            }}
          >
            Начать заново
          </button>
        </div>

        {/* Заголовок секции с результатами */}
        <h2 style={{
          color: 'white',
          fontSize: '2rem',
          fontWeight: 'bold',
          textAlign: 'center',
          marginBottom: '0.5rem',
          textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
        }}>
          📊 Детальные результаты
        </h2>
        <p style={{
          color: 'white',
          textAlign: 'center',
          marginBottom: '1.5rem',
          fontSize: '1rem',
          opacity: 0.95,
        }}>
          Ниже вы найдете все фильмы, сгруппированные по точности ваших ответов. 
          Каждая колонка показывает фильмы, где вы угадали правильно или ошиблись на определенное количество баллов.
        </p>

        {/* Подсказка о прокрутке, если колонок много */}
        {sortedGroups.length > 3 && (
          <p style={{
            color: 'white',
            textAlign: 'center',
            marginBottom: '1rem',
            fontSize: '0.9rem',
            opacity: 0.9,
          }}>
            💡 Прокрутите вправо, чтобы увидеть все группы результатов
          </p>
        )}

        {/* Колонки с группами - показываем все сразу */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          overflowX: 'auto',
          paddingBottom: '1rem',
          paddingTop: '1rem',
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(255,255,255,0.5) transparent',
        }}>
          {sortedGroups.map((group) => (
            <div
              key={group.difference}
              style={{
                backgroundColor: 'white',
                borderRadius: '12px',
                padding: '1rem',
                minWidth: '320px',
                maxWidth: '320px',
                boxShadow: group.difference === 0 
                  ? '0 8px 25px rgba(39, 174, 96, 0.4)' 
                  : '0 6px 20px rgba(0,0,0,0.3)',
                border: `4px solid ${getGroupColor(group.difference)}`,
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s, box-shadow 0.2s',
                ...(group.difference === 0 && {
                  transform: 'scale(1.02)',
                  zIndex: 10,
                }),
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.4)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.3)'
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
              <p style={{
                fontSize: '2rem',
                fontWeight: 'bold',
                textAlign: 'center',
                color: '#2c3e50',
                margin: '0 0 1rem 0',
              }}>
                {group.count}
              </p>

              {/* Список фильмов в колонке */}
              <div style={{
                flex: 1,
                maxHeight: 'calc(100vh - 400px)',
                minHeight: '400px',
                overflowY: 'auto',
                borderTop: '2px solid #ecf0f1',
                paddingTop: '1rem',
                scrollbarWidth: 'thin',
              }}>
                {group.movies.map((result, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '0.75rem',
                      marginBottom: '0.75rem',
                      backgroundColor: '#f8f9fa',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.75rem',
                    }}
                  >
                    {result.movie.posterUrl && (
                      <img
                        src={result.movie.posterUrl}
                        alt={result.movie.title}
                        style={{
                          width: '40px',
                          height: '60px',
                          objectFit: 'cover',
                          borderRadius: '4px',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{
                        fontWeight: 'bold',
                        margin: '0 0 0.25rem 0',
                        fontSize: '0.85rem',
                        color: '#2c3e50',
                        wordBreak: 'break-word',
                      }}>
                        {result.movie.title}
                      </p>
                      {result.movie.year && (
                        <p style={{
                          margin: '0 0 0.25rem 0',
                          fontSize: '0.75rem',
                          color: '#95a5a6',
                        }}>
                          {result.movie.year}
                        </p>
                      )}
                      <p style={{
                        margin: '0 0 0.25rem 0',
                        fontSize: '0.8rem',
                        color: '#7f8c8d',
                      }}>
                        Вы: <strong>{result.guessedRating}</strong> | Правильно: <strong>{result.actualRating}</strong>
                      </p>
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
                            marginTop: '0.25rem',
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
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

