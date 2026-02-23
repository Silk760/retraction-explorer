import SearchBar from '@/components/ui/SearchBar';

export const metadata = {
  title: 'Search Saudi Universities - Saudi Retraction Explorer',
};

export default function SearchPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Search Saudi Universities</h1>
        <p className="text-slate-500">Find Saudi universities to explore their retraction records</p>
      </div>
      <SearchBar autoFocus />

      <div className="mt-12 text-center text-sm text-slate-400">
        <p>Type at least 2 characters to search. Try &ldquo;King&rdquo;, &ldquo;Taif&rdquo;, or &ldquo;Princess Nourah&rdquo;</p>
      </div>
    </div>
  );
}
