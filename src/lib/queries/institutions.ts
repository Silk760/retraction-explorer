import { getDb } from '../db';

export interface Institution {
  id: number;
  name: string;
  country: string | null;
  country_code: string | null;
  lat: number | null;
  lng: number | null;
  city: string | null;
  openalex_id: string | null;
  ror_id: string | null;
  retraction_count: number;
}

export interface InstitutionDetail extends Institution {
  reasons: { name: string; category: string; count: number }[];
  timeline: { year: string; count: number }[];
  subjects: { subject: string; count: number }[];
  top_journals: { journal: string; count: number }[];
}

export function searchInstitutions(query: string, limit = 10, country?: string): Institution[] {
  const db = getDb();
  // FTS5 search — escape special characters and add prefix matching
  const sanitized = query.replace(/['"*()]/g, '').trim();
  if (!sanitized) return [];

  const ftsQuery = sanitized.split(/\s+/).map(t => `"${t}"*`).join(' ');

  if (country) {
    return db.prepare(`
      SELECT i.* FROM institutions i
      JOIN institutions_fts fts ON fts.rowid = i.id
      WHERE institutions_fts MATCH ? AND i.country LIKE ?
      ORDER BY i.retraction_count DESC
      LIMIT ?
    `).all(ftsQuery, `%${country === 'SA' ? 'Saudi' : country}%`, limit) as Institution[];
  }

  return db.prepare(`
    SELECT i.* FROM institutions i
    JOIN institutions_fts fts ON fts.rowid = i.id
    WHERE institutions_fts MATCH ?
    ORDER BY i.retraction_count DESC
    LIMIT ?
  `).all(ftsQuery, limit) as Institution[];
}

export function getInstitutionById(id: number): InstitutionDetail | null {
  const db = getDb();
  const inst = db.prepare('SELECT * FROM institutions WHERE id = ?').get(id) as Institution | undefined;
  if (!inst) return null;

  const reasons = db.prepare(`
    SELECT r.name, r.category, COUNT(*) as count
    FROM retraction_reasons rr
    JOIN reasons r ON r.id = rr.reason_id
    JOIN retraction_institutions ri ON ri.retraction_id = rr.retraction_id
    WHERE ri.institution_id = ?
    GROUP BY r.id
    ORDER BY count DESC
  `).all(id) as { name: string; category: string; count: number }[];

  const timeline = db.prepare(`
    SELECT substr(ret.retraction_date, 1, 4) as year, COUNT(DISTINCT ret.id) as count
    FROM retractions ret
    JOIN retraction_institutions ri ON ri.retraction_id = ret.id
    WHERE ri.institution_id = ? AND ret.retraction_date IS NOT NULL
    GROUP BY year
    ORDER BY year
  `).all(id) as { year: string; count: number }[];

  const subjects = db.prepare(`
    SELECT ret.subject, COUNT(*) as count
    FROM retractions ret
    JOIN retraction_institutions ri ON ri.retraction_id = ret.id
    WHERE ri.institution_id = ? AND ret.subject IS NOT NULL AND ret.subject != ''
    GROUP BY ret.subject
    ORDER BY count DESC
    LIMIT 20
  `).all(id) as { subject: string; count: number }[];

  const top_journals = db.prepare(`
    SELECT ret.journal, COUNT(*) as count
    FROM retractions ret
    JOIN retraction_institutions ri ON ri.retraction_id = ret.id
    WHERE ri.institution_id = ? AND ret.journal IS NOT NULL AND ret.journal != ''
    GROUP BY ret.journal
    ORDER BY count DESC
    LIMIT 10
  `).all(id) as { journal: string; count: number }[];

  return { ...inst, reasons, timeline, subjects, top_journals };
}

export function listInstitutions(params: {
  country?: string;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  const db = getDb();
  const { country, sort = 'retraction_count', page = 1, limit = 25 } = params;
  const offset = (page - 1) * limit;

  let where = 'WHERE retraction_count > 0';
  const queryParams: any[] = [];

  if (country) {
    where += ' AND country_code = ?';
    queryParams.push(country);
  }

  const sortCol = sort === 'name' ? 'name ASC' : 'retraction_count DESC';

  const rows = db.prepare(`
    SELECT * FROM institutions ${where} ORDER BY ${sortCol} LIMIT ? OFFSET ?
  `).all(...queryParams, limit, offset) as Institution[];

  const countResult = db.prepare(
    `SELECT COUNT(*) as total FROM institutions ${where}`
  ).get(...queryParams) as { total: number };

  return { institutions: rows, total: countResult.total, page, limit };
}
