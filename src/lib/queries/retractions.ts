import { getDb } from '../db';

export interface Retraction {
  id: number;
  record_id: string;
  title: string;
  subject: string;
  journal: string;
  retraction_date: string;
  original_paper_date: string;
  doi: string;
  retraction_doi: string;
  retraction_nature: string;
  author: string;
  country: string;
  article_type: string;
  publisher: string;
  reasons: string[];
}

export function listRetractions(params: {
  institution_id?: number;
  reason?: string;
  from?: string;
  to?: string;
  subject?: string;
  page?: number;
  limit?: number;
  sort?: string;
}) {
  const db = getDb();
  const { institution_id, reason, from, to, subject, page = 1, limit = 25, sort = 'retraction_date' } = params;
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const queryParams: any[] = [];

  let joins = '';

  if (institution_id) {
    joins += ' JOIN retraction_institutions ri ON ri.retraction_id = r.id';
    conditions.push('ri.institution_id = ?');
    queryParams.push(institution_id);
  }

  if (reason) {
    joins += ' JOIN retraction_reasons rr ON rr.retraction_id = r.id JOIN reasons rea ON rea.id = rr.reason_id';
    conditions.push('(rea.name = ? OR rea.category = ?)');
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

  if (subject) {
    conditions.push('r.subject LIKE ?');
    queryParams.push(`%${subject}%`);
  }

  const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
  const sortCol = sort === 'title' ? 'r.title ASC' : 'r.retraction_date DESC';

  const rows = db.prepare(`
    SELECT DISTINCT r.* FROM retractions r ${joins} ${where}
    ORDER BY ${sortCol}
    LIMIT ? OFFSET ?
  `).all(...queryParams, limit, offset) as any[];

  const countResult = db.prepare(
    `SELECT COUNT(DISTINCT r.id) as total FROM retractions r ${joins} ${where}`
  ).get(...queryParams) as { total: number };

  // Get reasons for each retraction
  const getReasons = db.prepare(`
    SELECT rea.name FROM retraction_reasons rr
    JOIN reasons rea ON rea.id = rr.reason_id
    WHERE rr.retraction_id = ?
  `);

  const retractions: Retraction[] = rows.map(row => ({
    ...row,
    reasons: (getReasons.all(row.id) as { name: string }[]).map(r => r.name),
  }));

  return { retractions, total: countResult.total, page, limit };
}
