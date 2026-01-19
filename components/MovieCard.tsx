'use client'

import { Movie } from '@/types/movie'

interface MovieCardProps {
  movie: Movie
}

export default function MovieCard({ movie }: MovieCardProps) {
  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '16px',
      padding: '2rem',
      boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
      display: 'flex',
      gap: '2rem',
      marginTop: '2rem',
      animation: 'fadeIn 0.5s ease-in',
    }}>
      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>

      {movie.Poster && movie.Poster !== 'N/A' && (
        <img
          src={movie.Poster}
          alt={movie.Title}
          style={{
            width: '300px',
            height: '450px',
            objectFit: 'cover',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
          }}
        />
      )}

      <div style={{ flex: 1 }}>
        <h2 style={{
          fontSize: '2.5rem',
          marginBottom: '0.5rem',
          color: '#2c3e50',
        }}>
          {movie.Title}
        </h2>

        <div style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          alignItems: 'center',
        }}>
          <span style={{
            padding: '0.5rem 1rem',
            backgroundColor: '#3498db',
            color: 'white',
            borderRadius: '8px',
            fontSize: '0.9rem',
            fontWeight: 'bold',
          }}>
            {movie.Year}
          </span>
          {movie.Rated && movie.Rated !== 'N/A' && (
            <span style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#e74c3c',
              color: 'white',
              borderRadius: '8px',
              fontSize: '0.9rem',
              fontWeight: 'bold',
            }}>
              {movie.Rated}
            </span>
          )}
          {movie.Runtime && movie.Runtime !== 'N/A' && (
            <span style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#95a5a6',
              color: 'white',
              borderRadius: '8px',
              fontSize: '0.9rem',
            }}>
              {movie.Runtime}
            </span>
          )}
        </div>

        {movie.Plot && movie.Plot !== 'N/A' && (
          <p style={{
            fontSize: '1.1rem',
            lineHeight: '1.6',
            color: '#34495e',
            marginBottom: '1.5rem',
          }}>
            {movie.Plot}
          </p>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}>
          {movie.Director && movie.Director !== 'N/A' && (
            <div>
              <strong style={{ color: '#7f8c8d' }}>Режиссёр:</strong>
              <p style={{ color: '#2c3e50', marginTop: '0.25rem' }}>{movie.Director}</p>
            </div>
          )}
          {movie.Actors && movie.Actors !== 'N/A' && (
            <div>
              <strong style={{ color: '#7f8c8d' }}>Актёры:</strong>
              <p style={{ color: '#2c3e50', marginTop: '0.25rem' }}>{movie.Actors}</p>
            </div>
          )}
          {movie.Genre && movie.Genre !== 'N/A' && (
            <div>
              <strong style={{ color: '#7f8c8d' }}>Жанр:</strong>
              <p style={{ color: '#2c3e50', marginTop: '0.25rem' }}>{movie.Genre}</p>
            </div>
          )}
          {movie.Language && movie.Language !== 'N/A' && (
            <div>
              <strong style={{ color: '#7f8c8d' }}>Язык:</strong>
              <p style={{ color: '#2c3e50', marginTop: '0.25rem' }}>{movie.Language}</p>
            </div>
          )}
        </div>

        <div style={{
          display: 'flex',
          gap: '1.5rem',
          flexWrap: 'wrap',
        }}>
          {movie.imdbRating && movie.imdbRating !== 'N/A' && (
            <div style={{
              padding: '1rem',
              backgroundColor: '#f8f9fa',
              borderRadius: '8px',
              textAlign: 'center',
            }}>
              <div style={{
                fontSize: '0.9rem',
                color: '#7f8c8d',
                marginBottom: '0.5rem',
              }}>
                IMDb Rating
              </div>
              <div style={{
                fontSize: '2rem',
                fontWeight: 'bold',
                color: '#f39c12',
              }}>
                ⭐ {movie.imdbRating}
              </div>
              {movie.imdbVotes && movie.imdbVotes !== 'N/A' && (
                <div style={{
                  fontSize: '0.8rem',
                  color: '#95a5a6',
                  marginTop: '0.25rem',
                }}>
                  {movie.imdbVotes} голосов
                </div>
              )}
            </div>
          )}

          {movie.Metascore && movie.Metascore !== 'N/A' && (
            <div style={{
              padding: '1rem',
              backgroundColor: '#f8f9fa',
              borderRadius: '8px',
              textAlign: 'center',
            }}>
              <div style={{
                fontSize: '0.9rem',
                color: '#7f8c8d',
                marginBottom: '0.5rem',
              }}>
                Metascore
              </div>
              <div style={{
                fontSize: '2rem',
                fontWeight: 'bold',
                color: '#27ae60',
              }}>
                {movie.Metascore}
              </div>
            </div>
          )}

          {movie.BoxOffice && movie.BoxOffice !== 'N/A' && (
            <div style={{
              padding: '1rem',
              backgroundColor: '#f8f9fa',
              borderRadius: '8px',
              textAlign: 'center',
            }}>
              <div style={{
                fontSize: '0.9rem',
                color: '#7f8c8d',
                marginBottom: '0.5rem',
              }}>
                Кассовые сборы
              </div>
              <div style={{
                fontSize: '1.5rem',
                fontWeight: 'bold',
                color: '#27ae60',
              }}>
                {movie.BoxOffice}
              </div>
            </div>
          )}
        </div>

        {movie.Awards && movie.Awards !== 'N/A' && (
          <div style={{
            marginTop: '1.5rem',
            padding: '1rem',
            backgroundColor: '#fff3cd',
            borderRadius: '8px',
            borderLeft: '4px solid #ffc107',
          }}>
            <strong style={{ color: '#856404' }}>🏆 Награды:</strong>
            <p style={{ color: '#856404', marginTop: '0.5rem' }}>{movie.Awards}</p>
          </div>
        )}
      </div>
    </div>
  )
}



