import { join, basename } from 'path'
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from 'fs'
import { DATA_DIR } from './paths'

// All pictures (people, ID cards, fingerprints, gold/silver items) are stored as
// files in this folder. The database only keeps the file name.
export const IMAGES_DIR = join(DATA_DIR, 'images')

if (!existsSync(IMAGES_DIR)) {
  mkdirSync(IMAGES_DIR, { recursive: true })
}

const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp']

/**
 * Turns any image value coming from the renderer into a stored file name.
 *  - "data:image/...;base64,..." -> written to disk, new file name returned
 *  - "app-image://img/<name>" / "<name>" -> already stored, clean name returned
 *  - empty -> null
 */
export function saveImage(value) {
  if (!value || typeof value !== 'string') return null

  if (!value.startsWith('data:')) {
    return cleanFileName(value)
  }

  try {
    const matches = value.match(/^data:([A-Za-z-+/.]+);base64,(.+)$/s)
    if (!matches || matches.length !== 3) throw new Error('Invalid image data')

    const imageBuffer = Buffer.from(matches[2], 'base64')
    let extension = (matches[1].split('/')[1] || 'jpg').toLowerCase()
    if (!ALLOWED_EXT.includes(extension)) extension = 'jpg'

    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 11)}.${extension}`
    writeFileSync(join(IMAGES_DIR, filename), imageBuffer)
    return filename
  } catch (error) {
    console.error('Error saving image:', error)
    return null
  }
}

/** Saves a list of images and drops empty values. */
export function saveImageList(list) {
  if (!Array.isArray(list)) return []
  return list.map((img) => saveImage(img)).filter(Boolean)
}

/** Returns only the bare file name (protects against "../" paths). */
export function cleanFileName(value) {
  if (!value) return null
  let name = String(value).replace(/^app-image:\/\//, '')
  name = name.replace(/^\/+/, '').replace(/\/+$/, '')
  if (name.startsWith('img/')) name = name.slice(4)
  name = basename(decodeURIComponent(name))
  return name || null
}

export function deleteImage(filename) {
  const cleanName = cleanFileName(filename)
  if (!cleanName) return
  const filePath = join(IMAGES_DIR, cleanName)
  try {
    if (existsSync(filePath)) unlinkSync(filePath)
  } catch (error) {
    console.error('Error deleting image:', error)
  }
}
