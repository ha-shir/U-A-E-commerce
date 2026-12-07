import { X, User } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';

export default function AccountModal() {
  const { isAccountOpen, setIsAccountOpen, wishlist, bagCount } = useStore();

  return (
    <AnimatePresence>
      {isAccountOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsAccountOpen(false)}
          className="fixed inset-0 bg-[#282521]/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F8F5EF] w-full max-w-md p-8 border border-[#282521]/12 relative space-y-6"
          >
            <button
              type="button"
              onClick={() => setIsAccountOpen(false)}
              aria-label="Close account dialog"
              className="absolute top-4 right-4 p-2 text-[#282521]/70 hover:text-[#282521]"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 border border-[#AD9065]/40 flex items-center justify-center text-[#AD9065]">
                <User className="w-5 h-5 stroke-[1.5]" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">
                  Customer Profile
                </p>
                <h2 className="font-serif text-2xl text-[#282521]">Guest Studio</h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#282521]/75 leading-relaxed">
              Your saved wishlist ({wishlist.length} items) and shopping bag ({bagCount} items) are
              stored locally on this device for seamless studio sourcing.
            </p>

            <div className="space-y-2.5 pt-2">
              <Link
                to="/account"
                onClick={() => setIsAccountOpen(false)}
                className="block w-full py-3 bg-[#292622] text-[#FCFAF7] text-center text-xs uppercase tracking-[0.18em] hover:bg-[#651728] transition-colors"
              >
                Sign In / My Account
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
