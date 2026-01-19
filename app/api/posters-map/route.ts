import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

export async function GET() {
  try {
    const postersMapPath = path.join(process.cwd(), 'posters-map.json')
    
    if (!fs.existsSync(postersMapPath)) {
      return NextResponse.json(
        { error: 'posters-map.json не найден' },
        { status: 404 }
      )
    }

    const postersMap = JSON.parse(fs.readFileSync(postersMapPath, 'utf8'))
    return NextResponse.json(postersMap)
  } catch (error) {
    console.error('Ошибка при чтении posters-map.json:', error)
    return NextResponse.json(
      { error: 'Ошибка при чтении файла постеров' },
      { status: 500 }
    )
  }
}



