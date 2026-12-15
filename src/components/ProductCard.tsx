import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { formatPrice } from '../lib/utils';
import { useCartStore } from '../lib/cartStore';
import { useWishlistStore } from '../lib/wishlistStore';

interface Product {
  id: string;
  name: string;
  price: number | null; // Adjusted to match DB structure
  originalPrice?: number; 
  image: string;
  category: string;
  badge?: string;
  stock: number;
  is_flash_drop?: boolean;
  flash_max_stock?: number;
  flash_items_sold?: number;
  is_available?: boolean;
  is_negotiable?: boolean; 
  variants?: any[]; 
}

interface ProductCardProps {
  product: Product;
  flashSale?: any; 
}

export const ProductCard = ({ product, flashSale }: ProductCardProps) => {
  const navigate = useNavigate();
  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const isFavorited = useWishlistStore((state) => state.isInWishlist(product.id));

  // --- REAL-TIME ENGINE EVALUATION LOGIC ---
  const isGlobalEventActive = flashSale?.ad_active === true;
  const globalDiscountPercent = isGlobalEventActive ? parseInt(flashSale.ad_tag || '0') : 0;
  const isSoldOut = product.is_available === false;
  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;

  // --- 🌟 FIXED NEGOTIABLE / BESPOKE CHECK 🌟 ---
  // Truly bespoke ONLY if explicitly set, OR if price is empty/zero AND there are no variants
  const isNegotiable = product.is_negotiable === true || 
    ((!product.price || Number(product.price) === 0) && !hasVariants);

  // --- DYNAMIC VARIANT MINIMUM PRICE RESOLVER ---
  const getCalculatedBasePrice = () => {
    if (isNegotiable) return 0;
    
    if (product.price && Number(product.price) > 0) {
      return Number(product.price);
    }
    
    if (hasVariants) {
      const variantPrices = product.variants!
        .map((v: any) => Number(v.price || 0))
        .filter((priceNum: number) => priceNum > 0);
      if (variantPrices.length > 0) {
        return Math.min(...variantPrices);
      }
    }
    return 0;
  };

  // Flag true if there is no base price but variants exist
  const hasSubVariants = hasVariants && (!product.price || Number(product.price) === 0);
  const calculatedBasePrice = getCalculatedBasePrice();

  // Determine pricing values based on whether the flash loop is active
  const originalDisplayPrice = calculatedBasePrice;
  const currentDisplayPrice = isGlobalEventActive 
    ? originalDisplayPrice * (1 - globalDiscountPercent / 100)
    : originalDisplayPrice;

  // Flag true if either a manual product markdown is set OR the global flash sale is live
  const hasDiscount = !isNegotiable && ((product.originalPrice && product.originalPrice > calculatedBasePrice) || isGlobalEventActive);
  
  const discountPercent = isGlobalEventActive 
    ? globalDiscountPercent 
    : (product.originalPrice ? Math.round(((product.originalPrice - calculatedBasePrice) / product.originalPrice) * 100) : 0);

  // Safely calculate remaining stock percentages to prevent dividing by zero errors
  const remainingStock = product.stock ?? 0; 
  const maxStockBaseline = 10; 
  const stockPercentage = Math.min(100, (remainingStock / maxStockBaseline) * 100);

  // Render the stock meter if the individual product flag is true OR if the global event is active
  const showStockMeter = !isSoldOut && !isNegotiable && (product.is_flash_drop || isGlobalEventActive);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isSoldOut) return;

    // Route to details configuration layout safely for customizable or variable paths
    if (isNegotiable || hasSubVariants) {
      navigate(`/product/${product.id}`);
      return;
    }

    addItem({
      id: product.id,
      name: product.name,
      price: currentDisplayPrice,
      image: product.image,
    });
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault(); 
    toggleWishlist({
      id: product.id,
      name: product.name,
      price: isNegotiable ? 0 : currentDisplayPrice,
      image: product.image,
      category: product.category,
      is_available: product.is_available
    });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={!isSoldOut && window.innerWidth >= 768 ? { y: -8 } : {}}
      className={`group relative bg-white rounded-2xl md:rounded-3xl overflow-hidden soft-shadow border border-secondary/10 transition-all duration-300 flex flex-col justify-between h-full ${isSoldOut ? 'opacity-90' : ''}`}
    >
      {/* Product Image Section */}
      <Link to={`/product/${product.id}`} className="block relative aspect-[4/5] overflow-hidden shrink-0">
        
        {/* Sold Out Overlay */}
        {isSoldOut && (
          <div className="absolute inset-0 z-20 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
            <span className="bg-rose-600 text-white font-black px-6 py-2 rotate-[-10deg] shadow-xl uppercase tracking-widest text-sm">
              Sold Out
            </span>
          </div>
        )}

        {/* Dynamic Responsive Badge */}
        {!isSoldOut && (
          isNegotiable ? (
            <span className="absolute top-2.5 left-2.5 md:top-4 md:left-4 z-10 bg-amber-500 text-white text-[9px] md:text-[10px] font-black px-2 md:px-3 py-1 rounded-full uppercase tracking-widest shadow-md">
              Negotiable
            </span>
          ) : hasDiscount ? (
            <span className="absolute top-2.5 left-2.5 md:top-4 md:left-4 z-10 bg-rose-500 text-white text-[9px] md:text-[10px] font-black px-2 md:px-3 py-1 rounded-full uppercase tracking-widest shadow-md animate-pulse">
              -{discountPercent}% OFF
            </span>
          ) : product.badge ? (
            <span className="absolute top-2.5 left-2.5 md:top-4 md:left-4 z-10 bg-primary text-white text-[9px] md:text-[10px] font-bold px-2 md:px-3 py-1 rounded-full uppercase tracking-widest shadow-md">
              {product.badge}
            </span>
          ) : null
        )}

        {/* Wishlist Button */}
        <button 
          onClick={handleWishlistToggle}
          className={`absolute top-2.5 right-2.5 md:top-4 md:right-4 z-10 p-2 backdrop-blur-sm rounded-full shadow-sm transition-all duration-300 md:opacity-0 group-hover:opacity-100 ${
            isFavorited 
              ? 'bg-rose-50 text-rose-500 opacity-100' 
              : 'bg-white/90 text-text hover:bg-primary hover:text-white'
          }`}
          aria-label="Toggle wishlist"
        >
          <Heart className={`w-3.5 h-3.5 md:w-4 md:h-4 ${isFavorited ? 'fill-current' : ''}`} />
        </button>

        <img 
          src={product.image} 
          alt={product.name}
          className={`w-full h-full object-cover transition-transform duration-700 ${!isSoldOut ? 'group-hover:scale-110' : 'grayscale'}`}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/5 group-hover:bg-black/0 transition-colors" />
      </Link>

      {/* Content Info Section */}
      <div className="p-3.5 md:p-6 flex flex-col flex-grow justify-between">
        <div>
          <p className="text-[9px] md:text-[10px] text-primary font-bold uppercase tracking-widest mb-1 md:mb-2">
            {product.category}
          </p>
          <Link to={`/product/${product.id}`}>
            <h3 className="font-display text-sm md:text-lg font-bold text-text mb-1 md:mb-2 line-clamp-2 md:line-clamp-1 group-hover:text-primary transition-colors leading-tight">
              {product.name}
            </h3>
          </Link>
        </div>
        
        {/* Responsive Price/Action Block Wrapper */}
        <div className="flex flex-col gap-3 mt-2 md:mt-4">
          <div className="flex flex-row items-center justify-between gap-1">
            {/* Price Layout */}
            <div className="flex flex-col md:flex-row md:items-baseline gap-0.5 md:gap-2 min-w-0">
              {isSoldOut ? (
                <p className="font-display text-base md:text-xl font-bold text-text truncate">
                  Sold Out
                </p>
              ) : isNegotiable ? (
                <span className="text-[11px] md:text-xs font-black text-amber-600 bg-amber-50 px-2.5 py-1 rounded-md uppercase tracking-wider">
                  Custom Order
                </span>
              ) : (
                <p className="font-display text-base md:text-xl font-bold text-text truncate">
                  {hasSubVariants 
                    ? `From ${formatPrice(currentDisplayPrice)}` 
                    : formatPrice(currentDisplayPrice)
                  }
                </p>
              )}
              
              {!isSoldOut && hasDiscount && !isNegotiable && (
                <span className="text-[11px] md:text-xs font-semibold text-slate-400 line-through decoration-rose-500 decoration-1 truncate">
                  {formatPrice(isGlobalEventActive ? originalDisplayPrice : product.originalPrice!)}
                </span>
              )}
            </div>

            {/* Dynamic Action Button Desk */}
            <div className="flex items-center gap-1.5 shrink-0">
              {!isSoldOut && !isNegotiable && (
                <a
                  href={`https://wa.me/2349052145715?text=${encodeURIComponent(
                    `Hello! I'd like to order *${product.name}* (${formatPrice(currentDisplayPrice)}).\nLink: ${window.location.origin}/product/${product.id}${product.image ? `\nImage: ${product.image}` : ''}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="p-2.5 md:p-3 rounded-xl md:rounded-2xl transition-all shrink-0 active:scale-95 bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white"
                  aria-label="Order on WhatsApp"
                  title="Order on WhatsApp"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 md:w-5 md:h-5 fill-current" aria-hidden="true">
                    <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.531.078-1.203.109-1.938-.125-.453-.141-1.031-.328-1.766-.641-3.094-1.344-5.109-4.469-5.266-4.672-.156-.203-1.266-1.688-1.266-3.219s.797-2.281 1.078-2.594c.281-.313.609-.391.813-.391.203 0 .406.016.578.016.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.328-.313.516-.156.188-.328.422-.469.563-.156.156-.313.328-.141.641.188.313.813 1.344 1.75 2.172 1.203 1.078 2.219 1.406 2.531 1.563.313.156.5.125.688-.078.188-.203.797-.938 1.016-1.25.219-.313.438-.266.734-.156.297.109 1.891.891 2.219 1.047.328.156.547.234.625.375.078.141.078.813-.172 1.516z" />
                  </svg>
                </a>
              )}
              <button 
                onClick={handleAddToCart}
                disabled={isSoldOut}
                className={`p-2.5 md:p-3 rounded-xl md:rounded-2xl transition-all shrink-0 active:scale-95 ${
                  isSoldOut 
                    ? 'bg-secondary/10 text-slate-300 cursor-not-allowed' 
                    : isNegotiable
                      ? 'bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white'
                      : 'bg-secondary/20 text-primary hover:bg-primary hover:text-white'
                }`}
                aria-label={isNegotiable ? "Inquire layout pricing options" : "Add to cart"}
              >
                {isNegotiable ? (
                  <svg viewBox="0 0 24 24" className="w-4 h-4 md:w-5 md:h-5 fill-current" aria-hidden="true">
                    <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.531.078-1.203.109-1.938-.125-.453-.141-1.031-.328-1.766-.641-3.094-1.344-5.109-4.469-5.266-4.672-.156-.203-1.266-1.688-1.266-3.219s.797-2.281 1.078-2.594c.281-.313.609-.391.813-.391.203 0 .406.016.578.016.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.328-.313.516-.156.188-.328.422-.469.563-.156.156-.313.328-.141.641.188.313.813 1.344 1.75 2.172 1.203 1.078 2.219 1.406 2.531 1.563.313.156.5.125.688-.078.188-.203.797-.938 1.016-1.25.219-.313.438-.266.734-.156.297.109 1.891.891 2.219 1.047.328.156.547.234.625.375.078.141.078.813-.172 1.516z" />
                  </svg>
                ) : (
                  <ShoppingCart className="w-4 h-4 md:w-5 md:h-5" />
                )}
              </button>
            </div>
          </div>

          {/* Real-time stock burn slider tracker markup */}
          {showStockMeter && (
            <div className="w-full space-y-1 pt-1">
              <div className="flex justify-between text-[9px] font-black text-slate-400 uppercase tracking-widest">
                <span>🔥 SELLING FAST</span>
                <span className="text-rose-500 font-extrabold">
                  {remainingStock} LEFT
                </span>
              </div>
              
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${stockPercentage}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-amber-400 to-rose-500 rounded-full"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};