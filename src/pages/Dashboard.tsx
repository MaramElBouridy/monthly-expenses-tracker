
import { useEffect, useState } from 'react';
import MoneySection from '../components/MoneySection';
import { supabase } from '../lib/supabaseClient';
import type {
  MonthlyData,
  SectionKey,
  Transaction,
} from '../types/expense';

interface DashboardProps {
  userId: string;
  userEmail: string;
  onSignOut: () => void;
}

const createEmptyMonth = (): MonthlyData => ({
  personalExpenses: [],
  maramMoney: [],
});

function Dashboard({
  userId,
  userEmail,
  onSignOut,
}: DashboardProps) {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();

    return `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, '0')}`;
  });

  const [currentMonth, setCurrentMonth] =
    useState<MonthlyData>(createEmptyMonth);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Load transactions for the selected month and logged-in user
  useEffect(() => {
    let isActive = true;

    const loadTransactions = async () => {
      setLoading(true);
      setErrorMessage('');

      const { data, error } = await supabase
        .from('transactions')
        .select('id, amount, note, section, position')
        .eq('user_id', userId)
        .eq('month', selectedMonth)
        .order('position', { ascending: true });

      if (!isActive) return;

      if (error) {
        setErrorMessage(error.message);
        setCurrentMonth(createEmptyMonth());
        setLoading(false);
        return;
      }

      const monthData = createEmptyMonth();

      data.forEach((item) => {
        const transaction: Transaction = {
          id: item.id,
          amount: Number(item.amount),
          note: item.note ?? '',
        };

        if (item.section === 'personalExpenses') {
          monthData.personalExpenses.push(transaction);
        } else if (item.section === 'maramMoney') {
          monthData.maramMoney.push(transaction);
        }
      });

      setCurrentMonth(monthData);
      setLoading(false);
    };

    loadTransactions();

    return () => {
      isActive = false;
    };
  }, [userId, selectedMonth]);

  // Change month
  const changeMonth = (direction: number) => {
    const [year, month] = selectedMonth.split('-').map(Number);

    const newDate = new Date(year, month - 1 + direction, 1);

    const newMonth = `${newDate.getFullYear()}-${String(
      newDate.getMonth() + 1
    ).padStart(2, '0')}`;

    setSelectedMonth(newMonth);
  };

  // Format selected month
  const monthLabel = new Date(
    `${selectedMonth}-01T00:00:00`
  ).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  // Add transaction
  const addTransaction = async (
    section: SectionKey,
    amount: number,
    note: string
  ) => {
    setErrorMessage('');

    const transactions = currentMonth[section];

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        month: selectedMonth,
        section,
        amount,
        note,
        position: transactions.length,
      })
      .select('id, amount, note')
      .single();

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    const newTransaction: Transaction = {
      id: data.id,
      amount: Number(data.amount),
      note: data.note ?? '',
    };

    setCurrentMonth((previous) => ({
      ...previous,
      [section]: [...previous[section], newTransaction],
    }));
  };

  // Delete transaction
  const deleteTransaction = async (
    section: SectionKey,
    id: string
  ) => {
    setErrorMessage('');

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setCurrentMonth((previous) => ({
      ...previous,
      [section]: previous[section].filter(
        (transaction) => transaction.id !== id
      ),
    }));
  };

  // Edit transaction
  const editTransaction = async (
    section: SectionKey,
    id: string,
    amount: number,
    note: string
  ) => {
    setErrorMessage('');

    const { error } = await supabase
      .from('transactions')
      .update({ amount, note })
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setCurrentMonth((previous) => ({
      ...previous,
      [section]: previous[section].map((transaction) =>
        transaction.id === id
          ? { ...transaction, amount, note }
          : transaction
      ),
    }));
  };

  // Reorder transactions
  const reorderTransactions = async (
    section: SectionKey,
    activeId: string,
    overId: string
  ) => {
    const transactions = [...currentMonth[section]];

    const oldIndex = transactions.findIndex(
      (transaction) => transaction.id === activeId
    );

    const newIndex = transactions.findIndex(
      (transaction) => transaction.id === overId
    );

    if (oldIndex === -1 || newIndex === -1) return;

    const [movedTransaction] = transactions.splice(oldIndex, 1);
    transactions.splice(newIndex, 0, movedTransaction);

    // Update the displayed order
    setCurrentMonth((previous) => ({
      ...previous,
      [section]: transactions,
    }));

    setErrorMessage('');

    // Save the new positions in Supabase
    const results = await Promise.all(
      transactions.map((transaction, index) =>
        supabase
          .from('transactions')
          .update({ position: index })
          .eq('id', transaction.id)
          .eq('user_id', userId)
      )
    );

    const failedResult = results.find((result) => result.error);

    if (failedResult?.error) {
      setErrorMessage(failedResult.error.message);

      // Reload the month to restore the saved order
      const { data, error } = await supabase
        .from('transactions')
        .select('id, amount, note, section, position')
        .eq('user_id', userId)
        .eq('month', selectedMonth)
        .order('position', { ascending: true });

      if (!error && data) {
        const refreshedMonth = createEmptyMonth();

        data.forEach((item) => {
          const transaction: Transaction = {
            id: item.id,
            amount: Number(item.amount),
            note: item.note ?? '',
          };

          if (item.section === 'personalExpenses') {
            refreshedMonth.personalExpenses.push(transaction);
          } else if (item.section === 'maramMoney') {
            refreshedMonth.maramMoney.push(transaction);
          }
        });

        setCurrentMonth(refreshedMonth);
      }
    }
  };

  return (
    <main className="min-h-screen bg-cream px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <header className="mb-10 text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-gold">
            Personal Finance Journal
          </p>

          <h1 className="font-display text-4xl font-semibold text-brown-dark sm:text-5xl">
            Monthly Expenses
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
            Keep track of your monthly spending in one simple place.
          </p>

          <div className="mx-auto mt-5 h-px w-20 bg-gold" />

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <p className="break-all text-xs text-muted">
              {userEmail}
            </p>

            <button
              type="button"
              onClick={onSignOut}
              className="rounded-lg border border-[#E5D9CA] bg-white px-4 py-2 text-xs font-semibold text-brown transition hover:border-gold hover:bg-beige"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Month Selector */}
        <div className="mb-8 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5D9CA] bg-white text-brown transition hover:border-gold hover:bg-beige"
            aria-label="Previous month"
          >
            ←
          </button>

          <div className="min-w-40 text-center">
            <p className="text-xs uppercase tracking-widest text-muted">
              Selected Month
            </p>

            <h2 className="mt-1 font-display text-2xl font-semibold text-brown-dark">
              {monthLabel}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => changeMonth(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5D9CA] bg-white text-brown transition hover:border-gold hover:bg-beige"
            aria-label="Next month"
          >
            →
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <p className="mb-6 text-center text-sm text-muted">
            Loading your transactions...
          </p>
        )}

        {/* Error */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        {/* Money Sections */}
        {!loading && (
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            <MoneySection
              title="My Expenses"
              subtitle="Your personal monthly expenses"
              variant="personal"
              transactions={currentMonth.personalExpenses}
              onAdd={(amount, note) =>
                addTransaction('personalExpenses', amount, note)
              }
              onDelete={(id) =>
                deleteTransaction('personalExpenses', id)
              }
              onUpdate={(id, amount, note) =>
                editTransaction('personalExpenses', id, amount, note)
              }
              onReorder={(activeId, overId) =>
                reorderTransactions('personalExpenses', activeId, overId)
              }
            />

            <MoneySection
              title="Maram's Money"
              subtitle="Money owed to Maram"
              variant="maram"
              transactions={currentMonth.maramMoney}
              onAdd={(amount, note) =>
                addTransaction('maramMoney', amount, note)
              }
              onDelete={(id) =>
                deleteTransaction('maramMoney', id)
              }
              onUpdate={(id, amount, note) =>
                editTransaction('maramMoney', id, amount, note)
              }
              onReorder={(activeId, overId) =>
                reorderTransactions('maramMoney', activeId, overId)
              }
            />
          </div>
        )}

        {/* Footer */}
        <footer className="mt-12 text-center">
          <p className="font-display text-sm italic text-muted">
            A little more organized, every month.
          </p>

          <p className="mt-2 text-xs text-[#B6A797]">
            Personal use only · Monthly Expenses Tracker
          </p>
        </footer>

      </div>
    </main>
  );
}

export default Dashboard;
