'use client'

import Link from 'next/link'

export default function Home() {
  return (
    <main style={{
      minHeight: '100vh',
      padding: '2rem',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    }}>
      <div style={{
        textAlign: 'center',
        maxWidth: '600px',
      }}>
        <h1 style={{
          color: 'white',
          fontSize: '4rem',
          fontWeight: 'bold',
          marginBottom: '1rem',
          textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
        }}>
          🎬 Movie Checker
        </h1>
        <p style={{
          color: 'white',
          fontSize: '1.5rem',
          marginBottom: '3rem',
        }}>
          Вспомни, какую оценку ты поставил фильму!
        </p>
        <Link
          href="/game"
          style={{
            display: 'inline-block',
            padding: '1.5rem 3rem',
            fontSize: '1.5rem',
            fontWeight: 'bold',
            color: 'white',
            backgroundColor: '#27ae60',
            border: 'none',
            borderRadius: '16px',
            textDecoration: 'none',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            transition: 'all 0.3s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#229954'
            e.currentTarget.style.transform = 'translateY(-2px)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#27ae60'
            e.currentTarget.style.transform = 'translateY(0)'
          }}
        >
          Начать игру
        </Link>
      </div>
    </main>
  )
}

