import React, { useState, useEffect, useMemo } from 'react';
import { ProductCard } from '../components/ProductCard';
import { Skeleton } from '../components/Skeleton';
import { Search, SlidersHorizontal, Sparkle, X, ExternalLink, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion'; 
import { useSearchParams, useOutletContext } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const PRODUCTS_PER_PAGE = 30;

// High-performance cryptographic array shuffler
const shuffleArray = (array: any[]) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const InGridAdCard = ({ ad }: { ad: any }) => {
  if (!ad) return null;
  return (
    <motion.a
      href={ad.ad_link}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="col-span-1 h-full flex flex-col bg-primary/5 border border-primary/20 rounded-[32px] overflow-hidden group relative min-h-[380px]"
    >
      <div className="aspect-square relative overflow-hidden shrink-0">
        <img src={ad.ad_image} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
        <div className="absolute top-4 left-4">
          <span className="bg-primary text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg">
            {ad.ad_tag || 'SPONSORED'}
          </span>
        </div>
      </div>
      <div className="p-5 flex-grow flex flex-col justify-between bg-white/50 backdrop-blur-sm">
        <div>
          <h3 className="font-display font-bold text-lg leading-tight mb-2 text-slate-900">{ad.ad_title}</h3>
          <p className="text-xs text-slate-500 line-clamp-2 mb-4">{ad.ad_description}</p>
        </div>
        <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider mt-auto">
          Explore Now <ExternalLink size={14} />
        </div>
      </div>
    </motion.a>
  );
};

export const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryFromUrl = searchParams.get('category');
  const { flashSale } = useOutletContext<{ flashSale: any }>();

  const [rawProducts, setRawProducts] = useState<any[]>(() => {
    try {
      const cached = sessionStorage.getItem('shop_products_cache');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [gridAds, setGridAds] = useState<any[]>(() => {
    try {
      const cached = sessionStorage.getItem('shop_ads_cache');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  }); 
  const [isLoading, setIsLoading] = useState(() => {
    try {
      return !sessionStorage.getItem('shop_products_cache');
    } catch {
      return true;
    }
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState<number>(() => {
    try {
      const saved = sessionStorage.getItem('shop_visible_count');
      return saved ? Math.max(PRODUCTS_PER_PAGE, parseInt(saved, 10)) : PRODUCTS_PER_PAGE;
    } catch {
      return PRODUCTS_PER_PAGE;
    }
  });

  const categories = [
    'All', 'Plushies', 'Cups & Bottles', 'Accessories', 'Cookies', 
    'Bags & Holders', 'Merch Gift & Boxes', 'Chopsticks', 'K-Drinks', 'Clothing', 'K-Snacks', 
    'Stationery & Decor', 'K-Foods', 'Collectibles'
  ];

  // --- 1. Data Fetch Engine ---
  useEffect(() => {
    if (rawProducts.length > 0) {
      setIsLoading(false);
      return;
    }
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const { data: pData } = await supabase
          .from('products')
          .select('*')
          .gt('stock', 0);
        
        const { data: aData } = await supabase
          .from('site_settings')
          .select('*')
          .eq('ad_active', true)
          .eq('placement', 'mid-grid');

        if (pData) {
          const mappedProducts = pData.map(p => ({
            ...p,
            originalPrice: p.original_price, 
            variants: Array.isArray(p.variants) ? p.variants : [], 
            image: p.images?.[0] || 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?q=80&w=600&auto=format&fit=crop'
          }));

          const topCategories = ['plushies', 'accessories', 'stationery', 'bags & holders', 'clothing', 'cups & bottles'];
          const premiumPool = mappedProducts.filter(p => topCategories.includes(p.category?.toLowerCase()));
          const foodAndOthersPool = mappedProducts.filter(p => !topCategories.includes(p.category?.toLowerCase()));
          
          const ordered = [...shuffleArray(premiumPool), ...shuffleArray(foodAndOthersPool)];
          setRawProducts(ordered);
          try {
            sessionStorage.setItem('shop_products_cache', JSON.stringify(ordered));
          } catch {}
        }

        if (aData) {
          const shuffledAds = shuffleArray(aData);
          setGridAds(shuffledAds);
          try {
            sessionStorage.setItem('shop_ads_cache', JSON.stringify(shuffledAds));
          } catch {}
        }
      } catch (error) {
        console.error("Error running catalog fetch sync:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // --- 2. URL Sync Engine ---
  useEffect(() => {
    if (categoryFromUrl) {
      const matched = categories.find(c => c.toLowerCase() === categoryFromUrl.toLowerCase());
      if (matched) setActiveCategory(matched);
    }
  }, [categoryFromUrl]);

  // Persist visibleCount & scroll position across navigation
  useEffect(() => {
    try {
      sessionStorage.setItem('shop_visible_count', String(visibleCount));
    } catch {}
  }, [visibleCount]);

  useEffect(() => {
    const savedScroll = sessionStorage.getItem('shop_scroll_y');
    if (savedScroll && rawProducts.length > 0) {
      const y = parseInt(savedScroll, 10);
      if (!Number.isNaN(y)) {
        requestAnimationFrame(() => window.scrollTo(0, y));
      }
    }
    const handleScroll = () => {
      try {
        sessionStorage.setItem('shop_scroll_y', String(window.scrollY));
      } catch {}
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [rawProducts.length]);

  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    if (category === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', category.toLowerCase());
    }
    setSearchParams(searchParams);
  };

  // --- 3. Dynamic Search Filter Core ---
  const processedProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return rawProducts.filter(p => {
      if (query) {
        return p.name.toLowerCase().includes(query);
      }
      return activeCategory === 'All' || p.category?.toLowerCase() === activeCategory.toLowerCase();
    });
  }, [rawProducts, searchTerm, activeCategory]);

  return (
    <div className="pt-10 pb-20 bg-background/30 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Block */}
        <div className="text-center mb-12">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center gap-2 text-primary mb-4 font-bold text-sm tracking-widest uppercase">
            <Sparkle className="w-4 h-4" />
            <span>The Magic Catalog</span>
          </motion.div>
          <h1 className="text-4xl md:text-6xl font-display font-bold">Shop All Magic</h1>
        </div>

        {/* Sticky Search, Filters & Categories */}
        <div className={`sticky z-30 bg-background/95 backdrop-blur-md py-3 -mx-4 px-4 rounded-3xl mb-6 ${
          flashSale?.isActive ? 'top-[116px] md:top-[124px]' : 'top-[64px] md:top-20'
        }`}>
          <div className="flex flex-row gap-2 md:gap-4 mb-3 items-center">
            <div className="relative flex-grow min-w-0">
              <Search className="absolute left-4 md:left-6 top-1/2 -translate-y-1/2 text-text-muted w-4 h-4 md:w-5 md:h-5" />
              <input 
                type="text" 
                placeholder="Search for magic..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 md:pl-14 pr-4 md:pr-6 py-3 md:py-4 rounded-full bg-white border border-secondary/20 soft-shadow focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all text-sm font-medium"
              />
            </div>
            <button 
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1.5 md:gap-2 px-4 md:px-8 py-3 md:py-4 border rounded-full soft-shadow transition-all font-bold text-xs md:text-sm shrink-0 justify-center ${
                showFilters ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-secondary/20 text-slate-800 hover:bg-secondary/5'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>
          </div>

          {/* Category Horizontal Filter Pill Tray */}
          <div className="flex overflow-x-auto pb-1 no-scrollbar gap-2 md:gap-3 snap-x">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`px-5 md:px-8 py-2 md:py-2.5 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all snap-items-center ${
                  activeCategory.toLowerCase() === cat.toLowerCase()
                    ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                    : 'bg-white border border-secondary/20 text-text-muted hover:bg-secondary/5'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Expandable Advanced Filter Option Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden mb-8"
            >
              <div className="p-6 bg-white rounded-3xl border border-secondary/15 soft-shadow space-y-4">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">Active Adjustments</h4>
                <div className="flex items-center gap-4 text-xs font-medium text-text-muted">
                  <p>Found {processedProducts.length} unique items matching parameters.</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Products Adaptive Display Matrix Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8 items-stretch">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="space-y-4">
                <Skeleton className="aspect-square rounded-[32px] w-full" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))
          ) : (
            <AnimatePresence mode="popLayout">
              {processedProducts.slice(0, visibleCount).flatMap((product, index) => {
                const itemKey = `product-${product.id}`;
                const adKey = `ad-placement-${product.id}-${index}`;
                
                const showAdAfter = (index + 1) % 8 === 0 && gridAds.length > 0;
                const targetAdIndex = Math.floor((index / 8) % gridAds.length);
                const targetedAd = gridAds[targetAdIndex];

                const productElement = (
                  <motion.div 
                    key={itemKey} 
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3 }}
                    className="col-span-1"
                  >
                    <ProductCard product={product} flashSale={flashSale} />
                  </motion.div>
                );

                if (showAdAfter && targetedAd) {
                  const adElement = (
                    <motion.div
                      key={adKey} 
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="col-span-1"
                    >
                      <InGridAdCard ad={targetedAd} />
                    </motion.div>
                  );
                  
                  return [productElement, adElement];
                }

                return productElement;
              })}
            </AnimatePresence>
          )}
        </div>

        {/* Luxury Load More Pagination Panel */}
        {!isLoading && processedProducts.length > PRODUCTS_PER_PAGE && (
          <div className="mt-16 flex flex-col items-center justify-center max-w-xs mx-auto text-center space-y-5">
            <div className="w-full space-y-2">
              <p className="text-[10px] text-text-muted font-black uppercase tracking-[0.15em]">
                Showing {Math.min(visibleCount, processedProducts.length)} of {processedProducts.length} unique pieces
              </p>
              <div className="w-full bg-secondary/10 h-[3px] rounded-full overflow-hidden">
                <div 
                  className="bg-primary h-full transition-all duration-500 ease-out"
                  style={{ width: `${(Math.min(visibleCount, processedProducts.length) / processedProducts.length) * 100}%` }}
                />
              </div>
            </div>

            {visibleCount < processedProducts.length ? (
              <button
                type="button"
                onClick={() => setVisibleCount(prev => prev + PRODUCTS_PER_PAGE)}
                className="px-10 py-4 bg-white border border-secondary/20 hover:border-primary text-slate-900 rounded-full font-bold text-sm tracking-wide shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-95 transition-all duration-300 flex items-center gap-2 group"
              >
                Discover More
                <Plus className="w-4 h-4 text-text-muted group-hover:text-primary transition-colors" />
              </button>
            ) : (
              <p className="text-xs text-text-muted/60 font-semibold italic pt-2 tracking-wide">
                You've viewed our entire collection ✨
              </p>
            )}
          </div>
        )}

        {/* Dynamic Fallback Empty Feedback Desk */}
        {processedProducts.length === 0 && !isLoading && (
          <div className="text-center py-20">
            <div className="w-20 h-20 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <X className="w-10 h-10 text-primary" />
            </div>
            <h3 className="text-2xl font-display font-bold mb-2">No Magic Found</h3>
            <p className="text-text-muted">Try searching for something else or browse another category.</p>
            <button 
              type="button"
              onClick={() => { setSearchTerm(''); handleCategoryChange('All'); }}
              className="mt-8 bg-secondary/10 px-6 py-2.5 rounded-full text-primary font-bold hover:bg-secondary/20 transition-all text-sm"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};