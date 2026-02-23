/**
 * Check funding/grant information for University of Tabuk retracted papers
 * Uses Crossref API (free, no auth needed) and OpenAlex API
 *
 * Run: node scripts/check-tabuk-grants.js
 */

const https = require('https');

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'RetractionsExplorer/1.0 (research project)' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error(`JSON parse error for ${url}: ${e.message}`)); }
      });
    }).on('error', reject);
  });
}

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// All 8 FCIT retracted papers + 4 non-CS Tabuk papers
const papers = [
  { doi: '10.1155/2022/7940895', dept: 'CS, University College Duba', authors: 'Feras A-Matarneh, Bassam Alqaralleh, Fahad Aldhaban' },
  { doi: '10.1007/s00500-022-06989-x', dept: 'FCIT Robotics Center', authors: 'S Manimurugan' },
  { doi: '10.1007/s12652-020-01790-w', dept: 'CS, University of Tabuk', authors: 'Mohammed Mustafa' },
  { doi: '10.1155/2023/8048311', dept: 'IT, FCIT', authors: 'Mohammed Naif Alatawi, Hathal Alwageed' },
  { doi: '10.1007/s10664-017-9519-z', dept: 'CS, University of Tabuk', authors: 'Ali Alakeel' },
  { doi: '10.1002/dac.4667', dept: 'FCIT', authors: 'S Manimurugan' },
  { doi: '10.1002/dac.4707', dept: 'CS, University of Tabuk', authors: 'Mohammed Mustafa' },
  { doi: '10.1007/s12652-021-02990-8', dept: 'IT, FCIT', authors: 'Zaid Bassfar' },
  // Non-CS Tabuk papers
  { doi: '10.1007/s00210-020-01948-5', dept: 'Pharmacy/Medicine', authors: 'Non-CS' },
  { doi: '10.7759/cureus.18193', dept: 'Medicine', authors: 'Non-CS' },
  { doi: '10.1016/j.ejmech.2018.11.050', dept: 'Chemistry', authors: 'Non-CS' },
  { doi: '10.1186/s12864-021-07624-3', dept: 'Biology/Genomics', authors: 'Non-CS' },
];

async function checkCrossref(doi) {
  try {
    const data = await fetchJSON(`https://api.crossref.org/works/${doi}`);
    const msg = data.message;
    return {
      title: (msg.title || [''])[0].substring(0, 120),
      funder: msg.funder || [],
      publisher: msg.publisher,
      type: msg.type,
    };
  } catch (e) {
    return { title: 'ERROR', funder: [], error: e.message };
  }
}

async function checkOpenAlex(doi) {
  try {
    const data = await fetchJSON(`https://api.openalex.org/works/doi:${doi}?mailto=research@example.com`);
    return {
      grants: data.grants || [],
      authorships: (data.authorships || []).map(a => ({
        name: a.author?.display_name,
        institutions: (a.institutions || []).map(i => i.display_name),
      })),
    };
  } catch (e) {
    return { grants: [], authorships: [], error: e.message };
  }
}

async function main() {
  console.log('=================================================================');
  console.log('  University of Tabuk - Retracted Papers Grant/Funding Check');
  console.log('=================================================================\n');

  const results = [];

  for (let i = 0; i < papers.length; i++) {
    const p = papers[i];
    console.log(`[${i + 1}/${papers.length}] Checking ${p.doi}...`);

    const [crossref, openalex] = await Promise.all([
      checkCrossref(p.doi),
      checkOpenAlex(p.doi),
    ]);

    const result = {
      doi: p.doi,
      dept: p.dept,
      authors: p.authors,
      title: crossref.title,
      crossref_funders: crossref.funder,
      openalex_grants: openalex.grants,
      openalex_authors: openalex.authorships,
    };
    results.push(result);

    // Check if University of Tabuk is a funder
    const allFunderNames = [
      ...crossref.funder.map(f => f.name || ''),
      ...openalex.grants.map(g => g.funder_display_name || ''),
    ];
    const isTabukFunded = allFunderNames.some(n =>
      n.toLowerCase().includes('tabuk') || n.toLowerCase().includes('university of tabuk')
    );

    console.log(`   Title: ${crossref.title}`);
    console.log(`   Authors (DB): ${p.authors}`);
    console.log(`   Dept: ${p.dept}`);

    if (crossref.funder.length > 0) {
      console.log(`   Crossref Funders:`);
      crossref.funder.forEach(f => {
        const awards = f.award ? f.award.join(', ') : 'N/A';
        console.log(`     - ${f.name} (Awards: ${awards})`);
      });
    } else {
      console.log(`   Crossref Funders: NONE listed`);
    }

    if (openalex.grants.length > 0) {
      console.log(`   OpenAlex Grants:`);
      openalex.grants.forEach(g => {
        console.log(`     - ${g.funder_display_name} (Award: ${g.award_id || 'N/A'})`);
      });
    } else {
      console.log(`   OpenAlex Grants: NONE listed`);
    }

    console.log(`   >>> UNIVERSITY OF TABUK FUNDED: ${isTabukFunded ? 'YES' : 'NO / NOT LISTED'}`);
    console.log('');

    await sleep(200); // Be polite to APIs
  }

  // Summary table
  console.log('\n=================================================================');
  console.log('  SUMMARY TABLE');
  console.log('=================================================================\n');
  console.log('DOI | Dept | UT Funded? | Funder Names | Grant #');
  console.log('--- | ---- | ---------- | ------------ | -------');

  for (const r of results) {
    const allFunders = [
      ...r.crossref_funders.map(f => f.name),
      ...r.openalex_grants.map(g => g.funder_display_name),
    ];
    const allAwards = [
      ...r.crossref_funders.flatMap(f => f.award || []),
      ...r.openalex_grants.map(g => g.award_id).filter(Boolean),
    ];
    const isUT = allFunders.some(n => (n || '').toLowerCase().includes('tabuk'));
    const uniqueFunders = [...new Set(allFunders.filter(Boolean))];
    const uniqueAwards = [...new Set(allAwards.filter(Boolean))];

    console.log(`${r.doi} | ${r.dept} | ${isUT ? 'YES' : 'NO'} | ${uniqueFunders.join('; ') || 'None'} | ${uniqueAwards.join('; ') || 'N/A'}`);
  }

  // Author affiliations from OpenAlex
  console.log('\n\n=================================================================');
  console.log('  AUTHOR AFFILIATIONS (from OpenAlex)');
  console.log('=================================================================\n');

  const authorMap = new Map();
  for (const r of results) {
    for (const a of r.openalex_authors) {
      if (!a.name) continue;
      const key = a.name.toLowerCase();
      if (!authorMap.has(key)) {
        authorMap.set(key, { name: a.name, institutions: new Set(), dois: [] });
      }
      const entry = authorMap.get(key);
      a.institutions.forEach(i => entry.institutions.add(i));
      entry.dois.push(r.doi);
    }
  }

  // Filter to Tabuk-affiliated authors
  for (const [, v] of authorMap) {
    const insts = [...v.institutions];
    const isTabuk = insts.some(i => i.toLowerCase().includes('tabuk'));
    if (isTabuk) {
      console.log(`${v.name}`);
      console.log(`  Institutions: ${insts.join('; ')}`);
      console.log(`  Papers: ${v.dois.join(', ')}`);
      console.log('');
    }
  }
}

main().catch(console.error);
