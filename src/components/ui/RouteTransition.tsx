import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { getNavigationDirection, MOTION_EASE } from '../../lib/uiMotion';

const RouteMotionContext = createContext<-1 | 0 | 1>(0);
export const useRouteMotionDirection = () => useContext(RouteMotionContext);

/**
 * Lusion-inspired cinematic cross-dissolve + vertical kinetic glide + soft focus-in reveal
 * paired with a top electric-cobalt progress sweep synchronized to the morphing 3D WebGL stage.
 */
export default function RouteTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();
  const route = useRef({ pathname, direction: 0 as -1 | 0 | 1 });
  const direction = route.current.pathname === pathname
    ? route.current.direction
    : getNavigationDirection(route.current.pathname, pathname);
  useLayoutEffect(() => {
    route.current = { pathname, direction };
  }, [pathname, direction]);

  return (
    <RouteMotionContext.Provider value={direction}>
      {!reducedMotion && (
        <motion.span
          key={`sweep-${pathname}`}
          aria-hidden="true"
          className="lusion-route-sweep"
          initial={{ scaleX: 0, opacity: 1, transformOrigin: '0% 50%' }}
          animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
          transition={{ duration: 0.62, times: [0, 0.58, 1], ease: [0.22, 1, 0.36, 1] }}
        />
      )}
      {/* Keep transform cleared on settle so fixed dialogs inside pages stay viewport-anchored. */}
      <motion.div
        key={pathname}
        className="rail-route-view"
        data-route-direction={direction}
        initial={
          reducedMotion || direction === 0
            ? false
            : { opacity: 0, filter: 'blur(7px)' }
        }
        animate={{ opacity: 1, filter: 'blur(0px)' }}
        transition={{ duration: reducedMotion ? 0 : 0.44, ease: MOTION_EASE }}
      >
        {children}
      </motion.div>
    </RouteMotionContext.Provider>
  );
}
