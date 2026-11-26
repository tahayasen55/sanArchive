import db from '../db'
import { cleanFileName, deleteImage } from '../imageHandler'

/**
 * Checks whether an image file is still used by any seller, purchase or sale.
 * Purchases keep a copy of the seller pictures, so a picture is only deleted
 * from disk when nothing in the database points to it any more.
 */
export function isImageReferenced(filename) {
  const name = cleanFileName(filename)
  if (!name) return false
  const like = `%${name}%`

  const seller = db
    .prepare(
      `SELECT 1 FROM sellers
       WHERE personPhoto = @name OR idFront = @name OR idBack = @name OR fingerprint = @name
       LIMIT 1`
    )
    .get({ name })
  if (seller) return true

  return ['purchases', 'sales'].some(
    (table) =>
      !!db
        .prepare(
          `SELECT 1 FROM ${table}
           WHERE seller LIKE @like OR items LIKE @like OR previousStore LIKE @like
           LIMIT 1`
        )
        .get({ like })
  )
}

/** Deletes the given files from disk if they are not used anywhere. */
export function cleanupImages(filenames) {
  const unique = [...new Set((filenames || []).map(cleanFileName).filter(Boolean))]
  unique.forEach((name) => {
    try {
      if (!isImageReferenced(name)) deleteImage(name)
    } catch (error) {
      console.error('Image cleanup failed:', error)
    }
  })
}
