/**
 * Lightweight pulse placeholder. Use in place of spinners for content grids
 * so the layout stays stable while data loads.
 *
 *   <Skeleton className="h-8 w-40" />            — a single block
 *   <ProductCardSkeleton />                       — matches ProductCard's shape
 */
const Skeleton = ({ className = '', shimmer = false, ...rest }) => (
  <div
    className={`animate-pulse bg-gray-200/70 rounded-xl ${
      shimmer ? 'skeleton-shimmer' : ''
    } ${className}`}
    {...rest}
  />
);

/** Placeholder that mirrors ProductCard's proportions for grid loading. */
export const ProductCardSkeleton = () => (
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
    <Skeleton className="aspect-[4/3] rounded-none" />
    <div className="p-4 flex flex-col gap-2.5 flex-1">
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-3 w-1/2" />
      <div className="flex-1" />
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-9 w-full" />
    </div>
  </div>
);

/** Placeholder that mirrors a bold category card's proportions for grid loading. */
export const CategoryCardSkeleton = () => (
  <div className="aspect-[3/2] w-full">
    <Skeleton className="aspect-[3/2] w-full rounded-2xl" />
  </div>
);

export default Skeleton;
