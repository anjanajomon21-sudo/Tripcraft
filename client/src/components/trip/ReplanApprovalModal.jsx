import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Clock, Navigation, ShieldAlert, X } from 'lucide-react';

export function ReplanApprovalModal({ proposal, busy = false, onApprove, onReject }) {
  useEffect(() => {
    if (!proposal) return;
    function onKey(e) {
      if (e.key === 'Escape' && !busy) onReject?.();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [proposal, busy, onReject]);

  if (!proposal) return null;

  const { analysis, proposedDay, proposedPlaces = [], proposedRoute } = proposal;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !busy && onReject?.()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/70 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="replan-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-offwhite text-forest-950 border border-sand-200 shadow-2xl p-6 sm:p-7 space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5" />
              Dynamic Replan Approval · Day {proposal.dayNumber}
            </span>
            <h2 id="replan-modal-title" className="font-display text-3xl font-semibold">
              Review Proposed Day Changes
            </h2>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onReject}
            aria-label="Close replan modal"
            className="p-2 rounded-full hover:bg-sand-200/70 text-forest-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Detected Conflicts */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
            Detected Conflicts &amp; Affected Stops
          </p>
          {analysis?.hasConflicts ? (
            <div className="space-y-2">
              {analysis.conflicts.map((c, idx) => (
                <div
                  key={`${c.type}-${idx}`}
                  className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 space-y-1"
                >
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                    {c.title}
                  </p>
                  <p className="opacity-85">{c.detail}</p>
                  {c.affectedNames?.length > 0 && (
                    <p className="font-medium text-amber-900">
                      Affected: {c.affectedNames.join(', ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-sand-200 p-3.5 text-xs text-forest-800">
              No severe weather or schedule conflicts detected—showing a freshly optimized indoor-smart
              alternative for Day {proposal.dayNumber}.
            </div>
          )}
        </div>

        {/* Proposed Alternative Plan */}
        <div className="rounded-2xl bg-white border border-sand-200 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-forest-700">
                Proposed Replacement Plan
              </p>
              <h3 className="font-display text-2xl font-semibold text-forest-950">
                {proposedDay?.theme}
              </h3>
            </div>
            {proposedRoute && !proposedRoute.roadDataUnavailable && (
              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-forest-100 px-3 py-1 font-semibold text-forest-900">
                  <Navigation className="w-3 h-3" />
                  {proposedRoute.totalDistanceKm} km
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-sand-100 px-3 py-1 font-medium text-forest-900">
                  <Clock className="w-3 h-3" />
                  {proposedRoute.totalDurationMinutes} min
                </span>
              </div>
            )}
          </div>

          <ul className="space-y-2">
            {proposedPlaces.map((stop, idx) => (
              <li
                key={`${stop.name}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-xl bg-offwhite border border-sand-200/70 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-forest-950">
                    {idx + 1}. {stop.name}
                  </span>
                  <p className="text-forest-800/70">
                    {stop.recommendedTime} · {stop.visitDurationMinutes} min · {stop.category}
                  </p>
                </div>
                <span className="font-semibold text-forest-900">₹{stop.estimatedCost || 0}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Approval Action Bar */}
        <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 border-t border-sand-200">
          <button
            type="button"
            disabled={busy}
            onClick={onReject}
            className="w-full sm:w-auto rounded-full border border-sand-300 px-5 py-2.5 text-xs sm:text-sm font-semibold text-forest-900 hover:bg-sand-100 cursor-pointer"
          >
            Keep Original Day {proposal.dayNumber}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onApprove?.(proposal)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-forest-800 hover:bg-forest-700 disabled:opacity-60 text-offwhite px-6 py-2.5 text-xs sm:text-sm font-semibold shadow-sm cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {busy ? 'Applying...' : 'Approve & Save Changes'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
