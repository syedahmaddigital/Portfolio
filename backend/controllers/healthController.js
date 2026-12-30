import { getDbInfo } from '../config/db.js'

export function getHealth(_req, res) {
  const info = getDbInfo()
  return res.json({
    ok: true,
    db: info.state,
    database: info.database,
  })
}
