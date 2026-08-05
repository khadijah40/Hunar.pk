import { useState, useEffect, useCallback } from 'react';
import { Search, SlidersHorizontal, X, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { getProductsApi } from '../../api/productApi';
import { getCategoriesApi } from '../../api/categoryApi';
import ProductCard from '../../components/product/ProductCard';
import Reveal from '../../components/common/Reveal';
import { ProductCardSkeleton } from '../../components/common/Skeleton';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'name', label: 'Name: A-Z' },
];

const PRICE_RANGES = [
  { label: 'Under Rs. 500', min: 0, max: 500 },
  { label: 'Rs. 500 - Rs. 1,000', min: 500, max: 1000 },
  { label: 'Rs. 1,000 - Rs. 2,500', min: 1000, max: 2500 },
  { label: 'Rs. 2,500 - Rs. 5,000', min: 2500, max: 5000 },
  { label: 'Rs. 5,000+', min: 5000, max: undefined },
];

const ProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 });

  // Filters
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedPrice, setSelectedPrice] = useState(null);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  // Mobile filter panel
  const [showFilters, setShowFilters] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 12, sort };
      if (search) params.search = search;
      if (selectedCategory) params.category = selectedCategory;
      if (selectedPrice) {
        if (selectedPrice.min) params.minPrice = selectedPrice.min;
        if (selectedPrice.max) params.maxPrice = selectedPrice.max;
      }

      const data = await getProductsApi(params);
      setProducts(data.products || []);
      if (data.pagination) setPagination(data.pagination);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [page, sort, search, selectedCategory, selectedPrice]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Fetch categories for filter
  useEffect(() => {
    getCategoriesApi({})
      .then((data) => setCategories(data.categories || data || []))
      .catch(() => {});
  }, []);

  // ── Handlers ────────────────────────────────────────────────────
  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleCategoryChange = (slug) => {
    setSelectedCategory(slug === selectedCategory ? '' : slug);
    setPage(1);
  };

  const handlePriceChange = (range) => {
    setSelectedPrice(
      selectedPrice?.min === range.min && selectedPrice?.max === range.max
        ? null
        : range
    );
    setPage(1);
  };

  const handleSortChange = (e) => {
    setSort(e.target.value);
    setPage(1);
  };

  const clearAllFilters = () => {
    setSearch('');
    setSearchInput('');
    setSelectedCategory('');
    setSelectedPrice(null);
    setPage(1);
  };

  const hasActiveFilters = search || selectedCategory || selectedPrice;

  const activeCount = [search, selectedCategory, selectedPrice].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gray-50/60">
      {/* ─── Header ──────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">
            All Products
          </h1>
          <p className="mt-1.5 text-gray-500 text-sm sm:text-base">
            Discover homemade goods from local vendors near you
          </p>
        </div>
      </div>

      {/* ─── Search & Sort Bar ───────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-3">
            {/* Search */}
            <form onSubmit={handleSearch} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search products..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 bg-gray-50 hover:bg-white focus:bg-white transition-colors"
                />
              </div>
              <button type="submit" className="btn-primary">
                Search
              </button>
            </form>

            {/* Sort */}
            <div className="hidden sm:flex items-center gap-2">
              <label className="text-sm text-gray-500">Sort:</label>
              <select
                value={sort}
                onChange={handleSortChange}
                className="border border-gray-200 rounded-lg text-sm py-2 pl-3 pr-8 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 bg-white appearance-none cursor-pointer"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                  backgroundPosition: 'right 0.5rem center',
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: '1.25rem',
                }}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Mobile filter toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="sm:hidden relative p-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <SlidersHorizontal size={18} className="text-gray-600" />
              {activeCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {activeCount}
                </span>
              )}
            </button>
          </div>

          {/* Active filters bar */}
          {hasActiveFilters && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="text-xs text-gray-400">Active filters:</span>

              {search && (
                <button
                  onClick={() => { setSearch(''); setSearchInput(''); setPage(1); }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary-700 text-xs font-medium rounded-full border border-primary-200 hover:bg-primary-100 transition-colors"
                >
                  "{search}" <X size={12} />
                </button>
              )}

              {selectedCategory && (
                <button
                  onClick={() => { setSelectedCategory(''); setPage(1); }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary-700 text-xs font-medium rounded-full border border-primary-200 hover:bg-primary-100 transition-colors"
                >
                  {categories.find((c) => c.slug === selectedCategory)?.name || selectedCategory} <X size={12} />
                </button>
              )}

              {selectedPrice && (
                <button
                  onClick={() => { setSelectedPrice(null); setPage(1); }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary-700 text-xs font-medium rounded-full border border-primary-200 hover:bg-primary-100 transition-colors"
                >
                  {selectedPrice.label} <X size={12} />
                </button>
              )}

              <button
                onClick={clearAllFilters}
                className="text-xs text-gray-500 hover:text-gray-700 underline ml-1"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-8">
          {/* ─── Sidebar Filters (desktop) ──────────────────────────── */}
          <aside className="hidden sm:block w-60 shrink-0">
            <div className="sticky top-28 space-y-6">
              {/* Categories */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-3">
                  Categories
                </h3>
                <div className="space-y-1">
                  {categories.map((cat) => (
                    <button
                      key={cat._id}
                      onClick={() => handleCategoryChange(cat.slug)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                        selectedCategory === cat.slug
                          ? 'bg-primary-50 text-primary-700 font-medium border border-primary-200'
                          : 'text-gray-600 hover:bg-gray-100 border border-transparent'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-3">
                  Price Range
                </h3>
                <div className="space-y-1">
                  {PRICE_RANGES.map((range) => (
                    <button
                      key={range.label}
                      onClick={() => handlePriceChange(range)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                        selectedPrice?.min === range.min && selectedPrice?.max === range.max
                          ? 'bg-primary-50 text-primary-700 font-medium border border-primary-200'
                          : 'text-gray-600 hover:bg-gray-100 border border-transparent'
                      }`}
                    >
                      {range.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* ─── Mobile Filter Sidebar ─────────────────────────────── */}
          {showFilters && (
            <>
              <div
                className="fixed inset-0 bg-black/40 z-40 sm:hidden"
                onClick={() => setShowFilters(false)}
              />
              <div className="fixed right-0 top-0 bottom-0 w-72 bg-white z-50 shadow-2xl sm:hidden overflow-y-auto">
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                  <h2 className="font-semibold text-gray-900">Filters</h2>
                  <button
                    onClick={() => setShowFilters(false)}
                    className="p-1 hover:bg-gray-100 rounded-lg"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="p-4 space-y-6">
                  {/* Sort (mobile) */}
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Sort By</h3>
                    <select
                      value={sort}
                      onChange={handleSortChange}
                      className="w-full border border-gray-200 rounded-lg text-sm py-2.5 px-3"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Categories</h3>
                    <div className="space-y-1">
                      {categories.map((cat) => (
                        <button
                          key={cat._id}
                          onClick={() => handleCategoryChange(cat.slug)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                            selectedCategory === cat.slug
                              ? 'bg-primary-50 text-primary-700 font-medium'
                              : 'text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Price Range</h3>
                    <div className="space-y-1">
                      {PRICE_RANGES.map((range) => (
                        <button
                          key={range.label}
                          onClick={() => handlePriceChange(range)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                            selectedPrice?.min === range.min && selectedPrice?.max === range.max
                              ? 'bg-primary-50 text-primary-700 font-medium'
                              : 'text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          {range.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={clearAllFilters}
                    className="w-full py-2.5 text-sm font-medium text-primary-600 border border-primary-200 rounded-lg hover:bg-primary-50 transition-colors"
                  >
                    Clear All Filters
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ─── Product Grid ───────────────────────────────────────── */}
          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : products.length > 0 ? (
              <>
                <Reveal className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                  {products.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </Reveal>

                {/* Pagination */}
                {pagination.pages > 1 && (
                  <div className="flex items-center justify-between mt-10 pt-6 border-t border-gray-100">
                    <p className="text-sm text-gray-500">
                      Page {pagination.page} of {pagination.pages}
                      {' '}({pagination.total} products)
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={pagination.page <= 1}
                        className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronLeft size={18} className="text-gray-600" />
                      </button>

                      {Array.from({ length: pagination.pages }, (_, i) => i + 1)
                        .filter((p) => {
                          const curr = pagination.page;
                          return p === 1 || p === pagination.pages || Math.abs(p - curr) <= 1;
                        })
                        .map((p, idx, arr) => (
                          <span key={p} className="flex items-center">
                            {idx > 0 && arr[idx - 1] !== p - 1 && (
                              <span className="px-1 text-gray-400">...</span>
                            )}
                            <button
                              onClick={() => setPage(p)}
                              className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                                pagination.page === p
                                  ? 'bg-primary-500 text-white'
                                  : 'text-gray-600 hover:bg-gray-100 border border-gray-200'
                              }`}
                            >
                              {p}
                            </button>
                          </span>
                        ))}

                      <button
                        onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                        disabled={pagination.page >= pagination.pages}
                        className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronRight size={18} className="text-gray-600" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* Empty state */
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <Search size={32} className="text-gray-400" />
                </div>
                <h3 className="font-heading text-xl font-bold text-gray-900 mb-2">
                  {hasActiveFilters ? 'No Products Found' : 'Products Coming Soon'}
                </h3>
                <p className="text-gray-500 text-sm max-w-md text-center mb-6">
                  {hasActiveFilters
                    ? 'Try adjusting your filters or search term to find what you\'re looking for.'
                    : 'Our vendors are adding their products. Check back soon!'}
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="px-5 py-2.5 bg-primary-500 text-white text-sm font-medium rounded-full hover:bg-primary-600 transition-colors shadow-sm"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
