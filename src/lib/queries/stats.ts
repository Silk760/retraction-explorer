import { getDb } from '../db';

export function getGlobalStats() {
  const db = getDb();

  const totalRetractions = (db.prepare('SELECT COUNT(*) as c FROM retractions').get() as any).c;
  const totalInstitutions = (db.prepare('SELECT COUNT(*) as c FROM institutions WHERE retraction_count > 0').get() as any).c;

  const totalCountries = (db.prepare(
    'SELECT COUNT(DISTINCT country_code) as c FROM institutions WHERE country_code IS NOT NULL AND retraction_count > 0'
  ).get() as any).c;

  const totalJournals = (db.prepare(
    'SELECT COUNT(DISTINCT journal) as c FROM retractions WHERE journal IS NOT NULL AND journal != \'\''
  ).get() as any).c;

  const currentYear = new Date().getFullYear().toString();
  const thisYear = (db.prepare(
    'SELECT COUNT(*) as c FROM retractions WHERE retraction_date LIKE ?'
  ).get(`${currentYear}%`) as any).c;

  const topReason = db.prepare(`
    SELECT r.name, r.category, COUNT(*) as count
    FROM retraction_reasons rr
    JOIN reasons r ON r.id = rr.reason_id
    GROUP BY r.id
    ORDER BY count DESC
    LIMIT 1
  `).get() as { name: string; category: string; count: number } | undefined;

  return {
    totalRetractions,
    totalInstitutions,
    totalCountries,
    totalJournals,
    thisYear,
    topReason: topReason || null,
  };
}

export function getReasonStats(params: { group_by?: string; institution_id?: number }) {
  const db = getDb();
  const { group_by = 'reason', institution_id } = params;

  let joins = '';
  let conditions = '';
  const queryParams: any[] = [];

  if (institution_id) {
    joins = ' JOIN retraction_institutions ri ON ri.retraction_id = rr.retraction_id';
    conditions = ' AND ri.institution_id = ?';
    queryParams.push(institution_id);
  }

  if (group_by === 'category') {
    return db.prepare(`
      SELECT r.category as name, COUNT(*) as count
      FROM retraction_reasons rr
      JOIN reasons r ON r.id = rr.reason_id
      ${joins}
      WHERE 1=1 ${conditions}
      GROUP BY r.category
      ORDER BY count DESC
    `).all(...queryParams);
  }

  return db.prepare(`
    SELECT r.name, r.category, COUNT(*) as count
    FROM retraction_reasons rr
    JOIN reasons r ON r.id = rr.reason_id
    ${joins}
    WHERE 1=1 ${conditions}
    GROUP BY r.id
    ORDER BY count DESC
    LIMIT 30
  `).all(...queryParams);
}

export function getTimeline(params: { granularity?: string; institution_id?: number }) {
  const db = getDb();
  const { granularity = 'year', institution_id } = params;

  let joins = '';
  let conditions = '';
  const queryParams: any[] = [];

  if (institution_id) {
    joins = ' JOIN retraction_institutions ri ON ri.retraction_id = r.id';
    conditions = ' AND ri.institution_id = ?';
    queryParams.push(institution_id);
  }

  const dateExpr = granularity === 'month'
    ? 'substr(r.retraction_date, 1, 7)'
    : 'substr(r.retraction_date, 1, 4)';

  return db.prepare(`
    SELECT ${dateExpr} as period, COUNT(DISTINCT r.id) as count
    FROM retractions r
    ${joins}
    WHERE r.retraction_date IS NOT NULL ${conditions}
    GROUP BY period
    ORDER BY period
  `).all(...queryParams);
}

export function getCountryStats(limit = 20) {
  const db = getDb();

  return db.prepare(`
    SELECT i.country_code as code, i.country as name,
           SUM(i.retraction_count) as count,
           COUNT(*) as institution_count
    FROM institutions i
    WHERE i.country_code IS NOT NULL AND i.retraction_count > 0
    GROUP BY i.country_code
    ORDER BY count DESC
    LIMIT ?
  `).all(limit);
}

export function getMapData(params: { reason?: string; country?: string; min_count?: number }) {
  const db = getDb();
  const { reason, country, min_count = 1 } = params;

  const conditions = ['i.lat IS NOT NULL', 'i.lng IS NOT NULL', 'i.retraction_count >= ?'];
  const queryParams: any[] = [min_count];

  if (country) {
    conditions.push('i.country_code = ?');
    queryParams.push(country);
  }

  // If filtering by reason, need to count only matching retractions
  if (reason) {
    const rows = db.prepare(`
      SELECT i.id, i.name, i.lat, i.lng, i.country, i.country_code,
             COUNT(DISTINCT ri.retraction_id) as retraction_count
      FROM institutions i
      JOIN retraction_institutions ri ON ri.institution_id = i.id
      JOIN retraction_reasons rr ON rr.retraction_id = ri.retraction_id
      JOIN reasons r ON r.id = rr.reason_id
      WHERE ${conditions.join(' AND ')} AND (r.name = ? OR r.category = ?)
      GROUP BY i.id
      ORDER BY retraction_count DESC
    `).all(...queryParams, reason, reason);

    return rows;
  }

  const rows = db.prepare(`
    SELECT i.id, i.name, i.lat, i.lng, i.country, i.country_code, i.retraction_count
    FROM institutions i
    WHERE ${conditions.join(' AND ')}
    ORDER BY i.retraction_count DESC
  `).all(...queryParams);

  return rows;
}

export function getTopInstitutions(limit = 10) {
  const db = getDb();
  return db.prepare(`
    SELECT id, name, country, country_code, retraction_count
    FROM institutions
    WHERE retraction_count > 0
    ORDER BY retraction_count DESC
    LIMIT ?
  `).all(limit);
}

export function getRecentRetractions(limit = 10) {
  const db = getDb();
  const rows = db.prepare(`
    SELECT id, title, journal, retraction_date, doi, retraction_nature
    FROM retractions
    WHERE retraction_date IS NOT NULL
    ORDER BY retraction_date DESC
    LIMIT ?
  `).all(limit);

  return rows;
}
