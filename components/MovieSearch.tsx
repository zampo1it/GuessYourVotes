'use client'

import { useState, FormEvent } from 'react'

interface MovieSearchProps {
  onSearch: (title: string) => void
  loading: boolean
}

export default function MovieSearch({ onSearch, loading }: MovieSearchProps) {
  const [query, setQuery] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      onSearch(query.trim())
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{
      display: 'flex',
      gap: '1rem',
      marginBottom: '2rem',
    }}>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Введите название фильма..."
        disabled={loading}
        style={{
          flex: 1,
          padding: '1rem 1.5rem',
          fontSize: '1.1rem',
          border: 'none',
          borderRadius: '12px',
          outline: 'none',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          transition: 'box-shadow 0.3s',
        }}
        onFocus={(e) => {
          e.currentTarget.style.boxShadow = '0 6px 12px rgba(0,0,0,0.15)'
        }}
        onBlur={(e) => {
          e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)'
        }}
      />
      <button
        type="submit"
        disabled={loading || !query.trim()}
        style={{
          padding: '1rem 2rem',
          fontSize: '1.1rem',
          fontWeight: 'bold',
          color: 'white',
          backgroundColor: loading ? '#95a5a6' : '#3498db',
          border: 'none',
          borderRadius: '12px',
          cursor: loading ? 'not-allowed' : 'pointer',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          transition: 'all 0.3s',
        }}
        onMouseEnter={(e) => {
          if (!loading) {
            e.currentTarget.style.backgroundColor = '#2980b9'
            e.currentTarget.style.transform = 'translateY(-2px)'
            e.currentTarget.style.boxShadow = '0 6px 12px rgba(0,0,0,0.15)'
          }
        }}
        onMouseLeave={(e) => {
          if (!loading) {
            e.currentTarget.style.backgroundColor = '#3498db'
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)'
          }
        }}
      >
        {loading ? 'Поиск...' : 'Найти'}
      </button>
    </form>
  )
}



