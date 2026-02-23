import { getDb } from '../db';

/**
 * All Saudi queries now work at the UNIVERSITY level using the universities table.
 * Each university aggregates retractions from all its sub-institutions (departments, colleges, etc.)
 * via the university_institutions junction table.
 */

export function getSaudiStats() {
  const db = getDb();

  const totalRetractions = (db.prepare(`
    SELECT COUNT(DISTINCT ri.retraction_id) as c
    FROM university_institutions ui
    JOIN retraction_institutions ri ON ri.institution_id = ui.institution_id
    JOIN universities u ON u.id = ui.university_id
  `).get() as any).c;

  const totalUniversities = (db.prepare(
    `SELECT COUNT(*) as c FROM universities WHERE retraction_count > 0`
  ).get() as any).c;

  const totalJournals = (db.prepare(`
    SELECT COUNT(DISTINCT r.journal) as c
    FROM retractions r
    JOIN retraction_institutions ri ON ri.retraction_id = r.id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE r.journal IS NOT NULL AND r.journal != ''
  `).get() as any).c;

  const topReason = db.prepare(`
    SELECT rea.name, rea.category, COUNT(*) as count
    FROM retraction_reasons rr
    JOIN reasons rea ON rea.id = rr.reason_id
    JOIN retraction_institutions ri ON ri.retraction_id = rr.retraction_id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    GROUP BY rea.id
    ORDER BY count DESC
    LIMIT 1
  `).get() as { name: string; category: string; count: number } | undefined;

  return {
    totalRetractions,
    totalUniversities,
    totalJournals,
    topReason: topReason || null,
  };
}

export function getSaudiTopUniversities(limit = 20) {
  const db = getDb();
  return db.prepare(`
    SELECT u.id, u.name, u.city, u.lat, u.lng, u.retraction_count
    FROM universities u
    WHERE u.retraction_count > 0
    ORDER BY u.retraction_count DESC
    LIMIT ?
  `).all(limit);
}

export function getSaudiTimeline() {
  const db = getDb();
  return db.prepare(`
    SELECT substr(r.retraction_date, 1, 4) as period, COUNT(DISTINCT r.id) as count
    FROM retractions r
    JOIN retraction_institutions ri ON ri.retraction_id = r.id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE r.retraction_date IS NOT NULL
    GROUP BY period
    ORDER BY period
  `).all();
}

export function getSaudiReasons() {
  const db = getDb();
  return db.prepare(`
    SELECT rea.category as name, COUNT(DISTINCT rr.retraction_id) as count
    FROM retraction_reasons rr
    JOIN reasons rea ON rea.id = rr.reason_id
    JOIN retraction_institutions ri ON ri.retraction_id = rr.retraction_id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    GROUP BY rea.category
    ORDER BY count DESC
  `).all();
}

export function getSaudiRecentRetractions(limit = 10) {
  const db = getDb();
  return db.prepare(`
    SELECT DISTINCT r.id, r.title, r.journal, r.retraction_date, r.doi, r.retraction_nature
    FROM retractions r
    JOIN retraction_institutions ri ON ri.retraction_id = r.id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE r.retraction_date IS NOT NULL
    ORDER BY r.retraction_date DESC
    LIMIT ?
  `).all(limit);
}

export function getSaudiMapData(params: { reason?: string; min_count?: number }) {
  const db = getDb();
  const { reason, min_count = 1 } = params;

  if (reason) {
    return db.prepare(`
      SELECT u.id, u.name, u.lat, u.lng, u.city,
             'Saudi Arabia' as country, 'SA' as country_code,
             COUNT(DISTINCT ri.retraction_id) as retraction_count
      FROM universities u
      JOIN university_institutions ui ON ui.university_id = u.id
      JOIN retraction_institutions ri ON ri.institution_id = ui.institution_id
      JOIN retraction_reasons rr ON rr.retraction_id = ri.retraction_id
      JOIN reasons rea ON rea.id = rr.reason_id
      WHERE u.lat IS NOT NULL AND u.lng IS NOT NULL
        AND (rea.name = ? OR rea.category = ?)
      GROUP BY u.id
      HAVING retraction_count >= ?
      ORDER BY retraction_count DESC
    `).all(reason, reason, min_count);
  }

  return db.prepare(`
    SELECT u.id, u.name, u.lat, u.lng, u.city,
           'Saudi Arabia' as country, 'SA' as country_code,
           u.retraction_count
    FROM universities u
    WHERE u.lat IS NOT NULL AND u.lng IS NOT NULL
      AND u.retraction_count >= ?
    ORDER BY u.retraction_count DESC
  `).all(min_count);
}

export function searchSaudiUniversities(query: string, limit = 10) {
  const db = getDb();
  const sanitized = query.replace(/['"*()]/g, '').trim();
  if (!sanitized) return [];

  const ftsQuery = sanitized.split(/\s+/).map(t => `"${t}"*`).join(' ');

  return db.prepare(`
    SELECT u.id, u.name, u.city, u.lat, u.lng,
           'Saudi Arabia' as country, 'SA' as country_code,
           u.retraction_count
    FROM universities u
    JOIN universities_fts fts ON fts.rowid = u.id
    WHERE universities_fts MATCH ?
    ORDER BY u.retraction_count DESC
    LIMIT ?
  `).all(ftsQuery, limit);
}

export function getUniversityById(id: number) {
  const db = getDb();
  const uni = db.prepare('SELECT * FROM universities WHERE id = ?').get(id) as any;
  if (!uni) return null;

  const reasons = db.prepare(`
    SELECT rea.name, rea.category, COUNT(DISTINCT rr.retraction_id) as count
    FROM retraction_reasons rr
    JOIN reasons rea ON rea.id = rr.reason_id
    JOIN retraction_institutions ri ON ri.retraction_id = rr.retraction_id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE ui.university_id = ?
    GROUP BY rea.id
    ORDER BY count DESC
  `).all(id);

  const timeline = db.prepare(`
    SELECT substr(r.retraction_date, 1, 4) as year, COUNT(DISTINCT r.id) as count
    FROM retractions r
    JOIN retraction_institutions ri ON ri.retraction_id = r.id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE ui.university_id = ? AND r.retraction_date IS NOT NULL
    GROUP BY year
    ORDER BY year
  `).all(id);

  const subjects = db.prepare(`
    SELECT r.subject, COUNT(DISTINCT r.id) as count
    FROM retractions r
    JOIN retraction_institutions ri ON ri.retraction_id = r.id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE ui.university_id = ? AND r.subject IS NOT NULL AND r.subject != ''
    GROUP BY r.subject
    ORDER BY count DESC
    LIMIT 20
  `).all(id);

  const top_journals = db.prepare(`
    SELECT r.journal, COUNT(DISTINCT r.id) as count
    FROM retractions r
    JOIN retraction_institutions ri ON ri.retraction_id = r.id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE ui.university_id = ? AND r.journal IS NOT NULL AND r.journal != ''
    GROUP BY r.journal
    ORDER BY count DESC
    LIMIT 10
  `).all(id);

  return { ...uni, reasons, timeline, subjects, top_journals };
}

export function getUniversityRetractions(params: {
  university_id: number;
  reason?: string;
  from?: string;
  to?: string;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  const db = getDb();
  const { university_id, reason, from, to, sort = 'date_desc', page = 1, limit = 20 } = params;
  const offset = (page - 1) * limit;

  const conditions = ['ui.university_id = ?'];
  const queryParams: any[] = [university_id];

  if (reason) {
    conditions.push('r.id IN (SELECT rr.retraction_id FROM retraction_reasons rr JOIN reasons rea ON rea.id = rr.reason_id WHERE rea.name = ? OR rea.category = ?)');
    queryParams.push(reason, reason);
  }
  if (from) {
    conditions.push('r.retraction_date >= ?');
    queryParams.push(from);
  }
  if (to) {
    conditions.push('r.retraction_date <= ?');
    queryParams.push(to);
  }

  const where = conditions.join(' AND ');
  const orderBy = sort === 'date_asc' ? 'r.retraction_date ASC' : 'r.retraction_date DESC';

  const rows = db.prepare(`
    SELECT DISTINCT r.id, r.title, r.journal, r.subject, r.retraction_date, r.doi, r.retraction_nature, r.author
    FROM retractions r
    JOIN retraction_institutions ri ON ri.retraction_id = r.id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE ${where}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `).all(...queryParams, limit, offset);

  const countResult = db.prepare(`
    SELECT COUNT(DISTINCT r.id) as total
    FROM retractions r
    JOIN retraction_institutions ri ON ri.retraction_id = r.id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE ${where}
  `).get(...queryParams) as { total: number };

  // Get reasons and departments for each retraction
  const retractionsWithDetails = rows.map((r: any) => {
    const reasons = db.prepare(`
      SELECT rea.name, rea.category
      FROM retraction_reasons rr
      JOIN reasons rea ON rea.id = rr.reason_id
      WHERE rr.retraction_id = ?
    `).all(r.id);

    // Get the specific departments/sub-institutions of THIS university involved in this retraction
    const departments = db.prepare(`
      SELECT DISTINCT i.name FROM institutions i
      JOIN retraction_institutions ri ON ri.institution_id = i.id
      JOIN university_institutions ui ON ui.institution_id = i.id
      WHERE ri.retraction_id = ? AND ui.university_id = ?
    `).all(r.id, university_id) as { name: string }[];

    return { ...r, reasons, departments: departments.map(d => d.name) };
  });

  return { retractions: retractionsWithDetails, total: countResult.total, page, limit };
}
