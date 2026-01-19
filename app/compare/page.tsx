'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface ComparisonResult {
  ratingsMovie: {
    name: string
    year: string
    rating: string
  }
  backupMovie: {
    rating: string
    title: string
    originalTitle: string
    year: string
  } | null
  ratingDiff: number | null
  matched: boolean
}

interface CompareData {
  totalRatings: number
  totalBackup: number
  matched: number
  differences: number
  comparisons: ComparisonResult[]
}

export default function ComparePage() {
  const [data, setData] = useState<CompareData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/compare')
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error)
        } else {
          setData(data)
        }
        setLoading(false)
      })
      .catch((err) => {
        setError('Ошибка при загрузке данных')
        setLoading(false)
        console.error(err)
      })
  }, [])

  const formatRating = (rating: string): string => {
    return rating.replace(',', '.')
  }

  const getRatingColor = (diff: number | null): string => {
    if (diff === null) return '#666'
    if (Math.abs(diff) < 0.5) return '#f39c12'
    if (diff > 0) return '#27ae60'
    return '#e74c3c'
  }

  const getRatingSymbol = (diff: number | null): string => {
    if (diff === null) return ''
    if (diff > 0) return '↑'
    if (diff < 0) return '↓'
    return '='
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          padding: '2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        <div style={{ color: 'white', fontSize: '1.5rem' }}>Загрузка...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div
        style={{
          minHeight: '100vh',
          padding: '2rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        <div style={{ color: 'white', fontSize: '1.5rem', marginBottom: '1rem' }}>
          Ошибка: {error}
        </div>
        <Link
          href="/"
          style={{
            color: 'white',
            textDecoration: 'underline',
          }}
        >
          Вернуться на главную
        </Link>
      </div>
    )
  }

  if (!data) {
    return null
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        padding: '2rem',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '2rem',
          }}
        >
          <h1
            style={{
              color: 'white',
              fontSize: '2.5rem',
              fontWeight: 'bold',
              textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
            }}
          >
            Сравнение оценок
          </h1>
          <Link
            href="/"
            style={{
              color: 'white',
              textDecoration: 'none',
              padding: '0.5rem 1rem',
              backgroundColor: 'rgba(255,255,255,0.2)',
              borderRadius: '8px',
              transition: 'all 0.3s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.3)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)'
            }}
          >
            ← На главную
          </Link>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1rem',
            marginBottom: '2rem',
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.9)',
              padding: '1.5rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
              Всего в ratings.csv
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#667eea' }}>
              {data.totalRatings}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.9)',
              padding: '1.5rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
              Всего в backup файле
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#667eea' }}>
              {data.totalBackup}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.9)',
              padding: '1.5rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
              Найдено совпадений
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#27ae60' }}>
              {data.matched}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.9)',
              padding: '1.5rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
              Различаются оценки
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#e74c3c' }}>
              {data.differences}
            </div>
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'rgba(255,255,255,0.95)',
            borderRadius: '12px',
            padding: '2rem',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
          }}
        >
          <h2
            style={{
              fontSize: '1.5rem',
              fontWeight: 'bold',
              marginBottom: '1.5rem',
              color: '#333',
            }}
          >
            Фильмы с различающимися оценками ({data.differences})
          </h2>

          {data.comparisons.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
              Все оценки совпадают! 🎉
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gap: '1rem',
                maxHeight: '70vh',
                overflowY: 'auto',
              }}
            >
              {data.comparisons.map((comp, index) => (
                <div
                  key={index}
                  style={{
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    padding: '1rem',
                    backgroundColor: '#f9f9f9',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '1rem',
                    }}
                  >
                    <div style={{ flex: '1', minWidth: '200px' }}>
                      <div
                        style={{
                          fontSize: '1.1rem',
                          fontWeight: 'bold',
                          marginBottom: '0.5rem',
                          color: '#333',
                        }}
                      >
                        {comp.ratingsMovie.name}
                      </div>
                      <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
                        Год: {comp.ratingsMovie.year}
                      </div>
                      {comp.backupMovie && (
                        <div style={{ fontSize: '0.85rem', color: '#888', marginTop: '0.5rem' }}>
                          В backup: {comp.backupMovie.title}
                          {comp.backupMovie.originalTitle &&
                            comp.backupMovie.originalTitle !== comp.backupMovie.title && (
                              <span> ({comp.backupMovie.originalTitle})</span>
                            )}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: '1.5rem',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '0.85rem', color: '#666', marginBottom: '0.25rem' }}>
                          ratings.csv (×2)
                        </div>
                        <div
                          style={{
                            fontSize: '1.5rem',
                            fontWeight: 'bold',
                            color: '#667eea',
                          }}
                        >
                          {(parseFloat(formatRating(comp.ratingsMovie.rating)) * 2).toFixed(1)}
                        </div>
                      </div>

                      <div
                        style={{
                          fontSize: '2rem',
                          color: getRatingColor(comp.ratingDiff),
                          fontWeight: 'bold',
                        }}
                      >
                        {getRatingSymbol(comp.ratingDiff)}
                        {comp.ratingDiff !== null
                          ? Math.abs(comp.ratingDiff).toFixed(1)
                          : '?'}
                      </div>

                      {comp.backupMovie && (
                        <div style={{ textAlign: 'center' }}>
                          <div
                            style={{ fontSize: '0.85rem', color: '#666', marginBottom: '0.25rem' }}
                          >
                            backup файл
                          </div>
                          <div
                            style={{
                              fontSize: '1.5rem',
                              fontWeight: 'bold',
                              color: '#764ba2',
                            }}
                          >
                            {formatRating(comp.backupMovie.rating)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
