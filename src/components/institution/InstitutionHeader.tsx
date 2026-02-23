import Link from 'next/link';

interface Institution {
  id: number;
  name: string;
  country: string;
  country_code: string;
  city: string;
  openalex_id: string;
  ror_id: string;
  retraction_count: number;
}

export default function InstitutionHeader({ institution }: { institution: Institution }) {
  return (
    <div className="mb-8">
      <div className="flex items-start gap-2 mb-1">
        <Link href="/search" className="text-sm text-blue-600 hover:underline">
          &larr; Back to Search
        </Link>
      </div>
      <h1 className="text-3xl font-bold text-slate-900 mb-2">{institution.name}</h1>
      <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
        {institution.city && <span>{institution.city}</span>}
        {institution.country && (
          <span className="flex items-center gap-1">
            {institution.country_code && (
              <img
                src={`https://flagcdn.com/16x12/${institution.country_code.toLowerCase()}.png`}
                alt={institution.country_code}
                className="inline"
                width={16}
                height={12}
              />
            )}
            {institution.country}
          </span>
        )}
        <span className="font-semibold text-red-600">
          {institution.retraction_count.toLocaleString()} retractions
        </span>
      </div>

      {/* External links */}
      <div className="flex gap-3 mt-3">
        {institution.ror_id && (
          <a
            href={institution.ror_id}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
          >
            ROR
          </a>
        )}
        {institution.openalex_id && (
          <a
            href={institution.openalex_id.replace('https://openalex.org/', 'https://openalex.org/institutions/')}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
          >
            OpenAlex
          </a>
        )}
      </div>
    </div>
  );
}
