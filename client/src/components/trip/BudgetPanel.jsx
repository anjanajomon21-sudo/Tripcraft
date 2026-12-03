import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  CheckCircle2,
  IndianRupee,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';

const CATEGORIES = ['Stay', 'Food', 'Transport', 'Activities', 'Shopping', 'Other'];

export function BudgetPanel({
  budget = 15000,
  places = [],
  expenses = [],
  readOnly = false,
  onAddExpense,
  onDeleteExpense,
  onApplyAffordableAlternative,
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Food');
  const [amount, setAmount] = useState('');

  const actualTotal = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const estimatedStopsTotal = places.reduce((sum, p) => sum + (p.estimatedCost || 0), 0);
  const effectiveSpend = actualTotal > 0 ? actualTotal : estimatedStopsTotal;
  const remaining = budget - effectiveSpend;
  const ratio = budget > 0 ? Math.min(100, Math.round((effectiveSpend / budget) * 100)) : 0;
  const overBudget = effectiveSpend > budget;
  const nearBudget = !overBudget && ratio >= 85;

  const categoryTotals = CATEGORIES.map((cat) => ({
    category: cat,
    total: expenses
      .filter((e) => e.category === cat)
      .reduce((sum, e) => sum + (e.amount || 0), 0),
  })).filter((item) => item.total > 0);

  // Recommend affordable alternatives for costly stops when near or over budget
  const costlyStops = [...places]
    .filter((p) => (p.estimatedCost || 0) >= 500)
    .sort((a, b) => (b.estimatedCost || 0) - (a.estimatedCost || 0))
    .slice(0, 3);

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !amount) return;
    onAddExpense?.({
      title: title.trim(),
      category,
      amount: Number(amount) || 0,
    });
    setTitle('');
    setAmount('');
  }

  return (
    <div className="space-y-5">
      {/* Budget Summary & Alert Card */}
      <div className="rounded-3xl bg-white border border-sand-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-700">
              Budget-Aware Planning
            </p>
            <h3 className="mt-1 font-display text-3xl font-semibold text-forest-950">
              ₹{effectiveSpend.toLocaleString('en-IN')}{' '}
              <span className="text-lg font-sans font-normal text-forest-800/70">
                / ₹{Number(budget).toLocaleString('en-IN')}
              </span>
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              overBudget
                ? 'bg-red-50 border border-red-200 text-red-800'
                : nearBudget
                ? 'bg-amber-50 border border-amber-200 text-amber-900'
                : 'bg-forest-100 text-forest-900'
            }`}
          >
            {overBudget ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5" />
                Budget Exceeded by ₹{Math.abs(remaining).toLocaleString('en-IN')}
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-forest-700" />
                ₹{remaining.toLocaleString('en-IN')} remaining
              </>
            )}
          </span>
        </div>

        <div className="h-3 w-full rounded-full bg-sand-100 overflow-hidden">
          <div
            style={{ width: `${ratio}%` }}
            className={`h-full rounded-full transition-all duration-500 ${
              overBudget ? 'bg-red-600' : ratio > 85 ? 'bg-amber-500' : 'bg-forest-800'
            }`}
          />
        </div>

        {/* Estimated vs Actual breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-offwhite border border-sand-200/80 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-forest-700">
              Estimated Itinerary
            </p>
            <p className="mt-1 text-lg font-semibold text-forest-950">
              ₹{estimatedStopsTotal.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-2xl bg-offwhite border border-sand-200/80 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-forest-700">
              Actual Logged Spend
            </p>
            <p className="mt-1 text-lg font-semibold text-forest-950">
              ₹{actualTotal.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-2xl bg-offwhite border border-sand-200/80 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-forest-700">
              Remaining Balance
            </p>
            <p
              className={`mt-1 text-lg font-semibold ${
                overBudget ? 'text-red-700' : 'text-emerald-800'
              }`}
            >
              {overBudget ? '-' : ''}₹{Math.abs(remaining).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {overBudget && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs text-red-900 flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
            <div>
              <p className="font-semibold">Budget Alert: Target ₹{Number(budget).toLocaleString('en-IN')} exceeded</p>
              <p className="mt-0.5 opacity-85">
                Consider swapping high-cost paid excursions below for free viewpoints or local eateries.
              </p>
            </div>
          </div>
        )}

        {categoryTotals.length > 0 && (
          <div className="pt-1 flex flex-wrap gap-2">
            {categoryTotals.map((c) => (
              <span
                key={c.category}
                className="rounded-full bg-offwhite border border-sand-200 px-3 py-1 text-xs font-medium text-forest-900"
              >
                {c.category}: ₹{c.total.toLocaleString('en-IN')}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Affordable Alternative Recommendations */}
      {!readOnly && costlyStops.length > 0 && (
        <div className="rounded-3xl bg-white border border-sand-200 p-5 sm:p-6 shadow-sm space-y-3.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sand-500" />
            <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-forest-800">
              Affordable Alternative Suggestions
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {costlyStops.map((stop) => {
              const altCost = Math.min(200, Math.round((stop.estimatedCost || 0) * 0.25));
              const altName =
                stop.category === 'Food'
                  ? `Local Tiffin & Chai Stop (Day ${stop.dayNumber})`
                  : `Scenic Public Viewpoint Walk (Day ${stop.dayNumber})`;
              return (
                <div
                  key={stop._id}
                  className="rounded-2xl bg-offwhite border border-sand-200 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-sand-500">
                      Day {stop.dayNumber} · Current ₹{stop.estimatedCost}
                    </p>
                    <p className="text-xs font-semibold text-forest-950">{stop.name}</p>
                    <p className="text-[11px] text-emerald-800 inline-flex items-center gap-1">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      Switch to {altName} (~₹{altCost})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onApplyAffordableAlternative?.(stop, {
                        name: altName,
                        estimatedCost: altCost,
                        description: 'Budget-friendly local alternative.',
                      })
                    }
                    className="w-full rounded-full border border-forest-800/25 bg-white hover:bg-forest-800 hover:text-offwhite text-forest-900 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Apply Budget Swap
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Expense Form */}
      {!readOnly && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white border border-sand-200 p-5 shadow-sm space-y-3"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-800">
            Log Actual Expense
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              required
              aria-label="Expense title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Tea estate homestay or lunch"
              className="sm:col-span-5 rounded-xl bg-offwhite border border-sand-200 px-3.5 py-2.5 text-xs focus:outline-none focus:border-forest-700"
            />
            <select
              aria-label="Expense category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="sm:col-span-3 rounded-xl bg-offwhite border border-sand-200 px-3 py-2.5 text-xs focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              min={0}
              aria-label="Expense amount in rupees"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount ₹"
              className="sm:col-span-2 rounded-xl bg-offwhite border border-sand-200 px-3 py-2.5 text-xs focus:outline-none"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-forest-800 hover:bg-forest-700 text-offwhite px-3 py-2.5 text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </form>
      )}

      {/* Expense List */}
      <div className="rounded-3xl bg-white border border-sand-200 p-5 shadow-sm space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-forest-800">
          Expense Ledger
        </p>
        {expenses.length === 0 ? (
          <p className="text-xs text-forest-800/70 py-3">
            No actual expenses logged yet. Add stays, transport, or meals above to compare against estimates.
          </p>
        ) : (
          <ul className="divide-y divide-sand-200/70">
            {expenses.map((exp) => (
              <li key={exp._id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-forest-950">{exp.title}</p>
                  <p className="text-xs text-forest-800/70">
                    {exp.category} {exp.notes ? `· ${exp.notes}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center text-sm font-semibold text-forest-950">
                    <IndianRupee className="w-3.5 h-3.5" />
                    {Number(exp.amount).toLocaleString('en-IN')}
                  </span>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => onDeleteExpense?.(exp._id)}
                      aria-label={`Delete ${exp.title}`}
                      className="p-1.5 rounded-full text-forest-800/45 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
